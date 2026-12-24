// The Learn module of one exam: the same content the web app shows
// (web/src/data/exams/<examId>/content.js), exported to JSON.

List<Map<String, dynamic>> _maps(Object? v) => (v as List? ?? const []).cast<Map<String, dynamic>>();
List<String> _strings(Object? v) => (v as List? ?? const []).map((e) => '$e').toList();
String _str(Object? v) => v == null ? '' : '$v';

class Topic {
  const Topic(this.name, this.desc);
  final String name;
  final String desc;
}

class LearnDomain {
  const LearnDomain({
    required this.id,
    required this.number,
    required this.short,
    required this.name,
    required this.weight,
    required this.color,
    required this.blurb,
    required this.tasks,
    required this.topics,
  });
  final String id;
  final int number;
  final String short;
  final String name;
  final num weight;
  final String color;
  final String blurb;
  final List<String> tasks;
  final List<Topic> topics;

  factory LearnDomain.fromJson(Map<String, dynamic> j) => LearnDomain(
    id: j['id'],
    number: j['num'],
    short: _str(j['short']),
    name: _str(j['name']),
    weight: j['weight'] ?? 0,
    color: _str(j['color']),
    blurb: _str(j['blurb']),
    tasks: _strings(j['tasks']),
    topics: _maps(j['topics']).map((t) => Topic(_str(t['name']), _str(t['desc']))).toList(),
  );
}

class TaskContent {
  const TaskContent({
    required this.id,
    required this.title,
    required this.summary,
    required this.keyRules,
    required this.antiPatterns,
    required this.examTips,
  });
  final String id;
  final String title;
  final String summary;
  final List<String> keyRules;
  final List<String> antiPatterns;
  final List<String> examTips;

  factory TaskContent.fromJson(String id, Map<String, dynamic> j) => TaskContent(
    id: id,
    title: _str(j['title']),
    summary: _str(j['summary']),
    keyRules: _strings(j['keyRules']),
    antiPatterns: _strings(j['antiPatterns']),
    examTips: _strings(j['examTips']),
  );
}

class Rule {
  const Rule(this.when, this.then);
  final String when;
  final String then;
}

class Trap {
  const Trap(this.trap, this.instead);
  final String trap;
  final String instead;
}

class GlossaryTerm {
  const GlossaryTerm(this.term, this.domain, this.def);
  final String term;
  final String domain;
  final String def;
}

class DocsDrift {
  const DocsDrift(this.topic, this.guide, this.docs);
  final String topic;
  final String guide;
  final String docs;
}

class RefRow {
  const RefRow(this.k, this.v);
  final String k;
  final String v;
}

class RefSection {
  const RefSection(this.title, this.rows);
  final String title;
  final List<RefRow> rows;
}

class ChecklistItem {
  const ChecklistItem(this.id, this.label, this.critical);
  final String id;
  final String label;
  final bool critical;
}

class Fact {
  const Fact(this.label, this.value);
  final String label;
  final String value;
}

class LearnContent {
  const LearnContent({
    required this.certName,
    required this.facts,
    required this.domains,
    required this.tasks,
    required this.rules,
    required this.traps,
    required this.glossary,
    required this.docsDrift,
    required this.reference,
    required this.checklist,
    required this.antiPatterns,
  });
  final String certName;
  final List<Fact> facts;
  final List<LearnDomain> domains;
  final Map<String, TaskContent> tasks;
  final Map<String, List<Rule>> rules;
  final Map<String, List<Trap>> traps;
  final List<GlossaryTerm> glossary;
  final List<DocsDrift> docsDrift;
  final List<RefSection> reference;
  final List<ChecklistItem> checklist;
  final List<String> antiPatterns;

  LearnDomain? domain(String id) {
    for (final d in domains) {
      if (d.id == id) return d;
    }
    return null;
  }

  static const _factLabels = {
    'items': 'Questions',
    'minutes': 'Minutes',
    'pass': 'Passing score',
    'itemTypes': 'Question types',
    'scoring': 'Scoring',
    'fee': 'Fee',
    'delivery': 'Delivery',
    'validity': 'Valid for',
    'retakes': 'Retakes',
    'renewal': 'Renewal',
    'scenarios': 'Scenarios',
    'audience': 'Audience',
    'guideVersion': 'Exam guide',
  };

