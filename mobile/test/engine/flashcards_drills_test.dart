import 'dart:math';

import 'package:ctracer_mobile/config/access.dart';
import 'package:ctracer_mobile/engine/drills.dart';
import 'package:ctracer_mobile/engine/flashcards.dart';
import 'package:ctracer_mobile/models/attempt.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';

void main() {
  final now = DateTime(2026, 12, 21, 9);

  group('Leitner card state', () {
    test('knowing a card moves it up a box and schedules it later', () {
      final s = CardState()..review(knewIt: true, now: now);
      expect(s.box, 1);
      expect(DateTime.fromMillisecondsSinceEpoch(s.due), now.add(const Duration(days: 1)));
      s.review(knewIt: true, now: now);
      expect(s.box, 2);
      expect(DateTime.fromMillisecondsSinceEpoch(s.due), now.add(const Duration(days: 3)));
    });

    test('missing a card sends it back to box 1, due again soon', () {
      final s = CardState(box: 4, due: 0)..review(knewIt: false, now: now);
      expect(s.box, 1);
      expect(DateTime.fromMillisecondsSinceEpoch(s.due), now.add(const Duration(minutes: 10)));
    });

    test('the box never goes past the last one', () {
      final s = CardState(box: CardState.maxBox)..review(knewIt: true, now: now);
      expect(s.box, CardState.maxBox);
    });
  });

  group('study queue', () {
    final cards = buildCards('ccar-f', loadBundle('ccar-f').content);

    test('due cards come before new ones, oldest due first', () {
      final states = {
        cards[5].id: CardState(box: 2, due: now.subtract(const Duration(days: 1)).millisecondsSinceEpoch),
        cards[9].id: CardState(box: 1, due: now.subtract(const Duration(days: 3)).millisecondsSinceEpoch),
        cards[2].id: CardState(box: 3, due: now.add(const Duration(days: 2)).millisecondsSinceEpoch),
      };
      final q = studyQueue(cards, states, now, limit: 5, newLimit: 3);
      expect(q.take(2).map((c) => c.id), [cards[9].id, cards[5].id]);
      expect(q.length, 5);
      expect(q.any((c) => c.id == cards[2].id), isFalse, reason: 'not due yet');
      expect(dueCount(cards, states, now), 2);
    });

    test('free users get the first cards of every deck', () {
      final free = allowedCards(cards, unlocked: false);
      for (final k in DeckKind.values) {
        expect(free.where((c) => c.kind == k).length, lessThanOrEqualTo(Access.freeCardsPerDeck));
        expect(free.where((c) => c.kind == k), isNotEmpty);
      }
      expect(allowedCards(cards, unlocked: true).length, cards.length);
    });
  });

  group('drills', () {
    final b = loadBundle('ccar-p');

    test('respect the papers the user can open', () {
      final qs = pickDrill(bundle: b, allowPaper: (i) => i == 0, domains: {}, count: 500, stats: {}, random: Random(1));
      final paper1 = b.papers.first.questions.map((q) => q.qid).toSet();
      expect(qs.length, paper1.length);
      expect(qs.every((q) => paper1.contains(q.qid)), isTrue);
    });

    test('filter by domain', () {
      final qs = pickDrill(
        bundle: b,
        allowPaper: (_) => true,
        domains: {'d3'},
        count: 30,
        stats: {},
        random: Random(2),
      );
      expect(qs, hasLength(30));
      expect(qs.every((q) => q.domain == 'd3'), isTrue);
    });

    test('unseen questions first, then missed, then the rest', () {
      final all = b.papers.first.questions;
      final stats = {
        for (final q in all.skip(2)) q.qid: QuestionStat(seen: 1, correct: 1, lastCorrect: true),
        all[0].qid: QuestionStat(seen: 1, lastCorrect: false),
      };
      final qs = pickDrill(
        bundle: b,
        allowPaper: (i) => i == 0,
        domains: {},
        count: 3,
        stats: stats,
        random: Random(3),
      );
      expect(qs[0].qid, all[1].qid, reason: 'the only unseen question');
      expect(qs[1].qid, all[0].qid, reason: 'the missed one');
    });

    test('missed-only drills hold only questions answered wrong last time', () {
      final q = b.papers.first.questions;
      final stats = {
        q[0].qid: QuestionStat(seen: 2, lastCorrect: false),
        q[1].qid: QuestionStat(seen: 1, lastCorrect: true),
      };
      final qs = pickDrill(bundle: b, allowPaper: (_) => true, domains: {}, count: 10, stats: stats, missedOnly: true);
      expect(qs.map((x) => x.qid), [q[0].qid]);
    });
  });
}
