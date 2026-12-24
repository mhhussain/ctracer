// Dart port of the scorer in data/exams/engine.mjs (scoreItems, scaledScore, domainPoints).
// test/engine/scoring_test.dart checks it against the same rules as the web app.
import '../models/exam.dart';

/// Selections are always a sorted list of distinct option indexes.
List<int> normalizeSelection(Iterable<int>? a) {
  if (a == null) return const [];
  final s = a.where((n) => n >= 0).toSet().toList()..sort();
  return s;
}

/// A multi-select item is correct only when the chosen set equals the key exactly.
bool isAnswerCorrect(Iterable<int>? selected, List<int> correct) {
  final sel = normalizeSelection(selected);
  if (sel.length != correct.length) return false;
  return correct.every(sel.contains);
}

class Tally {
  Tally([this.correct = 0, this.total = 0]);
  int correct;
  int total;
  Map<String, int> toJson() => {'correct': correct, 'total': total};
  factory Tally.fromJson(Map<String, dynamic> j) =>
      Tally((j['correct'] as num?)?.toInt() ?? 0, (j['total'] as num?)?.toInt() ?? 0);
}

class Score {
  Score({
    required this.correct,
    required this.total,
    required this.pct,
    required this.scaled,
    required this.pass,
    required this.perDomain,
    required this.perScenario,
    required this.points,
  });
  final int correct;
  final int total;
  final int pct;
  final int scaled;
  final bool pass;
  final Map<String, Tally> perDomain;
  final Map<String, Tally> perScenario;
  final Map<String, int> points;

  static const bankVersion = 2;

  Map<String, dynamic> toJson() => {
    'bankVersion': bankVersion,
    'correct': correct,
    'total': total,
    'pct': pct,
    'scaled': scaled,
    'pass': pass,
    'perDomain': perDomain.map((k, v) => MapEntry(k, v.toJson())),
    'perScenario': perScenario.map((k, v) => MapEntry(k, v.toJson())),
    'points': points,
  };

  factory Score.fromJson(Map<String, dynamic> j) {
    Map<String, Tally> tallies(Object? v) =>
        (v as Map? ?? const {}).map((k, t) => MapEntry('$k', Tally.fromJson((t as Map).cast<String, dynamic>())));
    return Score(
      correct: (j['correct'] as num?)?.toInt() ?? 0,
      total: (j['total'] as num?)?.toInt() ?? 0,
      pct: (j['pct'] as num?)?.toInt() ?? 0,
      scaled: (j['scaled'] as num?)?.toInt() ?? 0,
      pass: j['pass'] == true,
      perDomain: tallies(j['perDomain']),
      perScenario: tallies(j['perScenario']),
      points: (j['points'] as Map? ?? const {}).map((k, v) => MapEntry('$k', (v as num).toInt())),
    );
  }
}

/// Each domain contributes weight% of the scale maximum, scaled by its share answered correctly.
int scaledScore(Blueprint b, Map<String, Tally> perDomain) {
  var total = 0.0;
  for (final d in b.domains) {
    final pd = perDomain[d.id];
    if (pd == null || pd.total == 0) continue;
    total += (d.weight / 100) * b.scaleMax * (pd.correct / pd.total);
  }
  return _round(total);
}

Map<String, int> domainPoints(Blueprint b, Map<String, Tally> perDomain) => {
  for (final d in b.domains)
    d.id: (perDomain[d.id]?.total ?? 0) == 0
        ? 0
        : _round((d.weight / 100) * b.scaleMax * (perDomain[d.id]!.correct / perDomain[d.id]!.total)),
};

// JavaScript's Math.round: halves round up (towards +infinity).
int _round(double x) => (x + 0.5).floor();

/// Scores [questions] against [answers] (index -> selected option indexes).
Score scoreQuestions(Blueprint b, List<Question> questions, Map<int, List<int>> answers) {
  final perDomain = {for (final d in b.domains) d.id: Tally()};
  final perScenario = <String, Tally>{};
  var correct = 0;
  for (var i = 0; i < questions.length; i++) {
    final q = questions[i];
    final ok = isAnswerCorrect(answers[i], q.correctIndexes);
    final pd = perDomain.putIfAbsent(q.domain, Tally.new);
    pd.total++;
    final ps = q.scenarioId == null ? null : perScenario.putIfAbsent(q.scenarioId!, Tally.new);
    ps?.total++;
    if (ok) {
      correct++;
      pd.correct++;
      ps?.correct++;
    }
  }
  final total = questions.length;
  final scaled = scaledScore(b, perDomain);
  return Score(
    correct: correct,
    total: total,
    pct: total == 0 ? 0 : _round(correct / total * 100),
    scaled: scaled,
    pass: scaled >= b.pass,
    perDomain: perDomain,
    perScenario: perScenario,
    points: domainPoints(b, perDomain),
  );
}
