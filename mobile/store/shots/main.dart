// Opens the real app on one screen with sample progress, so a simulator can take a store
// screenshot of it. It is a separate entry point: nothing here is part of a release build.
//
// The screen's name comes from a file the capture script writes: "shot" in the app's temporary folder
// on the iOS simulator, /data/local/tmp/ctracer-shot on the Android emulator. Once the screen is up the
// app says so in the log and in a file called "ready". See store/shots/ios.sh, store/shots/android.sh and .github/workflows/store-screenshots.yml.
import 'dart:io';

import 'package:ctracer_mobile/app.dart';
import 'package:ctracer_mobile/data/exam_repository.dart';
import 'package:ctracer_mobile/engine/flashcards.dart';
import 'package:ctracer_mobile/engine/scoring.dart';
import 'package:ctracer_mobile/models/attempt.dart';
import 'package:ctracer_mobile/models/exam.dart';
import 'package:ctracer_mobile/screens/drill_screen.dart';
import 'package:ctracer_mobile/screens/flashcards_screen.dart';
import 'package:ctracer_mobile/screens/learn_screen.dart';
import 'package:ctracer_mobile/screens/results_screen.dart';
import 'package:ctracer_mobile/services/local_store.dart';
import 'package:ctracer_mobile/theme.dart';
import 'package:ctracer_mobile/widgets/question_view.dart';
import 'package:material_ui/material_ui.dart';

const _exam = 'ccar-f';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final shotFile = File(Platform.isAndroid ? '/data/local/tmp/ctracer-shot' : '${Directory.systemTemp.path}/shot');
  final shot = shotFile.readAsStringSync().trim();

  final store = await LocalStore.open();
  await store.clearAll();
  final repo = ExamRepository();
  final bundle = await repo.load(_exam);
  final drills = await _seed(store, bundle);

  runApp(CtracerApp(store: store, repository: repo));
  await _until(() => _find<NavigationBar>() != null);
  try {
    await _open(shot, bundle, drills);
    // Let the page change and any ink animation finish.
    await Future<void>.delayed(const Duration(seconds: 2));
    if (Platform.isIOS) File('${Directory.systemTemp.path}/ready').writeAsStringSync(shot);
    debugPrint('store shot ready: $shot');
  } catch (e) {
    debugPrint('store shot failed: $e');
  }
}

/// Sample progress: a few finished drills and some flash cards already learned.
Future<List<Attempt>> _seed(LocalStore store, ExamBundle bundle) async {
  final all = bundle.allQuestions.map((e) => e.question).toList();
  final stats = <String, QuestionStat>{};
  final drills = <Attempt>[];
  // How many days ago, how many questions, and every how many-th answer is wrong.
  const runs = [(1, 20, 7), (2, 10, 9), (4, 20, 5), (6, 40, 5), (9, 20, 4)];
  var at = 0;
  for (final (days, count, miss) in runs) {
    // Spread the picks over the bank so every domain shows up.
    final qs = [for (var i = 0; i < count; i++) all[(at + i * 7) % all.length]];
    at += count * 7 + 3;
    final answers = <int, List<int>>{};
    final day = DateTime.now().subtract(Duration(days: days)).millisecondsSinceEpoch;
    for (var i = 0; i < qs.length; i++) {
      final right = i % miss != miss - 1;
      answers[i] = right ? qs[i].correctIndexes : _wrong(qs[i]);
      stats[qs[i].qid] = QuestionStat(seen: 1, correct: right ? 1 : 0, lastCorrect: right, lastSeen: day);
    }
    drills.add(
      Attempt(
        id: 'sample-$days',
        examId: bundle.examId,
        qids: qs.map((q) => q.qid).toList(),
        submittedAt: day,
        answers: answers,
        score: scoreQuestions(bundle.blueprint, qs, answers),
      ),
    );
  }
  final later = DateTime.now().add(const Duration(days: 5)).millisecondsSinceEpoch;
  final cards = buildCards(bundle.examId, bundle.content);
  await store.setString('selected_exam', bundle.examId);
  await store.writeJson('drills', drills.map((d) => d.toJson()).toList());
  await store.writeJson('progress:${bundle.examId}', {
    'questions': stats.map((k, v) => MapEntry(k, v.toJson())),
    'cards': {for (final c in cards.take(48)) c.id: CardState(box: 3, due: later).toJson()},
  });
  return drills;
}

List<int> _wrong(Question q) => [
  for (var i = 0; i < q.options.length; i++)
    if (!q.correctIndexes.contains(i)) i,
].take(q.select).toList();

Future<void> _open(String shot, ExamBundle bundle, List<Attempt> drills) async {
  void tab(int i) => _find<NavigationBar>()!.onDestinationSelected!(i);
  void push(Widget screen) => _states<NavigatorState>().first.push(MaterialPageRoute(builder: (_) => screen));

  switch (shot) {
    case 'learn':
      tab(0);
    case 'practice':
      tab(1);
    case 'profile':
      tab(3);
    case 'task':
      final d = bundle.content.domains.first;
      push(TaskScreen(bundle: bundle, task: bundle.content.tasks[d.tasks[1]]!, color: domainColor(d.color)));
    case 'results':
      push(ResultsScreen(bundle: bundle, attempt: drills.first));
    case 'card':
      final cards = buildCards(bundle.examId, bundle.content);
      push(StudyScreen(bundle: bundle, cards: cards.where((c) => c.kind == DeckKind.rules).skip(1).take(12).toList()));
      await _until(() => _button('Show answer') != null);
      _button('Show answer')!.onPressed!();
    case 'drill':
      // The shortest question, answered and checked, so the explanation fits on the screen.
      final qs = bundle.allQuestions.map((e) => e.question).where((q) => !q.isMulti).toList()
        ..sort((a, b) => _length(a).compareTo(_length(b)));
      push(DrillScreen(bundle: bundle, questions: qs.take(10).toList()));
      await _until(() => _find<QuestionView>() != null);
      _find<QuestionView>()!.onChanged!(qs.first.correctIndexes);
      await _until(() => _button('Check')?.onPressed != null);
      _button('Check')!.onPressed!();
      // On a phone the right answer is below the fold, so scroll down to it. Twice, because a list
      // only knows its full height once the end has been laid out.
      for (var i = 0; i < 2; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 500));
        final list = _states<ScrollableState>().last.position;
        list.jumpTo(list.maxScrollExtent);
      }
    default:
      throw ArgumentError('Unknown screen: $shot');
  }
}

int _length(Question q) =>
    (q.situation?.length ?? 0) + q.prompt.length + q.options.fold<int>(0, (n, o) => n + o.text.length + o.why.length);

FilledButton? _button(String label) => _find<FilledButton>((b) => b.child is Text && (b.child! as Text).data == label);

/// The last mounted widget of type [T], which is the one on the top screen.
T? _find<T extends Widget>([bool Function(T)? test]) {
  T? found;
  _walk((e) {
    final w = e.widget;
    if (w is T && (test == null || test(w))) found = w;
  });
  return found;
}

/// The mounted states of type [T], from the root down.
List<T> _states<T extends State>() {
  final found = <T>[];
  _walk((e) {
    if (e is StatefulElement && e.state is T) found.add(e.state as T);
  });
  return found;
}

void _walk(void Function(Element) visit) {
  void go(Element e) {
    visit(e);
    e.visitChildren(go);
  }

  final root = WidgetsBinding.instance.rootElement;
  if (root != null) go(root);
}

Future<void> _until(bool Function() ready) async {
  for (var i = 0; i < 200 && !ready(); i++) {
    await Future<void>.delayed(const Duration(milliseconds: 50));
  }
}
