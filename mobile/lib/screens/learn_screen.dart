import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/exam_repository.dart';
import '../models/learn.dart';
import '../state/exam_state.dart';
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
    return Scaffold(
      appBar: AppBar(title: const ExamSwitcher(suffix: 'Learn')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            child: Text(c.certName, style: Theme.of(context).textTheme.titleLarge),
          ),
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
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => DomainScreen(bundle: bundle, domain: d),
                ),
              ),
            ),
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
