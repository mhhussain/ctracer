import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/exam_repository.dart';
import '../models/exam.dart';
import '../state/progress_state.dart';
import '../widgets/question_view.dart';
import 'results_screen.dart';

/// A practice drill: pick the answer, check it, read why, move on.
class DrillScreen extends StatefulWidget {
  const DrillScreen({super.key, required this.bundle, required this.questions});
  final ExamBundle bundle;
  final List<Question> questions;

  @override
  State<DrillScreen> createState() => _DrillScreenState();
}

class _DrillScreenState extends State<DrillScreen> {
  int _index = 0;
  final Map<int, List<int>> _answers = {};
  final Set<int> _checked = {};

  Future<bool> _confirmLeave() async {
    if (_checked.isEmpty) return true;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Stop this drill?'),
        content: const Text('The questions you checked still count towards your history, but the drill is not scored.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Keep going')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Stop')),
        ],
      ),
    );
    return ok == true;
  }

  void _finish() {
    final attempt = context.read<ProgressState>().saveDrill(widget.bundle, widget.questions, Map.of(_answers));
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => ResultsScreen(bundle: widget.bundle, attempt: attempt),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.bundle;
    final qs = widget.questions;
    final q = qs[_index];
    final selection = _answers[_index] ?? const <int>[];
    final checked = _checked.contains(_index);
    final last = _index == qs.length - 1;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        if (await _confirmLeave() && context.mounted) Navigator.of(context).pop();
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text('${_index + 1} of ${qs.length}'),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(3),
            child: LinearProgressIndicator(value: _checked.length / qs.length, minHeight: 3),
          ),
        ),
        body: ListView(
          key: ValueKey(_index),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            QuestionView(
              bundle: b,
              question: q,
              scenario: b.scenarioFor(q),
              selection: selection,
              revealed: checked,
              onChanged: checked
                  ? null
                  : (sel) => setState(() => sel.isEmpty ? _answers.remove(_index) : _answers[_index] = sel),
            ),
          ],
        ),
        bottomNavigationBar: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Row(
              children: [
                OutlinedButton(
                  onPressed: _index == 0 ? null : () => setState(() => _index--),
                  child: const Text('Back'),
                ),
                const Spacer(),
                if (!checked)
                  FilledButton(
                    onPressed: selection.length == q.select
                        ? () {
                            context.read<ProgressState>().recordAnswer(b.examId, q, selection);
                            setState(() => _checked.add(_index));
                          }
                        : null,
                    child: const Text('Check'),
                  )
                else if (last)
                  FilledButton(onPressed: _finish, child: const Text('Finish'))
                else
                  FilledButton(onPressed: () => setState(() => _index++), child: const Text('Next')),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
