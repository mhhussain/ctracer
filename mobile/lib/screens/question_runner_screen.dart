import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/exam_repository.dart';
import '../models/attempt.dart';
import '../models/exam.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';
import '../widgets/question_view.dart';
import 'results_screen.dart';

/// Runs a mock exam (the active one in ProgressState, answers revealed only at the end)
/// or a practice drill (feedback after each question).
class QuestionRunnerScreen extends StatefulWidget {
  const QuestionRunnerScreen.mock({super.key}) : drill = null;
  const QuestionRunnerScreen.drill({super.key, required List<Question> questions}) : drill = questions;
  final List<Question>? drill;

  bool get isMock => drill == null;

  @override
  State<QuestionRunnerScreen> createState() => _QuestionRunnerScreenState();
}

class _QuestionRunnerScreenState extends State<QuestionRunnerScreen> {
  int _index = 0;
  Timer? _ticker;
  bool _finishing = false;

  // drill state (a mock keeps its state in ProgressState)
  final Map<int, List<int>> _drillAnswers = {};
  final Set<int> _checked = {};

  ExamBundle get _bundle => context.read<ExamState>().bundle!;

  @override
  void initState() {
    super.initState();
    if (widget.isMock) {
      _ticker = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
    }
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
  }

  void _tick() {
    final a = context.read<ProgressState>().activeMock;
    if (a == null || !a.timed) return;
    if (a.remainingMs(DateTime.now().millisecondsSinceEpoch) <= 0) {
      _submitMock(timeUp: true);
    } else {
      setState(() {});
    }
  }

  List<Question> _questions(Attempt? mock) {
    if (!widget.isMock) return widget.drill!;
    final b = _bundle;
    return mock!.qids.map(b.question).whereType<Question>().toList();
  }

  Future<void> _submitMock({bool timeUp = false}) async {
    if (_finishing) return;
    final progress = context.read<ProgressState>();
    final a = progress.activeMock;
    if (a == null) return;
    if (!timeUp) {
      final unanswered = a.qids.length - a.answers.length;
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Submit the mock?'),
          content: Text(
            unanswered > 0
                ? '$unanswered questions have no answer and will be marked wrong.'
                : 'You have answered every question.',
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Keep going')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Submit')),
          ],
        ),
      );
      if (ok != true || !mounted) return;
    }
    _finishing = true;
    _ticker?.cancel();
    final done = progress.submitMock(_bundle);
    if (done == null || !mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => ResultsScreen(attempt: done, timeUp: timeUp),
      ),
    );
  }

  Future<void> _leaveMock() async {
    final progress = context.read<ProgressState>();
    final choice = await showModalBottomSheet<String>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.pause_circle_outline),
              title: const Text('Pause and come back later'),
              subtitle: const Text('Your answers are saved. A timed mock keeps its clock running.'),
              onTap: () => Navigator.pop(ctx, 'pause'),
            ),
            ListTile(
              leading: const Icon(Icons.delete_outline),
              title: const Text('Abandon this mock'),
              subtitle: const Text('Your answers are discarded and nothing is scored.'),
              onTap: () => Navigator.pop(ctx, 'abandon'),
            ),
          ],
        ),
      ),
    );
    if (!mounted || choice == null) return;
    if (choice == 'abandon') progress.abandonMock();
    Navigator.of(context).pop();
  }

  void _finishDrill() {
    final qs = widget.drill!;
    final attempt = context.read<ProgressState>().saveDrill(_bundle, qs, Map.of(_drillAnswers));
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => ResultsScreen(attempt: attempt)));
  }

  void _openGrid(List<Question> qs, Map<int, List<int>> answers, Set<int> flags) {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (var i = 0; i < qs.length; i++)
                _GridCell(
                  n: i + 1,
                  current: i == _index,
                  answered: answers.containsKey(i),
                  flagged: flags.contains(i),
                  onTap: () {
                    Navigator.pop(ctx);
                    setState(() => _index = i);
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final progress = context.watch<ProgressState>();
    final mock = widget.isMock ? progress.activeMock : null;
    if (widget.isMock && mock == null) {
      return Scaffold(appBar: AppBar(), body: const EmptyNote('This mock has ended.'));
    }
    final b = _bundle;
    final qs = _questions(mock);
    final q = qs[_index];
    final answers = mock?.answers ?? _drillAnswers;
    final flags = mock?.flags ?? const <int>{};
    final selection = answers[_index] ?? const <int>[];
    final checked = !widget.isMock && _checked.contains(_index);
    final last = _index == qs.length - 1;
    final remaining = mock != null && mock.timed ? mock.remainingMs(DateTime.now().millisecondsSinceEpoch) : null;

    return PopScope(
      canPop: !widget.isMock,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && widget.isMock) _leaveMock();
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text('${_index + 1} of ${qs.length}'),
          actions: [
            if (remaining != null)
              Center(
                child: Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: Text(
                    formatClock(remaining),
                    style: TextStyle(
                      fontFeatures: const [FontFeature.tabularFigures()],
                      fontWeight: FontWeight.w600,
                      color: remaining < 5 * 60 * 1000 ? const Color(0xFFF87171) : null,
                    ),
                  ),
                ),
              ),
            if (widget.isMock)
              IconButton(
                tooltip: flags.contains(_index) ? 'Remove flag' : 'Flag for review',
                icon: Icon(flags.contains(_index) ? Icons.flag : Icons.outlined_flag),
                onPressed: () => progress.toggleFlag(_index),
              ),
            IconButton(
              tooltip: 'All questions',
              icon: const Icon(Icons.grid_view),
              onPressed: () => _openGrid(qs, answers, flags),
            ),
            if (widget.isMock) TextButton(onPressed: _submitMock, child: const Text('Submit')),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(3),
            child: LinearProgressIndicator(value: answers.length / qs.length, minHeight: 3),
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
                  : (sel) {
                      if (mock != null) {
                        progress.answerMock(_index, sel);
                      } else {
                        setState(() => sel.isEmpty ? _drillAnswers.remove(_index) : _drillAnswers[_index] = sel);
                      }
                    },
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
                if (!widget.isMock && !checked)
                  FilledButton(
                    onPressed: selection.length == q.select
                        ? () {
                            progress.recordDrillAnswer(b.examId, q, selection);
                            setState(() => _checked.add(_index));
                          }
                        : null,
                    child: const Text('Check'),
                  )
                else if (last)
                  FilledButton(
                    onPressed: widget.isMock ? _submitMock : _finishDrill,
                    child: Text(widget.isMock ? 'Submit' : 'Finish'),
                  )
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

class _GridCell extends StatelessWidget {
  const _GridCell({
    required this.n,
    required this.current,
    required this.answered,
    required this.flagged,
    required this.onTap,
  });
  final int n;
  final bool current;
  final bool answered;
  final bool flagged;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        width: 44,
        height: 40,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: answered ? scheme.primary.withValues(alpha: 0.2) : null,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: current ? scheme.primary : scheme.outlineVariant, width: current ? 2 : 1),
        ),
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Text('$n'),
            if (flagged)
              const Positioned(right: -12, top: -10, child: Icon(Icons.flag, size: 12, color: Color(0xFFF5A524))),
          ],
        ),
      ),
    );
  }
}
