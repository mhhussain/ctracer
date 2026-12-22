import 'package:ctracer_mobile/engine/flashcards.dart';
import 'package:ctracer_mobile/services/local_store.dart';
import 'package:ctracer_mobile/state/progress_state.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../helpers.dart';

void main() {
  final b = loadBundle('ccar-f');
  final qs = b.papers.first.questions.take(3).toList();

  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('drills and question history survive a restart', () async {
    final store = await LocalStore.open();
    final p = ProgressState(store)..init();
    p.recordAnswer('ccar-f', qs[0], qs[0].correctIndexes);
    p.recordAnswer('ccar-f', qs[1], [99]);
    final a = p.saveDrill(b, qs, {
      0: qs[0].correctIndexes,
      1: [99],
    });
    expect(a.score.correct, 1);
    expect(a.score.total, 3);

    final reopened = ProgressState(store)..init();
    expect(reopened.drillsFor('ccar-f').single.id, a.id);
    expect(reopened.drillsFor('ccar-f').single.answers[1], [99]);
    expect(reopened.exam('ccar-f').questions[qs[0].qid]!.lastCorrect, isTrue);
    expect(reopened.exam('ccar-f').questions[qs[1].qid]!.lastCorrect, isFalse);
  });

  test('flash card reviews are saved per exam', () async {
    final store = await LocalStore.open();
    final card = buildCards('ccar-f', b.content).first;
    ProgressState(store)
      ..init()
      ..reviewCard('ccar-f', card, knewIt: true);
    final reopened = ProgressState(store)..init();
    expect(reopened.exam('ccar-f').cards[card.id]!.box, 1);
    expect(reopened.exam('ccar-p').cards, isEmpty);
  });

  test('clearing removes everything', () async {
    final store = await LocalStore.open();
    final p = ProgressState(store)..init();
    p.saveDrill(b, qs, {});
    p.recordAnswer('ccar-f', qs[0], [0]);
    await p.resetAll(['ccar-f']);
    final reopened = ProgressState(store)..init();
    expect(reopened.attempts, isEmpty);
    expect(reopened.exam('ccar-f').questions, isEmpty);
  });
}
