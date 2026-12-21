import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/exam_repository.dart';
import '../engine/flashcards.dart';
import '../state/account_state.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';
import '../widgets/exam_switcher.dart';
import 'paywall_screen.dart';

class FlashcardsScreen extends StatefulWidget {
  const FlashcardsScreen({super.key});

  @override
  State<FlashcardsScreen> createState() => _FlashcardsScreenState();
}

class _FlashcardsScreenState extends State<FlashcardsScreen> {
  final Set<DeckKind> _kinds = {...DeckKind.values};
  final Set<String> _domains = {};

  @override
  Widget build(BuildContext context) {
    final bundle = context.watch<ExamState>().bundle!;
    final access = context.watch<AccountState>().access;
    final progress = context.watch<ProgressState>();
    final states = progress.exam(bundle.examId).cards;
    final all = buildCards(bundle.examId, bundle.content);
    final allowed = allowedCards(all, unlocked: access.unlocked);
    final chosen = allowed
        .where((c) => _kinds.contains(c.kind) && (_domains.isEmpty || _domains.contains(c.domain)))
        .toList();
    final now = DateTime.now();
    final due = dueCount(chosen, states, now);
    final fresh = chosen.where((c) => states[c.id]?.isNew ?? true).length;
    final learned = chosen.where((c) => (states[c.id]?.box ?? 0) >= 3).length;
    final queue = studyQueue(chosen, states, now);

    return Scaffold(
      appBar: AppBar(title: const ExamSwitcher(suffix: 'Cards')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: Row(
              children: [
                _Count(label: 'Due', value: due),
                _Count(label: 'New', value: fresh),
                _Count(label: 'Learned', value: learned),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: FilledButton.icon(
              icon: const Icon(Icons.play_arrow),
              label: Text(queue.isEmpty ? 'Nothing due right now' : 'Study ${queue.length} cards'),
              onPressed: queue.isEmpty
                  ? null
                  : () => Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => StudyScreen(bundle: bundle, cards: queue),
                      ),
                    ),
            ),
          ),
          const SectionTitle('Decks'),
          for (final k in DeckKind.values)
            CheckboxListTile(
              value: _kinds.contains(k),
              onChanged: (v) => setState(() => v == true ? _kinds.add(k) : _kinds.remove(k)),
              title: Text(k.label),
              subtitle: Text('${allowed.where((c) => c.kind == k).length} cards'),
              controlAffinity: ListTileControlAffinity.leading,
            ),
          const SectionTitle('Domains'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(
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
          ),
          if (!access.unlocked && all.length > allowed.length)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
              child: Card(
                child: ListTile(
                  leading: const Icon(Icons.lock_outline),
                  title: Text('${all.length - allowed.length} more cards with the unlock'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.of(context).push(PaywallScreen.route()),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _Count extends StatelessWidget {
  const _Count({required this.label, required this.value});
  final String label;
  final int value;

  @override
  Widget build(BuildContext context) => Expanded(
    child: Column(
      children: [
        Text('$value', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700)),
        Text(label, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ],
    ),
  );
}

/// One card at a time: tap to flip, then say whether you knew it.
class StudyScreen extends StatefulWidget {
  const StudyScreen({super.key, required this.bundle, required this.cards});
  final ExamBundle bundle;
  final List<Flashcard> cards;

  @override
  State<StudyScreen> createState() => _StudyScreenState();
}

class _StudyScreenState extends State<StudyScreen> {
  late final List<Flashcard> _queue = [...widget.cards];
  bool _flipped = false;
  int _known = 0;
  int _reviewed = 0;

  void _answer(bool knewIt) {
    final card = _queue.removeAt(0);
    context.read<ProgressState>().reviewCard(widget.bundle.examId, card, knewIt: knewIt);
    setState(() {
      _reviewed++;
      if (knewIt) {
        _known++;
      } else {
        _queue.add(card); // see it again before the session ends
      }
      _flipped = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_queue.isEmpty) {
      return Scaffold(
        appBar: AppBar(),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.celebration_outlined, size: 48),
                const SizedBox(height: 12),
                Text('Session done', style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 8),
                Text(
                  '$_known known on the first try out of ${widget.cards.length} cards.',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                FilledButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Done')),
              ],
            ),
          ),
        ),
      );
    }
    final card = _queue.first;
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: Text('Card ${_reviewed + 1} · ${_queue.length} left')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                if (card.domain.isNotEmpty) DomainChip(bundle: widget.bundle, domainId: card.domain, long: true),
                const SizedBox(width: 8),
                Text(card.kind.label, style: TextStyle(color: scheme.onSurfaceVariant)),
              ],
            ),
            const SizedBox(height: 12),
            Expanded(
              child: GestureDetector(
                onTap: () => setState(() => _flipped = !_flipped),
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 200),
                  child: Card(
                    key: ValueKey('${card.id}-$_flipped'),
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Center(
                        child: SingleChildScrollView(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                _flipped ? 'Answer' : card.kind.frontHint,
                                style: TextStyle(color: scheme.primary, fontSize: 12, letterSpacing: 1),
                              ),
                              const SizedBox(height: 16),
                              Text(
                                _flipped ? card.back : card.front,
                                textAlign: TextAlign.center,
                                style: _flipped
                                    ? Theme.of(context).textTheme.titleMedium
                                    : Theme.of(context).textTheme.headlineSmall,
                              ),
                              if (!_flipped) ...[
                                const SizedBox(height: 24),
                                Text('Tap to show the answer', style: TextStyle(color: scheme.onSurfaceVariant)),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            if (_flipped)
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.replay),
                      label: const Text('Again'),
                      onPressed: () => _answer(false),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton.icon(
                      icon: const Icon(Icons.check),
                      label: const Text('Knew it'),
                      onPressed: () => _answer(true),
                    ),
                  ),
                ],
              )
            else
              FilledButton(onPressed: () => setState(() => _flipped = true), child: const Text('Show answer')),
          ],
        ),
      ),
    );
  }
}
