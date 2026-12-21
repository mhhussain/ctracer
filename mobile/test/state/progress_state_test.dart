import 'package:ctracer_mobile/engine/flashcards.dart';
import 'package:ctracer_mobile/models/attempt.dart';
import 'package:ctracer_mobile/services/local_store.dart';
import 'package:ctracer_mobile/services/sync_service.dart';
import 'package:ctracer_mobile/state/progress_state.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../fakes.dart';
import '../helpers.dart';

void main() {
  final b = loadBundle('ccar-f');
  final paper = b.papers.first;

  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('a mock survives a restart and is scored on submit', () async {
    final store = await LocalStore.open();
    final p = ProgressState(store, NoSyncService())..init();
    p.startMock(b, paper, timed: true);
    p.answerMock(0, paper.questions[0].correctIndexes);
    p.toggleFlag(4);

    // A new ProgressState reads the paused mock back from the device.
    final reopened = ProgressState(store, NoSyncService())..init();
    expect(reopened.activeMock!.answers[0], paper.questions[0].correctIndexes);
    expect(reopened.activeMock!.flags, {4});
    expect(reopened.activeMock!.durationMs, b.blueprint.minutes * 60000);

    final done = reopened.submitMock(b)!;
    expect(done.score!.correct, 1);
    expect(reopened.activeMock, isNull);
    expect(reopened.mocksFor('ccar-f'), [done]);
    expect(reopened.bestByPaper('ccar-f')[paper.id], done.score!.scaled);
    expect(reopened.exam('ccar-f').questions[paper.questions[0].qid]!.lastCorrect, isTrue);
    expect(reopened.missedCount('ccar-f'), paper.questions.length - 1);

    final again = ProgressState(store, NoSyncService())..init();
    expect(again.attempts.single.id, done.id);
  });

  test('signing in pulls web history, pushes local mocks and merges card progress', () async {
    final store = await LocalStore.open();
    final sync = FakeSync();
    final p = ProgressState(store, sync)..init();
    p.startMock(b, paper, timed: false);
    final local = p.submitMock(b)!;
    final card = buildCards('ccar-f', b.content).first;
    p.reviewCard('ccar-f', card, knewIt: true);

    final webRecord = {
      ...webAttemptRecord(local, b),
      'id': 'web-1',
      'source': null,
      'mode': 'timed',
      'submittedAt': 99,
    };
    sync.remoteAttempts.add(webRecord);
    sync.states['ccar-f'] = {
      'checklist': {'x1': true},
    };

    await p.setUser('u1', () => {'ccar-f': b});
    expect(p.attempts.map((a) => a.id), containsAll(['web-1', local.id]));
    expect(p.attempts.firstWhere((a) => a.id == 'web-1').source, 'web');
    expect(sync.pushedMocks.single['id'], local.id);
    expect(p.exam('ccar-f').checklist['x1'], isTrue);
    expect(p.exam('ccar-f').cards[card.id]!.box, 1);
    expect(sync.states['ccar-f']!['cards'], contains(card.id));

    // Web attempts are not stored on the phone, and go away on sign-out.
    await p.setUser(null, () => {'ccar-f': b});
    expect(p.attempts.any((a) => a.source == 'web'), isFalse);
  });

  test('drills record per-question history and a drill attempt', () async {
    final p = ProgressState(await LocalStore.open(), NoSyncService())..init();
    final qs = paper.questions.take(3).toList();
    p.recordDrillAnswer('ccar-f', qs[0], [99]);
    final a = p.saveDrill(b, qs, {
      0: [99],
    });
    expect(a.kind, AttemptKind.drill);
    expect(a.score!.correct, 0);
    expect(p.missedCount('ccar-f'), 1);
  });
}
