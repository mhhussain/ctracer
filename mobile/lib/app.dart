import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'data/exam_repository.dart';
import 'screens/flashcards_screen.dart';
import 'screens/learn_screen.dart';
import 'screens/practice_screen.dart';
import 'screens/profile_screen.dart';
import 'services/local_store.dart';
import 'state/exam_state.dart';
import 'state/progress_state.dart';
import 'theme.dart';

class CtracerApp extends StatefulWidget {
  const CtracerApp({super.key, required this.store, required this.repository});
  final LocalStore store;
  final ExamRepository repository;

  @override
  State<CtracerApp> createState() => _CtracerAppState();
}

class _CtracerAppState extends State<CtracerApp> {
  late final exams = ExamState(widget.repository, widget.store)..init();
  late final progress = ProgressState(widget.store)..init();

  @override
  Widget build(BuildContext context) => MultiProvider(
    providers: [
      ChangeNotifierProvider.value(value: exams),
      ChangeNotifierProvider.value(value: progress),
    ],
    child: MaterialApp(
      title: 'Claude Certification Tracer',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.dark,
      home: const RootScreen(),
    ),
  );
}

/// Bottom navigation between the four areas: Learn, Practice, Cards and Profile.
class RootScreen extends StatefulWidget {
  const RootScreen({super.key});

  @override
  State<RootScreen> createState() => _RootScreenState();
}

class _RootScreenState extends State<RootScreen> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final exams = context.watch<ExamState>();
    if (exams.error != null) {
      return const Scaffold(body: Center(child: Text('The exam content could not be loaded.')));
    }
    if (exams.bundle == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    return Scaffold(
      body: IndexedStack(
        index: _tab,
        children: const [LearnScreen(), PracticeScreen(), FlashcardsScreen(), ProfileScreen()],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (t) => setState(() => _tab = t),
        destinations: const [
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
