import 'package:ctracer_mobile/engine/flashcards.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';

void main() {
  for (final id in examIds()) {
    group(id, () {
      final b = loadBundle(id);

      test('has its blueprint, Learn content and mock papers', () {
        expect(b.blueprint.examId, id);
        expect(b.papers, isNotEmpty);
        expect(b.content.domains.map((d) => d.id), b.blueprint.domains.map((d) => d.id));
        expect(b.content.tasks, isNotEmpty);
        expect(b.content.glossary, isNotEmpty);
        expect(b.content.reference, isNotEmpty);
        expect(b.content.checklist, isNotEmpty);
      });

      test('every paper has the blueprint item count', () {
        for (final p in b.papers) {
          expect(p.questions.length, b.blueprint.items, reason: p.id);
        }
      });

      test('every question has a valid key and a known domain and scenario', () {
        final domains = b.blueprint.domains.map((d) => d.id).toSet();
        for (final e in b.allQuestions) {
          final q = e.question;
          expect(q.correctIndexes.length, q.select, reason: q.qid);
          expect(q.options.length, greaterThan(q.select), reason: q.qid);
          expect(domains, contains(q.domain), reason: q.qid);
          if (q.scenarioId != null) expect(e.paper.scenario(q.scenarioId), isNotNull, reason: q.qid);
          expect(b.question(q.qid), same(q), reason: 'question ids are unique: ${q.qid}');
        }
      });

      test('flash cards have unique ids', () {
        final cards = buildCards(id, b.content);
        expect(cards, isNotEmpty);
        expect(cards.map((c) => c.id).toSet().length, cards.length);
        expect(cards.every((c) => c.front.isNotEmpty && c.back.isNotEmpty), isTrue);
      });
    });
  }
}
