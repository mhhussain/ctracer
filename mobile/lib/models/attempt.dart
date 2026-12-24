import '../engine/scoring.dart';

/// A finished practice drill.
class Attempt {
  Attempt({
    required this.id,
    required this.examId,
    required this.qids,
    required this.submittedAt,
    required this.answers,
    required this.score,
  });

  final String id;
  final String examId;
  final List<String> qids;
  final int submittedAt;
  final Map<int, List<int>> answers;
  final Score score;

  static String newId() => 'd${DateTime.now().microsecondsSinceEpoch}';

  Map<String, dynamic> toJson() => {
    'id': id,
    'examId': examId,
    'qids': qids,
    'submittedAt': submittedAt,
    'answers': answers.map((k, v) => MapEntry('$k', v)),
    'score': score.toJson(),
  };

  factory Attempt.fromJson(Map<String, dynamic> j) => Attempt(
    id: j['id'],
    examId: j['examId'],
    qids: (j['qids'] as List).cast<String>(),
    submittedAt: j['submittedAt'],
    answers: parseAnswers(j['answers']),
    score: Score.fromJson((j['score'] as Map).cast<String, dynamic>()),
  );

  /// Answers keyed by question index: `{ "0": 2, "1": [0, 3] }`.
  static Map<int, List<int>> parseAnswers(Object? raw) {
    final out = <int, List<int>>{};
    if (raw is Map) {
      raw.forEach((k, v) {
        final i = int.tryParse('$k');
        if (i == null || v == null) return;
        final sel = v is List ? v.map((e) => (e as num).toInt()) : [(v as num).toInt()];
        final n = normalizeSelection(sel);
        if (n.isNotEmpty) out[i] = n;
      });
    }
    return out;
  }
}

/// How the user has done on one question across drills.
class QuestionStat {
  QuestionStat({this.seen = 0, this.correct = 0, this.lastCorrect = false, this.lastSeen = 0});
  int seen;
  int correct;
  bool lastCorrect;
  int lastSeen;

  Map<String, dynamic> toJson() => {'seen': seen, 'correct': correct, 'lastCorrect': lastCorrect, 'lastSeen': lastSeen};
  factory QuestionStat.fromJson(Map<String, dynamic> j) => QuestionStat(
    seen: j['seen'] ?? 0,
    correct: j['correct'] ?? 0,
    lastCorrect: j['lastCorrect'] == true,
    lastSeen: j['lastSeen'] ?? 0,
  );
}
