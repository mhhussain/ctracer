import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/exam_repository.dart';
import '../engine/scoring.dart';
import '../models/attempt.dart';
import '../models/exam.dart';
import '../state/exam_state.dart';
import '../widgets/common.dart';
import '../widgets/question_view.dart';

/// Score, per-domain breakdown and a question-by-question review of a mock or drill.
class ResultsScreen extends StatelessWidget {
  const ResultsScreen({super.key, required this.attempt, this.timeUp = false});
  final Attempt attempt;
  final bool timeUp;

  @override
  Widget build(BuildContext context) => FutureBuilder<ExamBundle>(
    future: context.read<ExamState>().bundleFor(attempt.examId),
    builder: (context, snap) {
      if (!snap.hasData) return const Scaffold(body: Center(child: CircularProgressIndicator()));
      return _Results(bundle: snap.data!, attempt: attempt, timeUp: timeUp);
    },
  );
}

enum _Filter { all, wrong, flagged }

class _Results extends StatefulWidget {
  const _Results({required this.bundle, required this.attempt, required this.timeUp});
  final ExamBundle bundle;
  final Attempt attempt;
  final bool timeUp;

  @override
  State<_Results> createState() => _ResultsState();
}

class _ResultsState extends State<_Results> {
  _Filter _filter = _Filter.all;

  @override
  Widget build(BuildContext context) {
    final a = widget.attempt;
    final b = widget.bundle;
    final questions = a.qids.map(b.question).toList();
    final score = a.score ?? scoreQuestions(b.blueprint, questions.whereType<Question>().toList(), a.answers);
    final isMock = a.kind == AttemptKind.mock;
    final rows =
        [
          for (var i = 0; i < questions.length; i++)
            if (questions[i] != null)
              (i: i, q: questions[i]!, ok: isAnswerCorrect(a.answers[i], questions[i]!.correctIndexes)),
        ].where(
          (r) => switch (_filter) {
            _Filter.all => true,
            _Filter.wrong => !r.ok,
            _Filter.flagged => a.flags.contains(r.i),
          },
        );
    final missing = questions.where((q) => q == null).length;

    return Scaffold(
      appBar: AppBar(title: Text(a.paperTitle.isEmpty ? 'Results' : a.paperTitle)),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          if (widget.timeUp)
            const Padding(
              padding: EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Text('Time ran out, so the mock was submitted with the answers you had.'),
            ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                if (isMock)
                  ScoreRing(scaled: score.scaled, max: b.blueprint.scaleMax, pass: b.blueprint.pass)
                else
                  SizedBox(
                    width: 120,
                    child: Text(
                      '${score.correct}/${score.total}',
                      style: Theme.of(context).textTheme.displaySmall?.copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                const SizedBox(width: 20),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${score.correct} of ${score.total} correct (${score.pct}%)',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        isMock
                            ? '${b.blueprint.code} pass mark is ${b.blueprint.pass}. ${a.timed ? 'Timed' : 'Untimed'} sitting.'
                            : 'Practice drill',
                      ),
                      const SizedBox(height: 6),
                      Text(
                        formatDate(a.submittedAt ?? a.createdAt),
                        style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
                      ),
                    ],
                  ),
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
            trailing: SegmentedButton<_Filter>(
              showSelectedIcon: false,
              segments: [
                const ButtonSegment(value: _Filter.all, label: Text('All')),
                const ButtonSegment(value: _Filter.wrong, label: Text('Wrong')),
                if (a.flags.isNotEmpty) const ButtonSegment(value: _Filter.flagged, label: Text('Flagged')),
              ],
              selected: {_filter},
              onSelectionChanged: (s) => setState(() => _filter = s.first),
            ),
          ),
          if (missing > 0)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text('$missing questions from this sitting are no longer in the bank and are not shown.'),
            ),
          for (final r in rows)
            ListTile(
              leading: Icon(
                r.ok ? Icons.check_circle : Icons.cancel,
                color: r.ok ? const Color(0xFF34D399) : const Color(0xFFF87171),
              ),
              title: Text('Question ${r.i + 1}'),
              subtitle: Text(r.q.prompt, maxLines: 2, overflow: TextOverflow.ellipsis),
              trailing: a.flags.contains(r.i) ? const Icon(Icons.flag, size: 18, color: Color(0xFFF5A524)) : null,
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
                        if ((a.answers[r.i] ?? const []).isEmpty)
                          const Padding(padding: EdgeInsets.only(top: 8), child: Text('You left this one blank.')),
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
