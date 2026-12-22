import 'package:material_ui/material_ui.dart';

import '../data/exam_repository.dart';
import '../engine/scoring.dart';
import '../models/attempt.dart';
import '../widgets/common.dart';
import '../widgets/question_view.dart';

/// How a drill went: the count right, each domain, and every question to review.
class ResultsScreen extends StatefulWidget {
  const ResultsScreen({super.key, required this.bundle, required this.attempt});
  final ExamBundle bundle;
  final Attempt attempt;

  @override
  State<ResultsScreen> createState() => _ResultsScreenState();
}

class _ResultsScreenState extends State<ResultsScreen> {
  bool _wrongOnly = false;

  @override
  Widget build(BuildContext context) {
    final a = widget.attempt;
    final b = widget.bundle;
    final score = a.score;
    final rows = [
      for (var i = 0; i < a.qids.length; i++)
        if (b.question(a.qids[i]) case final q?) (i: i, q: q, ok: isAnswerCorrect(a.answers[i], q.correctIndexes)),
    ].where((r) => !_wrongOnly || !r.ok);

    return Scaffold(
      appBar: AppBar(title: const Text('Drill results')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${score.correct} of ${score.total} right',
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 4),
                Text(
                  '${score.pct}% · ${formatDate(a.submittedAt)}',
                  style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
                ),
              ],
            ),
          ),
          const SectionTitle('By domain'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: DomainBars(bundle: b, perDomain: score.perDomain),
          ),
          SectionTitle(
            'Review',
            trailing: FilterChip(
              label: const Text('Wrong only'),
              selected: _wrongOnly,
              onSelected: (v) => setState(() => _wrongOnly = v),
            ),
          ),
          for (final r in rows)
            ListTile(
              leading: Icon(
                r.ok ? Icons.check_circle : Icons.cancel,
                color: r.ok ? const Color(0xFF34D399) : const Color(0xFFF87171),
              ),
              title: Text('Question ${r.i + 1}'),
              subtitle: Text(r.q.prompt, maxLines: 2, overflow: TextOverflow.ellipsis),
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => Scaffold(
                    appBar: AppBar(title: Text('Question ${r.i + 1}')),
                    body: ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        QuestionView(
                          bundle: b,
                          question: r.q,
                          scenario: b.scenarioFor(r.q),
                          selection: a.answers[r.i] ?? const [],
                          revealed: true,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
