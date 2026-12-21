import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'data/exam_repository.dart';
import 'screens/flashcards_screen.dart';
import 'screens/home_screen.dart';
import 'screens/learn_screen.dart';
import 'screens/practice_screen.dart';
import 'screens/profile_screen.dart';
import 'services/auth_service.dart';
import 'services/local_store.dart';
import 'services/purchase_service.dart';
import 'services/sync_service.dart';
import 'state/account_state.dart';
import 'state/exam_state.dart';
import 'state/progress_state.dart';
import 'theme.dart';

class CtracerApp extends StatefulWidget {
  const CtracerApp({
    super.key,
    required this.store,
    required this.repository,
    required this.auth,
    required this.sync,
    required this.purchases,
  });
  final LocalStore store;
  final ExamRepository repository;
  final AuthService auth;
  final SyncService sync;
  final PurchaseService purchases;

  @override
  State<CtracerApp> createState() => _CtracerAppState();
}

class _CtracerAppState extends State<CtracerApp> {
  late final exams = ExamState(widget.repository, widget.store);
  late final account = AccountState(auth: widget.auth, purchases: widget.purchases, store: widget.store);
  late final progress = ProgressState(widget.store, widget.sync)..init();
  final _bundles = <String, ExamBundle>{};

  @override
  void initState() {
    super.initState();
    exams.init().then((_) async {
      _bundles.addAll(await exams.loadAll());
      await account.init();
      _onAccount();
      account.addListener(_onAccount);
    });
  }

  void _onAccount() => progress.setUser(account.user?.uid, () => _bundles);

  @override
  void dispose() {
    account.removeListener(_onAccount);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MultiProvider(
    providers: [
      ChangeNotifierProvider.value(value: exams),
      ChangeNotifierProvider.value(value: account),
      ChangeNotifierProvider.value(value: progress),
    ],
    child: MaterialApp(
      title: 'ctracer',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.dark,
      home: const RootScreen(),
    ),
  );
}

/// Bottom navigation between the five main areas.
class RootScreen extends StatefulWidget {
  const RootScreen({super.key});

  @override
  State<RootScreen> createState() => _RootScreenState();
}

class _RootScreenState extends State<RootScreen> {
  int _tab = 0;

  void go(int tab) => setState(() => _tab = tab);

  @override
  Widget build(BuildContext context) {
    final exams = context.watch<ExamState>();
    if (exams.error != null) {
      return const Scaffold(body: Center(child: Text('The exam content could not be loaded.')));
    }
    if (exams.bundle == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final pages = [
      HomeScreen(onOpenTab: go),
      const LearnScreen(),
      const PracticeScreen(),
      const FlashcardsScreen(),
      const ProfileScreen(),
    ];
    return Scaffold(
      body: IndexedStack(index: _tab, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: go,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Learn',
          ),
          NavigationDestination(icon: Icon(Icons.quiz_outlined), selectedIcon: Icon(Icons.quiz), label: 'Practice'),
          NavigationDestination(icon: Icon(Icons.style_outlined), selectedIcon: Icon(Icons.style), label: 'Cards'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}
