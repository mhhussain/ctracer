import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine/drills.dart';
import '../models/exam.dart';
import '../state/account_state.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';
import '../widgets/exam_switcher.dart';
import 'paywall_screen.dart';
import 'question_runner_screen.dart';

/// Starts a drill for the current exam and opens it.
void startQuickDrill(
  BuildContext context, {
  required int count,
  Set<String> domains = const {},
  bool missedOnly = false,
}) {
  final bundle = context.read<ExamState>().bundle!;
  final access = context.read<AccountState>().access;
  final progress = context.read<ProgressState>();
  final qs = pickDrill(
    bundle: bundle,
    allowPaper: access.drillFromPaper,
    domains: domains,
    count: count,
    stats: progress.exam(bundle.examId).questions,
    missedOnly: missedOnly,
  );
  if (qs.isEmpty) {
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('No questions match that choice yet.')));
    return;
  }
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => QuestionRunnerScreen.drill(questions: qs)));
}

class PracticeScreen extends StatefulWidget {
  const PracticeScreen({super.key});

  @override
  State<PracticeScreen> createState() => _PracticeScreenState();
}

class _PracticeScreenState extends State<PracticeScreen> {
  final Set<String> _domains = {};
  int _count = 10;

  @override
  Widget build(BuildContext context) {
    final exams = context.watch<ExamState>();
    final bundle = exams.bundle!;
    final account = context.watch<AccountState>();
    final progress = context.watch<ProgressState>();
    final access = account.access;
    final best = progress.bestByPaper(bundle.examId);
    final active = progress.activeMock;
    final missed = progress.missedCount(bundle.examId);
    final pool = [
      for (var i = 0; i < bundle.papers.length; i++)
        if (access.drillFromPaper(i)) ...bundle.papers[i].questions,
    ].where((q) => _domains.isEmpty || _domains.contains(q.domain)).length;

    return Scaffold(
      appBar: AppBar(title: const ExamSwitcher(suffix: 'Practice')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          if (active != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Card(
                child: ListTile(
                  leading: const Icon(Icons.play_circle_outline),
                  title: Text('Mock in progress: ${active.paperTitle}'),
                  subtitle: Text(
                    active.examId == bundle.examId
                        ? '${active.answers.length} of ${active.qids.length} answered'
                        : 'It belongs to another certification. Tap to switch and continue.',
                  ),
                  onTap: () async {
                    if (active.examId != bundle.examId) await exams.select(active.examId);
                    if (!context.mounted) return;
                    Navigator.of(context).push(MaterialPageRoute(builder: (_) => const QuestionRunnerScreen.mock()));
                  },
                ),
              ),
            ),
          const SectionTitle('Practice drill'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Questions from the mock papers, with the answer and explanation after each one. '
                  'Questions you have not seen come first.',
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final d in bundle.content.domains)
                      FilterChip(
                        label: Text('D${d.number} ${d.short}'),
                        selected: _domains.contains(d.id),
                        onSelected: (on) => setState(() => on ? _domains.add(d.id) : _domains.remove(d.id)),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    SegmentedButton<int>(
                      showSelectedIcon: false,
                      segments: const [
                        ButtonSegment(value: 10, label: Text('10')),
                        ButtonSegment(value: 20, label: Text('20')),
                        ButtonSegment(value: 40, label: Text('40')),
                      ],
                      selected: {_count},
                      onSelectionChanged: (s) => setState(() => _count = s.first),
                    ),
                    const Spacer(),
                    FilledButton.icon(
                      icon: const Icon(Icons.bolt),
                      label: const Text('Start'),
                      onPressed: pool == 0
                          ? null
                          : () => startQuickDrill(context, count: _count, domains: {..._domains}),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  '$pool questions to draw from${access.unlocked ? '' : ' in the free mock'}.',
                  style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
                ),
              ],
            ),
          ),
          if (missed > 0)
            ListTile(
              leading: const Icon(Icons.replay),
              title: const Text('Drill the questions you missed'),
              subtitle: Text('$missed questions answered wrong last time'),
              trailing: access.missedDrill ? const Icon(Icons.chevron_right) : const LockBadge(),
              onTap: () => access.missedDrill
                  ? startQuickDrill(context, count: 20, domains: {..._domains}, missedOnly: true)
                  : Navigator.of(context).push(PaywallScreen.route()),
            ),
          SectionTitle(
            'Mock exams',
            trailing: Text(
              '${bundle.blueprint.items} Qs · ${bundle.blueprint.minutes} min',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
          for (var i = 0; i < bundle.papers.length; i++)
            _PaperTile(
              paper: bundle.papers[i],
              best: best[bundle.papers[i].id],
              pass: bundle.blueprint.pass,
              locked: !access.paper(i),
              onStart: (timed) => _startMock(context, bundle.papers[i], timed),
            ),
        ],
      ),
    );
  }

  Future<void> _startMock(BuildContext context, Paper paper, bool timed) async {
    final progress = context.read<ProgressState>();
    final bundle = context.read<ExamState>().bundle!;
    if (progress.activeMock != null) {
      final replace = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Start a new mock?'),
          content: Text(
            'You have ${progress.activeMock!.paperTitle} in progress. '
            'Starting a new mock discards it without a score.',
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Discard and start')),
          ],
        ),
      );
      if (replace != true) return;
    }
    progress.startMock(bundle, paper, timed: timed);
    if (!context.mounted) return;
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => const QuestionRunnerScreen.mock()));
  }
}

class _PaperTile extends StatelessWidget {
  const _PaperTile({
    required this.paper,
    required this.best,
    required this.pass,
    required this.locked,
    required this.onStart,
  });
  final Paper paper;
  final int? best;
  final int pass;
  final bool locked;
  final void Function(bool timed) onStart;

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
              children: [
                Expanded(child: Text(paper.title, style: Theme.of(context).textTheme.titleMedium)),
                if (best != null)
                  Text(
                    'Best $best',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: best! >= pass ? const Color(0xFF34D399) : const Color(0xFFF5A524),
                    ),
                  ),
                if (locked) const LockBadge(),
              ],
            ),
            if (paper.blurb.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(paper.blurb, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            ],
            const SizedBox(height: 10),
            if (locked)
              OutlinedButton.icon(
                icon: const Icon(Icons.lock_open),
                label: const Text('Unlock'),
                onPressed: () => Navigator.of(context).push(PaywallScreen.route()),
              )
            else
              Row(
                children: [
                  FilledButton.icon(
                    icon: const Icon(Icons.timer_outlined),
                    label: const Text('Timed'),
                    onPressed: () => onStart(true),
                  ),
                  const SizedBox(width: 10),
                  OutlinedButton(onPressed: () => onStart(false), child: const Text('Untimed')),
                ],
              ),
          ],
        ),
      ),
    ),
  );
}
