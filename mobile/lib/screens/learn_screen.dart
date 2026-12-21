import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/exam_repository.dart';
import '../models/learn.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/exam_switcher.dart';

/// The study material: the same Learn content as the web app, free for every exam.
class LearnScreen extends StatelessWidget {
  const LearnScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final bundle = context.watch<ExamState>().bundle!;
    final c = bundle.content;
    void open(Widget w) => Navigator.of(context).push(MaterialPageRoute(builder: (_) => w));
    return Scaffold(
      appBar: AppBar(title: const ExamSwitcher(suffix: 'Learn')),
      body: ListView(
        children: [
          const SectionTitle('Domains'),
          for (final d in c.domains)
            ListTile(
              leading: CircleAvatar(
                backgroundColor: domainColor(d.color).withValues(alpha: 0.18),
                child: Text(
                  '${d.number}',
                  style: TextStyle(color: domainColor(d.color), fontWeight: FontWeight.w700),
                ),
              ),
              title: Text(d.name),
              subtitle: Text('${d.weight}% of the exam · ${d.tasks.length} task statements'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => open(DomainScreen(bundle: bundle, domain: d)),
            ),
          const SectionTitle('Reference'),
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: const Text('Exam overview'),
            subtitle: Text(c.certName),
            onTap: () => open(OverviewScreen(bundle: bundle)),
          ),
          ListTile(
            leading: const Icon(Icons.abc),
            title: const Text('Glossary'),
            subtitle: Text('${c.glossary.length} terms'),
            onTap: () => open(GlossaryScreen(bundle: bundle)),
          ),
          if (c.reference.isNotEmpty)
            ListTile(
              leading: const Icon(Icons.table_chart_outlined),
              title: const Text('Quick reference'),
              onTap: () => open(ReferenceScreen(bundle: bundle)),
            ),
          if (c.docsDrift.isNotEmpty)
            ListTile(
              leading: const Icon(Icons.compare_arrows),
              title: const Text('Exam guide vs current docs'),
              subtitle: const Text('Where the exam expects an older answer'),
              onTap: () => open(DocsDriftScreen(bundle: bundle)),
            ),
          if (c.antiPatterns.isNotEmpty)
            ListTile(
              leading: const Icon(Icons.block),
              title: const Text('Anti-patterns'),
              subtitle: Text('${c.antiPatterns.length} wrong answers the exam likes'),
              onTap: () => open(_SimpleListScreen(title: 'Anti-patterns', items: c.antiPatterns)),
            ),
          ListTile(
            leading: const Icon(Icons.checklist),
            title: const Text('Exam-day checklist'),
            onTap: () => open(ChecklistScreen(bundle: bundle)),
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }
}

class DomainScreen extends StatelessWidget {
  const DomainScreen({super.key, required this.bundle, required this.domain});
  final ExamBundle bundle;
  final LearnDomain domain;

  @override
  Widget build(BuildContext context) {
    final c = bundle.content;
    final color = domainColor(domain.color);
    final rules = c.rules[domain.id] ?? const [];
    final traps = c.traps[domain.id] ?? const [];
    return Scaffold(
      appBar: AppBar(title: Text('Domain ${domain.number}')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(height: 4, width: 48, color: color),
                const SizedBox(height: 10),
                Text(domain.name, style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 4),
                Text('${domain.weight}% of the scored questions', style: TextStyle(color: color)),
                const SizedBox(height: 12),
                Text(domain.blurb),
              ],
            ),
          ),
          const SectionTitle('Task statements'),
          for (final id in domain.tasks)
            if (c.tasks[id] != null)
              ListTile(
                leading: Text(
                  id,
                  style: TextStyle(color: color, fontWeight: FontWeight.w700),
                ),
                title: Text(c.tasks[id]!.title),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => TaskScreen(bundle: bundle, task: c.tasks[id]!, color: color),
                  ),
                ),
              ),
          if (domain.topics.isNotEmpty) ...[
            const SectionTitle('Topics'),
            for (final t in domain.topics) ListTile(title: Text(t.name), subtitle: Text(t.desc), dense: true),
          ],
          if (rules.isNotEmpty) ...[
            const SectionTitle('Decision rules'),
            for (final r in rules)
              _PairCard(
                top: 'When ${_lower(r.when)}',
                bottom: r.then,
                icon: Icons.arrow_forward,
                color: const Color(0xFF34D399),
              ),
          ],
          if (traps.isNotEmpty) ...[
            const SectionTitle('Exam traps'),
            for (final t in traps)
              _PairCard(top: t.trap, bottom: t.instead, icon: Icons.close, color: const Color(0xFFF87171)),
          ],
        ],
      ),
    );
  }
}

String _lower(String s) => s.isEmpty ? s : s[0].toLowerCase() + s.substring(1);

class _PairCard extends StatelessWidget {
  const _PairCard({required this.top, required this.bottom, required this.icon, required this.color});
  final String top;
  final String bottom;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
    child: Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(icon, size: 18, color: color),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(top, style: const TextStyle(fontWeight: FontWeight.w600)),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Padding(padding: const EdgeInsets.only(left: 26), child: Text(bottom)),
          ],
        ),
      ),
    ),
  );
}

