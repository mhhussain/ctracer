import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine/flashcards.dart';
import '../models/attempt.dart';
import '../state/account_state.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';
import '../widgets/exam_switcher.dart';
import 'paywall_screen.dart';
import 'practice_screen.dart';
import 'question_runner_screen.dart';
import 'results_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key, required this.onOpenTab});
  final void Function(int tab) onOpenTab;

  @override
  Widget build(BuildContext context) {
    final bundle = context.watch<ExamState>().bundle!;
    final progress = context.watch<ProgressState>();
    final account = context.watch<AccountState>();
    final b = bundle.blueprint;
    final mocks = progress.mocksFor(b.examId);
    final best = mocks.map((a) => a.score?.scaled ?? 0).fold<int>(0, (m, s) => s > m ? s : m);
    final cards = allowedCards(buildCards(b.examId, bundle.content), unlocked: account.unlocked);
    final due = dueCount(cards, progress.exam(b.examId).cards, DateTime.now());
    final missed = progress.missedCount(b.examId);
    final active = progress.activeMock?.examId == b.examId ? progress.activeMock : null;

    return Scaffold(
      appBar: AppBar(title: const ExamSwitcher()),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            child: Text(b.name, style: Theme.of(context).textTheme.titleLarge),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            child: Text(
              '${b.items} questions · ${b.minutes} min · pass ${b.pass}/${b.scaleMax}',
              style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
            ),
          ),
          if (active != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Card(
                child: ListTile(
                  leading: const Icon(Icons.play_circle_outline),
                  title: Text('Continue ${active.paperTitle}'),
                  subtitle: Text('${active.answers.length} of ${active.qids.length} answered'),
                  onTap: () =>
                      Navigator.of(context).push(MaterialPageRoute(builder: (_) => const QuestionRunnerScreen.mock())),
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Row(
              children: [
                _Stat(label: 'Best mock', value: mocks.isEmpty ? '—' : '$best', good: best >= b.pass),
                const SizedBox(width: 10),
                _Stat(label: 'Mocks sat', value: '${mocks.length}'),
                const SizedBox(width: 10),
                _Stat(label: 'Cards due', value: '$due'),
              ],
            ),
          ),
          const SectionTitle('Study now'),
          _Action(
            icon: Icons.bolt,
            title: 'Quick drill',
            subtitle: '10 questions with feedback after each one',
            onTap: () => startQuickDrill(context, count: 10),
          ),
          _Action(
            icon: Icons.style,
            title: 'Flash cards',
            subtitle: due > 0 ? '$due cards due for review' : 'Glossary, decision rules and exam traps',
            onTap: () => onOpenTab(3),
          ),
          _Action(
            icon: Icons.timer_outlined,
            title: 'Mock exams',
            subtitle: '${bundle.papers.length} full papers, scored out of ${b.scaleMax}',
            onTap: () => onOpenTab(2),
          ),
          if (missed > 0)
            _Action(
              icon: Icons.replay,
              title: 'Missed questions',
              subtitle: '$missed to try again',
              locked: !account.access.missedDrill,
              onTap: () => account.access.missedDrill
                  ? startQuickDrill(context, count: 20, missedOnly: true)
                  : Navigator.of(context).push(PaywallScreen.route()),
            ),
          if (!account.unlocked)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Card(
                child: ListTile(
                  leading: const Icon(Icons.workspace_premium_outlined),
                  title: const Text('Unlock every mock and flash card'),
                  subtitle: const Text('One purchase, all certifications'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.of(context).push(PaywallScreen.route()),
                ),
              ),
            ),
          const SectionTitle('Recent results'),
          if (progress.attempts.where((a) => a.examId == b.examId).isEmpty)
            const EmptyNote('Your mock and drill scores will show here.')
          else
            for (final a in progress.attempts.where((a) => a.examId == b.examId).take(6))
              ListTile(
                leading: Icon(a.kind == AttemptKind.mock ? Icons.assignment_outlined : Icons.bolt),
                title: Text(a.paperTitle.isEmpty ? 'Mock exam' : a.paperTitle),
                subtitle: Text(
                  '${formatDate(a.submittedAt ?? a.createdAt)}'
                  '${a.source == 'web' ? ' · on the web' : ''}',
                ),
                trailing: Text(
                  a.kind == AttemptKind.mock
                      ? '${a.score?.scaled ?? '—'}'
                      : '${a.score?.correct ?? 0}/${a.qids.length}',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ResultsScreen(attempt: a))),
              ),
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value, this.good = false});
  final String label;
  final String value;
  final bool good;

  @override
  Widget build(BuildContext context) => Expanded(
    child: Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              value,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
                color: good ? const Color(0xFF34D399) : null,
              ),
            ),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 12)),
          ],
        ),
      ),
    ),
  );
}

class _Action extends StatelessWidget {
  const _Action({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.locked = false,
  });
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final bool locked;

  @override
  Widget build(BuildContext context) => ListTile(
    leading: CircleAvatar(
      backgroundColor: Theme.of(context).colorScheme.primary.withValues(alpha: 0.15),
      child: Icon(icon, color: Theme.of(context).colorScheme.primary),
    ),
    title: Text(title),
    subtitle: Text(subtitle),
    trailing: locked ? const LockBadge() : const Icon(Icons.chevron_right),
    onTap: onTap,
  );
}
