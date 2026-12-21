import 'dart:convert';
import 'dart:io';

import 'package:ctracer_mobile/engine/scoring.dart';
import 'package:ctracer_mobile/models/attempt.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';

void main() {
  group('scoring matches the web engine (data/exams/engine.mjs)', () {
    final golden = jsonDecode(File('test/fixtures/scoring_golden.json').readAsStringSync()) as Map<String, dynamic>;
    for (final c in (golden['cases'] as List).cast<Map<String, dynamic>>()) {
      test('${c['examId']} ${c['paperId']} ${c['pattern']}', () {
        final bundle = loadBundle(c['examId']);
        final paper = bundle.paper(c['paperId'])!;
        final score = scoreQuestions(bundle.blueprint, paper.questions, Attempt.parseAnswers(c['answers']));
        expect(score.scaled, c['scaled']);
        expect(score.pct, c['pct']);
        expect(score.correct, c['correct']);
        expect(score.pass, c['pass']);
        expect(score.points, (c['points'] as Map).map((k, v) => MapEntry(k, v)));
      });
    }
  });

  test('multi-select is right only when the chosen set equals the key', () {
    expect(isAnswerCorrect([0, 2], [0, 2]), isTrue);
    expect(isAnswerCorrect([2, 0], [0, 2]), isTrue);
    expect(isAnswerCorrect([0], [0, 2]), isFalse);
    expect(isAnswerCorrect([0, 1, 2], [0, 2]), isFalse);
    expect(isAnswerCorrect(null, [1]), isFalse);
  });

  test('normalizeSelection sorts and drops duplicates and negatives', () {
    expect(normalizeSelection([3, 1, 3, -1]), [1, 3]);
    expect(normalizeSelection(null), isEmpty);
  });

  test('score survives a JSON round trip', () {
    final bundle = loadBundle('ccar-f');
    final paper = bundle.papers.first;
    final s = scoreQuestions(bundle.blueprint, paper.questions, {0: paper.questions[0].correctIndexes});
    final back = Score.fromJson(jsonDecode(jsonEncode(s.toJson())) as Map<String, dynamic>);
    expect(back.scaled, s.scaled);
    expect(back.perDomain[paper.questions[0].domain]!.correct, 1);
  });
}
