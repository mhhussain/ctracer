import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine/drills.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';
import '../widgets/exam_switcher.dart';
import 'drill_screen.dart';
import 'results_screen.dart';

/// Start a practice drill: pick how many questions, then go.
class PracticeScreen extends StatefulWidget {
  const PracticeScreen({super.key});

  static const counts = [10, 20, 40];

  @override
  State<PracticeScreen> createState() => _PracticeScreenState();
}

class _PracticeScreenState extends State<PracticeScreen> {
  int _count = PracticeScreen.counts.first;

  void _start() {
    final bundle = context.read<ExamState>().bundle!;
    final progress = context.read<ProgressState>();
    final qs = pickDrill(
      bundle: bundle,
      domains: const {},
      count: _count,
      stats: progress.exam(bundle.examId).questions,
    );
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => DrillScreen(bundle: bundle, questions: qs),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bundle = context.watch<ExamState>().bundle!;
    final progress = context.watch<ProgressState>();
    final total = bundle.allQuestions.length;
    final seen = progress.exam(bundle.examId).questions.length;
    final recent = progress.drillsFor(bundle.examId).take(10).toList();

    return Scaffold(
      appBar: AppBar(title: const ExamSwitcher(suffix: 'Practice')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Practice drill', style: Theme.of(context).textTheme.titleLarge),
                    const SizedBox(height: 6),
                    Text(
                      'Questions from the full bank, with the answer and explanation after each one. '
                      'Questions you have not seen come first, then ones you got wrong.',
                      style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
                    ),
                    const SizedBox(height: 16),
                    Text('How many questions?', style: Theme.of(context).textTheme.titleSmall),
                    const SizedBox(height: 8),
                    SegmentedButton<int>(
                      showSelectedIcon: false,
                      segments: [for (final n in PracticeScreen.counts) ButtonSegment(value: n, label: Text('$n'))],
                      selected: {_count},
                      onSelectionChanged: (s) => setState(() => _count = s.first),
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        icon: const Icon(Icons.play_arrow),
                        label: const Text('Start drill'),
                        onPressed: _start,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      "You've seen $seen of $total questions for ${bundle.blueprint.code}.",
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SectionTitle('Recent drills'),
          if (recent.isEmpty)
            const EmptyNote('Your drill scores will show here.')
          else
            for (final a in recent)
              ListTile(
                leading: const Icon(Icons.bolt),
                title: Text('${a.score.correct} of ${a.score.total} right'),
                subtitle: Text(formatDate(a.submittedAt)),
                trailing: Text('${a.score.pct}%', style: Theme.of(context).textTheme.titleMedium),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => ResultsScreen(bundle: bundle, attempt: a),
                  ),
                ),
              ),
        ],
      ),
    );
  }
}