  factory LearnContent.fromJson(Map<String, dynamic> j) {
    final factsJson = j['EXAM_FACTS'] as Map<String, dynamic>? ?? const {};
    final facts = [
      for (final e in _factLabels.entries)
        if (factsJson[e.key] != null && '${factsJson[e.key]}'.isNotEmpty) Fact(e.value, '${factsJson[e.key]}'),
    ];
    Map<String, List<T>> byDomain<T>(Object? v, T Function(Map<String, dynamic>) f) =>
        (v as Map? ?? const {}).map((k, list) => MapEntry('$k', _maps(list).map(f).toList()));
    return LearnContent(
      certName: _str((j['CERT'] as Map?)?['name']),
      facts: facts,
      domains: _maps(j['DOMAINS']).map(LearnDomain.fromJson).toList(),
      tasks: (j['TASK_CONTENT'] as Map? ?? const {}).map(
        (k, v) => MapEntry('$k', TaskContent.fromJson('$k', v as Map<String, dynamic>)),
      ),
      rules: byDomain(j['DECISION_RULES'], (m) => Rule(_str(m['when']), _str(m['then']))),
      traps: byDomain(j['EXAM_TRAPS'], (m) => Trap(_str(m['trap']), _str(m['instead']))),
      glossary: _maps(
        j['GLOSSARY'],
      ).map((m) => GlossaryTerm(_str(m['term']), _str(m['domain']), _str(m['def']))).toList(),
      docsDrift: _maps(
        j['DOCS_DRIFT'],
      ).map((m) => DocsDrift(_str(m['topic']), _str(m['guide']), _str(m['docs']))).toList(),
      reference: parseReference(j['REFERENCE']),
      checklist: _maps(
        j['EXAM_DAY_CHECKLIST'],
      ).map((m) => ChecklistItem(_str(m['id']), _str(m['label']), m['critical'] == true)).toList(),
      antiPatterns: _strings(j['ANTI_PATTERNS_ALL']),
    );
  }
}

const _refTitles = {
  'api': 'Messages API',
  'models': 'Models',
  'mcp': 'MCP primitives',
  'claudeCode': 'Claude Code',
  'claudeMd': 'CLAUDE.md levels',
  'patterns': 'Agent patterns',
};

String _titleFor(String key) {
  final known = _refTitles[key];
  if (known != null) return known;
  final spaced = key.replaceAllMapped(RegExp(r'([a-z])([A-Z])'), (m) => '${m[1]} ${m[2]}');
  return spaced.isEmpty ? key : spaced[0].toUpperCase() + spaced.substring(1);
}

/// Every exam but CCAR-F stores its quick reference as `{sections: [{title, rows: [{k, v}]}]}`.
/// CCAR-F keeps an older shape: named lists of small records. Both become sections here.
List<RefSection> parseReference(Object? raw) {
  if (raw is! Map) return const [];
  if (raw['sections'] is List) {
    return _maps(raw['sections'])
        .map(
          (s) => RefSection(_str(s['title']), _maps(s['rows']).map((r) => RefRow(_str(r['k']), _str(r['v']))).toList()),
        )
        .toList();
  }
  final out = <RefSection>[];
  void add(String key, Object? value) {
    if (value is List) {
      final rows = <RefRow>[];
      for (final item in value) {
        if (item is Map) {
          final entries = item.entries.where((e) => e.value != null && '${e.value}'.isNotEmpty).toList();
          if (entries.isEmpty) continue;
          final first = item.containsKey('k') ? item['k'] : entries.first.value;
          final rest = item.containsKey('v') ? '${item['v']}' : entries.skip(1).map((e) => '${e.value}').join(' · ');
          rows.add(RefRow('$first', rest));
        } else {
          rows.add(RefRow('$item', ''));
        }
      }
      out.add(RefSection(_titleFor(key), rows));
    } else if (value is Map) {
      value.forEach((k, v) => add('$k', v));
    }
  }

  raw.forEach((k, v) => add('$k', v));
  return out;
}
