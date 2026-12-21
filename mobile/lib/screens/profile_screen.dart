import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../config/env.dart';
import '../services/auth_service.dart';
import '../state/account_state.dart';
import '../state/exam_state.dart';
import '../state/progress_state.dart';
import '../widgets/common.dart';
import 'paywall_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final account = context.watch<AccountState>();
    final progress = context.watch<ProgressState>();
    final user = account.user;
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          const SectionTitle('Account'),
          if (!account.auth.available)
            const ListTile(
              leading: Icon(Icons.cloud_off),
              title: Text('Sign-in is not set up in this build'),
              subtitle: Text('Your progress is saved on this phone.'),
            )
          else if (user == null)
            ListTile(
              leading: const Icon(Icons.login),
              title: const Text('Sign in'),
              subtitle: const Text(
                'Use your ctracer web account to see your web mock history here and keep your progress on every device.',
              ),
              onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SignInScreen())),
            )
          else ...[
            ListTile(
              leading: const Icon(Icons.account_circle),
              title: Text(user.email ?? 'Signed in'),
              subtitle: Text(
                progress.syncing ? 'Syncing…' : progress.syncError ?? 'Mock results show in the web app too.',
              ),
            ),
            ListTile(
              leading: const Icon(Icons.logout),
              title: const Text('Sign out'),
              onTap: () => account.auth.signOut(),
            ),
          ],
          const SectionTitle('Unlock'),
          if (account.unlocked)
            ListTile(
              leading: const Icon(Icons.workspace_premium, color: Color(0xFF34D399)),
              title: const Text('Everything is unlocked'),
              subtitle: account.devUnlock ? const Text('Developer unlock (debug build)') : null,
            )
          else
            ListTile(
              leading: const Icon(Icons.workspace_premium_outlined),
              title: const Text('Unlock every mock and flash card'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.of(context).push(PaywallScreen.route()),
            ),
          if (account.purchases.available)
            ListTile(
              leading: const Icon(Icons.restore),
              title: const Text('Restore purchase'),
              onTap: () async {
                final messenger = ScaffoldMessenger.of(context);
                try {
                  final owned = await account.restore();
                  messenger.showSnackBar(
                    SnackBar(content: Text(owned ? 'Your purchase is restored.' : 'No earlier purchase was found.')),
                  );
                } catch (_) {
                  messenger.showSnackBar(const SnackBar(content: Text('Restoring did not work. Try again later.')));
                }
              },
            ),
          const SectionTitle('About'),
          const ListTile(
            leading: Icon(Icons.info_outline),
            title: Text('Practice questions are original'),
            subtitle: Text('Written for ctracer from the public exam guides. They are not real exam questions.'),
          ),
          ListTile(
            leading: const Icon(Icons.language),
            title: const Text('ctracer on the web'),
            subtitle: const Text(Env.webAppUrl),
          ),
          ListTile(
            leading: const Icon(Icons.delete_sweep_outlined),
            title: const Text('Clear progress on this phone'),
            subtitle: const Text('Your account copy, if you are signed in, is kept.'),
            onTap: () async {
              final ok = await showDialog<bool>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: const Text('Clear progress on this phone?'),
                  content: const Text(
                    'Scores, drill history, flash card progress and checklist ticks on this phone are removed. This cannot be undone.',
                  ),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                    FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Clear')),
                  ],
                ),
              );
              if (ok == true && context.mounted) {
                await progress.resetLocal(context.read<ExamState>().exams.map((e) => e.examId));
              }
            },
          ),
          if (kDebugMode)
            SwitchListTile(
              secondary: const Icon(Icons.bug_report_outlined),
              title: const Text('Developer unlock'),
              subtitle: const Text('Debug builds only'),
              value: account.devUnlock,
              onChanged: account.setDevUnlock,
            ),
        ],
      ),
    );
  }
}

/// Email and password sign-in with the same Firebase account as the web app.
class SignInScreen extends StatefulWidget {
  const SignInScreen({super.key});

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _creating = false;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final auth = context.read<AccountState>().auth;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      if (_creating) {
        await auth.signUp(_email.text, _password.text);
      } else {
        await auth.signIn(_email.text, _password.text);
      }
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      setState(() => _error = authErrorMessage(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _reset() async {
    final auth = context.read<AccountState>().auth;
    if (_email.text.trim().isEmpty) {
      setState(() => _error = 'Type your email first, then tap Forgot password.');
      return;
    }
    try {
      await auth.sendPasswordReset(_email.text);
      setState(() => _error = 'If there is an account for that email, a reset link is on its way.');
    } catch (e) {
      setState(() => _error = authErrorMessage(e));
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(_creating ? 'Create account' : 'Sign in')),
    body: ListView(
      padding: const EdgeInsets.all(24),
      children: [
        TextField(
          controller: _email,
          keyboardType: TextInputType.emailAddress,
          autofillHints: const [AutofillHints.email],
          decoration: const InputDecoration(labelText: 'Email', border: OutlineInputBorder()),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _password,
          obscureText: true,
          autofillHints: [_creating ? AutofillHints.newPassword : AutofillHints.password],
          decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder()),
          onSubmitted: (_) => _submit(),
        ),
        if (_error != null) ...[
          const SizedBox(height: 12),
          Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
        ],
        const SizedBox(height: 20),
        FilledButton(
          onPressed: _busy ? null : _submit,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text(_creating ? 'Create account' : 'Sign in'),
          ),
        ),
        TextButton(
          onPressed: _busy ? null : () => setState(() => _creating = !_creating),
          child: Text(_creating ? 'I already have an account' : 'Create an account'),
        ),
        if (!_creating) TextButton(onPressed: _busy ? null : _reset, child: const Text('Forgot password')),
        const SizedBox(height: 12),
        const EmptyNote(
          'Google sign-in from the web app is not in this version yet. '
          'If you use Google on the web, add a password to that account from the web app first.',
        ),
      ],
    ),
  );
}
