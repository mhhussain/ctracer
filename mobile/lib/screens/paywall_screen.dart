import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../config/access.dart';
import '../services/purchase_service.dart';
import '../state/account_state.dart';

class PaywallScreen extends StatelessWidget {
  const PaywallScreen({super.key});

  static Route<void> route() => MaterialPageRoute(fullscreenDialog: true, builder: (_) => const PaywallScreen());

  @override
  Widget build(BuildContext context) {
    final account = context.watch<AccountState>();
    final messenger = ScaffoldMessenger.of(context);
    void say(String t) => messenger.showSnackBar(SnackBar(content: Text(t)));

    Future<void> buy() async {
      final outcome = await account.buy();
      switch (outcome) {
        case PurchaseOutcome.unlocked:
          say('Unlocked. Thank you!');
          if (context.mounted) Navigator.of(context).pop();
        case PurchaseOutcome.pending:
          say('Your purchase is waiting for approval. It unlocks as soon as the store confirms it.');
        case PurchaseOutcome.cancelled:
          break;
        case PurchaseOutcome.unavailable:
          say('The store is not available right now. Try again later.');
        case PurchaseOutcome.failed:
          say('The purchase did not go through. You have not been charged.');
      }
    }

    Future<void> restore() async {
      try {
        final owned = await account.restore();
        say(owned ? 'Your purchase is restored.' : 'No earlier purchase was found for this store account.');
        if (owned && context.mounted) Navigator.of(context).pop();
      } catch (_) {
        say('Restoring did not work. Check your connection and try again.');
      }
    }

    return Scaffold(
      appBar: AppBar(leading: const CloseButton()),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 32),
        children: [
          Icon(Icons.workspace_premium, size: 56, color: Theme.of(context).colorScheme.primary),
          const SizedBox(height: 12),
          Text('Unlock everything', textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          const Text('One purchase covers every certification in the app.', textAlign: TextAlign.center),
          const SizedBox(height: 24),
          for (final f in Access.unlockFeatures)
            ListTile(
              leading: const Icon(Icons.check, color: Color(0xFF34D399)),
              title: Text(f),
              dense: true,
            ),
          const ListTile(
            leading: Icon(Icons.menu_book_outlined),
            title: Text('The study material stays free for everyone'),
            dense: true,
          ),
          const SizedBox(height: 24),
          if (account.unlocked)
            const Text('You already have the unlock.', textAlign: TextAlign.center)
          else if (!account.purchases.available)
            const Text('Purchases are not set up in this build of the app.', textAlign: TextAlign.center)
          else ...[
            FilledButton(
              onPressed: account.busy ? null : buy,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Text(account.price == null ? 'Unlock' : 'Unlock for ${account.price}'),
              ),
            ),
            const SizedBox(height: 8),
            TextButton(onPressed: account.busy ? null : restore, child: const Text('Restore purchase')),
            const SizedBox(height: 8),
            Text(
              'A one-time purchase, not a subscription. Payment goes through your '
              '${defaultTargetPlatform == TargetPlatform.iOS ? 'Apple' : 'Google Play'} account.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (kDebugMode) ...[
            const Divider(height: 40),
            SwitchListTile(
              title: const Text('Developer unlock (debug builds only)'),
              value: account.devUnlock,
              onChanged: account.setDevUnlock,
            ),
          ],
        ],
      ),
    );
  }
}
