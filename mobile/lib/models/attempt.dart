import '../engine/scoring.dart';

/// A mock exam sitting (a whole paper, usually timed) or a practice drill.
enum AttemptKind { mock, drill }

class Attempt {
  Attempt({
    required this.id,
    required this.examId,
    required this.kind,
    required this.timed,
    required this.qids,
    required this.createdAt,
    this.paperId,
    this.paperTitle = '',
    this.durationMs,
    this.submittedAt,
    Map<int, List<int>>? answers,
    Set<int>? flags,
    this.score,
    this.source = 'mobile',
  }) : answers = answers ?? {},
       flags = flags ?? {};

  final String id;
  final String examId;
  final AttemptKind kind;
  final bool timed;
  final String? paperId;
  final String paperTitle;
  final List<String> qids;
  final int createdAt;
  final int? durationMs;
  int? submittedAt;
  final Map<int, List<int>> answers;
  final Set<int> flags;
  Score? score;

  /// 'mobile' for attempts made in this app, 'web' for ones read back from the web app's history.
  final String source;

  bool get submitted => submittedAt != null;

  /// Milliseconds left on a timed attempt, never below zero.
  int remainingMs(int nowMs) => durationMs == null ? 0 : (createdAt + durationMs! - nowMs).clamp(0, durationMs!);

  static String newId() => 'm${DateTime.now().millisecondsSinceEpoch}_${DateTime.now().microsecond}';

  Map<String, dynamic> toJson() => {
    'id': id,
    'examId': examId,
    'kind': kind.name,
    'timed': timed,
    'paperId': paperId,
    'paperTitle': paperTitle,
    'qids': qids,
    'createdAt': createdAt,
    'durationMs': durationMs,
    'submittedAt': submittedAt,
    'answers': answers.map((k, v) => MapEntry('$k', v)),
    'flags': flags.toList(),
    'score': score?.toJson(),
    'source': source,
  };

  factory Attempt.fromJson(Map<String, dynamic> j) => Attempt(
    id: j['id'],
    examId: j['examId'],
    kind: AttemptKind.values.byName(j['kind'] ?? 'mock'),
    timed: j['timed'] == true,
    paperId: j['paperId'],
    paperTitle: j['paperTitle'] ?? '',
    qids: (j['qids'] as List).cast<String>(),
    createdAt: j['createdAt'],
    durationMs: j['durationMs'],
    submittedAt: j['submittedAt'],
    answers: parseAnswers(j['answers']),
    flags: ((j['flags'] as List?) ?? const []).map((e) => (e as num).toInt()).toSet(),
    score: j['score'] == null ? null : Score.fromJson((j['score'] as Map).cast<String, dynamic>()),
    source: j['source'] ?? 'mobile',
  );

  /// Answers as the web app stores them: `{ "0": 2, "1": [0, 3] }`.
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

/// How the user has done on one question across drills and mocks.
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
