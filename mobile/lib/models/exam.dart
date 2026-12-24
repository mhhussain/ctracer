// Exam content as exported by data/exams/export.mjs into assets/exams/<examId>.json.
// The JSON mirrors the web app's data, so the two apps never drift: change the
// content in data/exams/ or web/src/data/exams/, then rerun the export.

List<T> _list<T>(Object? v, T Function(Map<String, dynamic>) f) =>
    (v as List? ?? const []).cast<Map<String, dynamic>>().map(f).toList();

List<String> _strings(Object? v) => (v as List? ?? const []).map((e) => '$e').toList();

String _str(Object? v) => v == null ? '' : '$v';

class ExamSummary {
  const ExamSummary({required this.examId, required this.code, required this.short, required this.name});
  final String examId;
  final String code;
  final String short;
  final String name;

  factory ExamSummary.fromJson(Map<String, dynamic> j) =>
      ExamSummary(examId: j['examId'], code: j['code'], short: j['short'], name: j['name']);
}

class BlueprintDomain {
  const BlueprintDomain({
    required this.id,
    required this.number,
    required this.name,
    required this.weight,
    required this.perPaper,
  });
  final String id;
  final int number;
  final String name;
  final num weight;
  final int perPaper;

  factory BlueprintDomain.fromJson(Map<String, dynamic> j) => BlueprintDomain(
    id: j['id'],
    number: j['num'],
    name: j['name'],
    weight: j['weight'],
    perPaper: j['perPaper'] ?? 0,
  );
}

class Blueprint {
  const Blueprint({
    required this.examId,
    required this.code,
    required this.name,
    required this.short,
    required this.items,
    required this.minutes,
    required this.pass,
    required this.scaleMax,
    required this.domains,
    required this.taskStatements,
  });
  final String examId;
  final String code;
  final String name;
  final String short;
  final int items;
  final int minutes;
  final int pass;
  final int scaleMax;
  final List<BlueprintDomain> domains;
  final Map<String, String> taskStatements;

  factory Blueprint.fromJson(Map<String, dynamic> j) => Blueprint(
    examId: j['examId'],
    code: j['code'],
    name: j['name'],
    short: j['short'] ?? j['code'],
    items: j['items'],
    minutes: j['minutes'],
    pass: j['pass'],
    scaleMax: (j['scale'] as List).last,
    domains: _list(j['domains'], BlueprintDomain.fromJson),
    taskStatements: (j['taskStatements'] as Map? ?? const {}).map((k, v) => MapEntry('$k', '$v')),
  );
}

class Option {
  const Option({required this.text, required this.why, required this.correct});
  final String text;
  final String why;
  final bool correct;

  factory Option.fromJson(Map<String, dynamic> j) =>
      Option(text: _str(j['text']), why: _str(j['why']), correct: j['correct'] == true);

  Map<String, dynamic> toJson() => {'text': text, 'why': why, 'correct': correct};
}

class Question {
  const Question({
    required this.qid,
    required this.scenarioId,
    required this.domain,
    required this.task,
    required this.select,
    required this.situation,
    required this.prompt,
    required this.options,
    required this.explanation,
    required this.docsNote,
  });
  final String qid;
  final String? scenarioId;
  final String domain;
  final String task;
  final int select;
  final String? situation;
  final String prompt;
  final List<Option> options;
  final String explanation;
  final String? docsNote;

  bool get isMulti => select > 1;
  List<int> get correctIndexes => [
    for (var i = 0; i < options.length; i++)
      if (options[i].correct) i,
  ];

  factory Question.fromJson(Map<String, dynamic> j) => Question(
    qid: j['qid'],
    scenarioId: j['scenarioId'],
    domain: j['domain'],
    task: _str(j['task']),
    select: j['select'] ?? 1,
    situation: j['situation'],
    prompt: _str(j['prompt']),
    options: _list(j['opts'], Option.fromJson),
    explanation: _str(j['explanation']),
    docsNote: j['docsNote'],
  );

  /// The practice-instance shape the web app stores with an attempt.
  Map<String, dynamic> toInstanceJson() => {
    'qid': qid,
    'scenarioId': scenarioId,
    'domain': domain,
    'task': task,
    'type': isMulti ? 'multi' : 'single',
    'select': select,
    'situation': situation,
    'prompt': prompt,
    'opts': options.map((o) => o.toJson()).toList(),
    'explanation': explanation,
    'docsNote': docsNote,
  };
}

class Scenario {
  const Scenario({
    required this.id,
    required this.title,
    required this.setup,
    required this.systems,
    required this.constraints,
  });
  final String id;
  final String title;
  final String setup;
  final List<String> systems;
  final List<String> constraints;

  factory Scenario.fromJson(Map<String, dynamic> j) => Scenario(
    id: j['id'],
    title: _str(j['title']),
    setup: _str(j['setup']),
    systems: _strings(j['systems']),
    constraints: _strings(j['constraints']),
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'setup': setup,
    'systems': systems,
    'constraints': constraints,
  };
}

class Paper {
  const Paper({
    required this.id,
    required this.title,
    required this.blurb,
    required this.scenarios,
    required this.questions,
  });
  final String id;
  final String title;
  final String blurb;
  final List<Scenario> scenarios;
  final List<Question> questions;

  Scenario? scenario(String? id) {
    if (id == null) return null;
    for (final s in scenarios) {
      if (s.id == id) return s;
    }
    return null;
  }

  factory Paper.fromJson(Map<String, dynamic> j) {
    final p = j['paper'] as Map<String, dynamic>;
    return Paper(
      id: p['id'],
      title: _str(p['title']),
      blurb: _str(p['blurb']),
      scenarios: _list(j['scenarios'], Scenario.fromJson),
      questions: _list(j['questions'], Question.fromJson),
    );
  }
}
