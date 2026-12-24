import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine/flashcards.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';

/// The certification being studied, progress on this phone, and app details. No account needed.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final exams = context.watch<ExamState>();
    final progress = context.watch<ProgressState>();
    final bundle = exams.bundle!;
    final p = progress.exam(bundle.examId);
    final drills = progress.drillsFor(bundle.examId);
    final answered = drills.fold<int>(0, (n, a) => n + a.score.total);
    final right = drills.fold<int>(0, (n, a) => n + a.score.correct);
    final cards = buildCards(bundle.examId, bundle.content);
    final learned = cards.where((c) => (p.cards[c.id]?.box ?? 0) >= 3).length;

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          const SectionTitle('Certification'),
          RadioGroup<String>(
            groupValue: bundle.examId,
            onChanged: (id) {
              if (id != null) exams.select(id);
            },
            child: Column(
              children: [
                for (final e in exams.exams)
                  RadioListTile<String>(value: e.examId, title: Text(e.name), subtitle: Text(e.code)),
              ],
            ),
          ),
          SectionTitle('Your ${bundle.blueprint.code} progress'),
          ListTile(
            leading: const Icon(Icons.bolt),
            title: const Text('Drills finished'),
            trailing: Text('${drills.length}'),
          ),
          ListTile(
            leading: const Icon(Icons.percent),
            title: const Text('Answered right in drills'),
            trailing: Text(answered == 0 ? '—' : '${(right * 100 / answered).round()}%'),
          ),
          ListTile(
            leading: const Icon(Icons.quiz_outlined),
            title: const Text('Questions seen'),
            trailing: Text('${p.questions.length} of ${bundle.allQuestions.length}'),
          ),
          ListTile(
            leading: const Icon(Icons.style_outlined),
            title: const Text('Flash cards learned'),
            trailing: Text('$learned of ${cards.length}'),
          ),
          const SectionTitle('About'),
          const ListTile(
            leading: Icon(Icons.info_outline),
            title: Text('Practice questions are original'),
            subtitle: Text('Written for ctracer from the public exam guides. They are not real exam questions.'),
          ),
          const ListTile(
            leading: Icon(Icons.offline_bolt_outlined),
            title: Text('Everything is on your phone'),
            subtitle: Text('No account and no connection needed. New questions arrive with app updates.'),
          ),
          ListTile(
            leading: const Icon(Icons.delete_sweep_outlined),
            title: const Text('Clear my progress'),
            subtitle: const Text('Removes drill history and flash card progress for every certification.'),
            onTap: () async {
              final ok = await showDialog<bool>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: const Text('Clear your progress?'),
                  content: const Text(
                    'Drill history and flash card progress for every certification are removed. This cannot be undone.',
                  ),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                    FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Clear')),
                  ],
                ),
              );
              if (ok == true && context.mounted) {
                await progress.resetAll(exams.exams.map((e) => e.examId));
              }
            },
          ),
        ],
      ),
    );
  }
}