class TaskScreen extends StatelessWidget {
  const TaskScreen({super.key, required this.bundle, required this.task, required this.color});
  final ExamBundle bundle;
  final TaskContent task;
  final Color color;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('Task ${task.id}')),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
      children: [
        Text(task.title, style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 12),
        Text(task.summary),
        if (task.keyRules.isNotEmpty) ...[
          const SizedBox(height: 20),
          Text('Key rules', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Bullets(task.keyRules, color: color),
        ],
        if (task.antiPatterns.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text('Anti-patterns', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Bullets(task.antiPatterns, icon: Icons.close, iconSize: 16, color: const Color(0xFFF87171)),
        ],
        if (task.examTips.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text('Exam tips', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Bullets(task.examTips, icon: Icons.lightbulb_outline, iconSize: 16, color: const Color(0xFFF5A524)),
        ],
      ],
    ),
  );
}

class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key, required this.bundle});
  final ExamBundle bundle;

  @override
  Widget build(BuildContext context) {
    final c = bundle.content;
    return Scaffold(
      appBar: AppBar(title: const Text('Exam overview')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
            child: Text(c.certName, style: Theme.of(context).textTheme.headlineSmall),
          ),
          for (final f in c.facts) ListTile(title: Text(f.label), subtitle: Text(f.value)),
          const SectionTitle('Domain weights'),
          for (final d in c.domains)
            ListTile(
              dense: true,
              leading: DomainChip(bundle: bundle, domainId: d.id),
              title: Text(d.name),
              trailing: Text('${d.weight}%'),
            ),
        ],
      ),
    );
  }
}

class GlossaryScreen extends StatefulWidget {
  const GlossaryScreen({super.key, required this.bundle});
  final ExamBundle bundle;

  @override
  State<GlossaryScreen> createState() => _GlossaryScreenState();
}

class _GlossaryScreenState extends State<GlossaryScreen> {
  String _q = '';

  @override
  Widget build(BuildContext context) {
    final q = _q.toLowerCase();
    final terms =
        widget.bundle.content.glossary
            .where((g) => q.isEmpty || g.term.toLowerCase().contains(q) || g.def.toLowerCase().contains(q))
            .toList()
          ..sort((a, b) => a.term.toLowerCase().compareTo(b.term.toLowerCase()));
    return Scaffold(
      appBar: AppBar(title: const Text('Glossary')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            child: TextField(
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                hintText: 'Search terms',
                border: OutlineInputBorder(),
              ),
              onChanged: (v) => setState(() => _q = v),
            ),
          ),
          Expanded(
            child: terms.isEmpty
                ? const EmptyNote('No terms match.')
                : ListView.builder(
                    itemCount: terms.length,
                    itemBuilder: (_, i) => ListTile(
                      title: Row(
                        children: [
                          Expanded(
                            child: Text(terms[i].term, style: const TextStyle(fontWeight: FontWeight.w600)),
                          ),
                          if (terms[i].domain.isNotEmpty) DomainChip(bundle: widget.bundle, domainId: terms[i].domain),
                        ],
                      ),
                      subtitle: Text(terms[i].def),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}

class ReferenceScreen extends StatelessWidget {
  const ReferenceScreen({super.key, required this.bundle});
  final ExamBundle bundle;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Quick reference')),
    body: ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        for (final s in bundle.content.reference) ...[
          SectionTitle(s.title),
          for (final r in s.rows)
            ListTile(
              dense: true,
              title: Text(r.k, style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: r.v.isEmpty ? null : Text(r.v),
            ),
        ],
      ],
    ),
  );
}

class DocsDriftScreen extends StatelessWidget {
  const DocsDriftScreen({super.key, required this.bundle});
  final ExamBundle bundle;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Guide vs current docs')),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
      children: [
        const Text(
          'On the exam, answer by the exam guide. These are the places where current docs say something newer.',
        ),
        const SizedBox(height: 12),
        for (final d in bundle.content.docsDrift)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(d.topic, style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 8),
                    Text('Exam guide', style: TextStyle(color: Theme.of(context).colorScheme.primary, fontSize: 12)),
                    Text(d.guide),
                    const SizedBox(height: 8),
                    Text('Current docs', style: TextStyle(color: Theme.of(context).colorScheme.tertiary, fontSize: 12)),
                    Text(d.docs),
                  ],
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

class ChecklistScreen extends StatelessWidget {
  const ChecklistScreen({super.key, required this.bundle});
  final ExamBundle bundle;

  @override
  Widget build(BuildContext context) {
    final progress = context.watch<ProgressState>();
    final ticks = progress.exam(bundle.examId).checklist;
    final items = bundle.content.checklist;
    final done = items.where((i) => ticks[i.id] == true).length;
    return Scaffold(
      appBar: AppBar(title: const Text('Exam-day checklist')),
      body: ListView(
        children: [
          Padding(padding: const EdgeInsets.fromLTRB(16, 0, 16, 8), child: Text('$done of ${items.length} done')),
          for (final i in items)
            CheckboxListTile(
              value: ticks[i.id] == true,
              onChanged: (v) => progress.setChecklist(bundle.examId, i.id, v == true),
              title: Text(i.label),
              subtitle: i.critical ? const Text('Must do') : null,
              controlAffinity: ListTileControlAffinity.leading,
            ),
        ],
      ),
    );
  }
}

class _SimpleListScreen extends StatelessWidget {
  const _SimpleListScreen({required this.title, required this.items});
  final String title;
  final List<String> items;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(title)),
    body: ListView(
      padding: const EdgeInsets.all(16),
      children: [Bullets(items, icon: Icons.close, iconSize: 16, color: const Color(0xFFF87171))],
    ),
  );
}
