import 'package:material_ui/material_ui.dart';

import '../data/exam_repository.dart';
import '../models/exam.dart';
import 'common.dart';

const _letters = 'ABCDEFGH';
const _green = Color(0xFF34D399);
const _red = Color(0xFFF87171);

/// One question: its scenario (if any), situation, prompt and options.
/// With [revealed] true it marks the key and shows why each option is right or wrong.
class QuestionView extends StatelessWidget {
  const QuestionView({
    super.key,
    required this.bundle,
    required this.question,
    required this.scenario,
    required this.selection,
    required this.revealed,
    this.onChanged,
  });
  final ExamBundle bundle;
  final Question question;
  final Scenario? scenario;
  final List<int> selection;
  final bool revealed;

  /// Null makes the options read-only.
  final ValueChanged<List<int>>? onChanged;

  void _tap(int i) {
    final cb = onChanged;
    if (cb == null) return;
    if (!question.isMulti) {
      cb([i]);
      return;
    }
    final next = [...selection];
    if (next.contains(i)) {
      next.remove(i);
    } else if (next.length < question.select) {
      next.add(i);
    }
    cb(next..sort());
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final key = question.correctIndexes;
    final task = bundle.blueprint.taskStatements[question.task];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (scenario != null) ScenarioCard(scenario: scenario!),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            DomainChip(bundle: bundle, domainId: question.domain, long: true),
            if (revealed && task != null) Text('Task ${question.task}: $task', style: theme.textTheme.bodySmall),
          ],
        ),
        const SizedBox(height: 12),
        if ((question.situation ?? '').isNotEmpty) ...[
          Text(question.situation!, style: theme.textTheme.bodyLarge),
          const SizedBox(height: 12),
        ],
        Text(question.prompt, style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
        if (question.isMulti)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(
              'Choose ${question.select}.',
              key: const ValueKey('choose-hint'),
              style: TextStyle(color: theme.colorScheme.primary),
            ),
          ),
        const SizedBox(height: 12),
        for (var i = 0; i < question.options.length; i++)
          _OptionTile(
            key: ValueKey('option-$i'),
            letter: _letters[i],
            option: question.options[i],
            selected: selection.contains(i),
            multi: question.isMulti,
            state: !revealed
                ? _OptState.plain
                : key.contains(i)
                ? _OptState.correct
                : selection.contains(i)
                ? _OptState.wrong
                : _OptState.dim,
            onTap: onChanged == null ? null : () => _tap(i),
          ),
        if (revealed && question.explanation.isNotEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Explanation', style: theme.textTheme.titleSmall),
                  const SizedBox(height: 6),
                  Text(question.explanation),
                  if ((question.docsNote ?? '').isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      'Current docs',
                      style: theme.textTheme.titleSmall?.copyWith(color: theme.colorScheme.tertiary),
                    ),
                    const SizedBox(height: 4),
                    Text(question.docsNote!),
                  ],
                ],
              ),
            ),
          ),
      ],
    );
  }
}

enum _OptState { plain, correct, wrong, dim }

class _OptionTile extends StatelessWidget {
  const _OptionTile({
    super.key,
    required this.letter,
    required this.option,
    required this.selected,
    required this.multi,
    required this.state,
    required this.onTap,
  });
  final String letter;
  final Option option;
  final bool selected;
  final bool multi;
  final _OptState state;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final accent = switch (state) {
      _OptState.correct => _green,
      _OptState.wrong => _red,
      _ => selected ? scheme.primary : scheme.outlineVariant,
    };
    final fill = state == _OptState.plain && selected
        ? scheme.primary.withValues(alpha: 0.12)
        : state == _OptState.correct
        ? _green.withValues(alpha: 0.10)
        : state == _OptState.wrong
        ? _red.withValues(alpha: 0.10)
        : Colors.transparent;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Semantics(
        selected: selected,
        button: onTap != null,
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: fill,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: accent.withValues(alpha: selected || state != _OptState.plain ? 0.9 : 0.5)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 28,
                  height: 28,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    shape: multi ? BoxShape.rectangle : BoxShape.circle,
                    borderRadius: multi ? BorderRadius.circular(6) : null,
                    color: selected ? accent : Colors.transparent,
                    border: Border.all(color: accent),
                  ),
                  child: Text(
                    letter,
                    style: TextStyle(fontWeight: FontWeight.w700, color: selected ? scheme.surface : accent),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        option.text,
                        style: TextStyle(color: state == _OptState.dim ? scheme.onSurfaceVariant : null),
                      ),
                      if (state != _OptState.plain && option.why.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(option.why, style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant)),
                      ],
                    ],
                  ),
                ),
                if (state == _OptState.correct) const Icon(Icons.check_circle, color: _green, size: 20),
                if (state == _OptState.wrong) const Icon(Icons.cancel, color: _red, size: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// The scenario a group of questions shares, collapsed to its title by default.
class ScenarioCard extends StatelessWidget {
  const ScenarioCard({super.key, required this.scenario});
  final Scenario scenario;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 14),
    child: Card(
      clipBehavior: Clip.antiAlias,
      child: ExpansionTile(
        key: PageStorageKey('scenario-${scenario.id}'),
        leading: const Icon(Icons.description_outlined),
        title: const Text('Scenario', style: TextStyle(fontSize: 12)),
        subtitle: Text(scenario.title, style: const TextStyle(fontWeight: FontWeight.w600)),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(scenario.setup),
          if (scenario.systems.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text('Systems', style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 6),
            Bullets(scenario.systems),
          ],
          if (scenario.constraints.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text('Constraints', style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 6),
            Bullets(scenario.constraints),
          ],
        ],
      ),
    ),
  );
}
