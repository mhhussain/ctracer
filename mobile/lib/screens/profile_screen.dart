import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../engine/flashcards.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';

/// The public pages in site/, served by GitHub Pages. The stores need the privacy link in the app.
const _site = 'https://mhhussain.github.io/ctracer';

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
            subtitle: Text(
              'Written for Claude Certification Tracer from the public exam guides. They are not real exam questions.',
            ),
          ),
          const ListTile(
            leading: Icon(Icons.handshake_outlined),
            title: Text('Independent study app'),
            subtitle: Text(
              'Claude Certification Tracer is not affiliated with, endorsed by or sponsored by Anthropic. '
              'Claude and the certification names belong to Anthropic.',
            ),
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
          const _WebLink(icon: Icons.privacy_tip_outlined, title: 'Privacy policy', path: 'privacy'),
          const _WebLink(icon: Icons.gavel_outlined, title: 'Terms of use', path: 'terms'),
          const _WebLink(icon: Icons.help_outline, title: 'Support', path: 'support'),
        ],
      ),
    );
  }
}

/// Opens one of the public pages in the phone's browser.
class _WebLink extends StatelessWidget {
  const _WebLink({required this.icon, required this.title, required this.path});
  final IconData icon;
  final String title;
  final String path;

  Future<void> _open(BuildContext context) async {
    final url = '$_site/$path/';
    var opened = false;
    try {
      opened = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
    } catch (_) {
      // No browser: fall through and show the address instead.
    }
    if (!opened && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Open $url in a browser')));
    }
  }

  @override
  Widget build(BuildContext context) => ListTile(
    leading: Icon(icon),
    title: Text(title),
    trailing: const Icon(Icons.open_in_new, size: 18),
    onTap: () => _open(context),
  );
}
