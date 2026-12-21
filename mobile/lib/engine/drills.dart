import 'dart:math';

import '../data/exam_repository.dart';
import '../models/attempt.dart';
import '../models/exam.dart';

/// Picks questions for a practice drill. Unseen questions come first, then the
/// ones answered wrong last time, then the rest; ties are shuffled.
List<Question> pickDrill({
  required ExamBundle bundle,
  required bool Function(int paperIndex) allowPaper,
  required Set<String> domains,
  required int count,
  required Map<String, QuestionStat> stats,
  bool missedOnly = false,
  Random? random,
}) {
  final rnd = random ?? Random();
  final pool = <Question>[];
  for (var i = 0; i < bundle.papers.length; i++) {
    if (!allowPaper(i)) continue;
    for (final q in bundle.papers[i].questions) {
      if (domains.isNotEmpty && !domains.contains(q.domain)) continue;
      final s = stats[q.qid];
      if (missedOnly && (s == null || s.lastCorrect)) continue;
      pool.add(q);
    }
  }
  pool.shuffle(rnd);
  int rank(Question q) {
    final s = stats[q.qid];
    if (s == null || s.seen == 0) return 0;
    return s.lastCorrect ? 2 : 1;
  }

  final buckets = [<Question>[], <Question>[], <Question>[]];
  for (final q in pool) {
    buckets[rank(q)].add(q);
  }
  return buckets.expand((b) => b).take(count).toList();
}
