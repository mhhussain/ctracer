import 'dart:async';

import 'package:flutter/foundation.dart';

import '../config/access.dart';
import '../services/auth_service.dart';
import '../services/local_store.dart';
import '../services/purchase_service.dart';

/// Sign-in and the one-time unlock.
class AccountState extends ChangeNotifier {
  AccountState({required this.auth, required this.purchases, required LocalStore store}) : _store = store;
  final AuthService auth;
  final PurchaseService purchases;
  final LocalStore _store;

  static const _devUnlockKey = 'dev_unlock';
  static const _ownedKey = 'unlock_owned';

  AppUser? user;
  bool _owned = false;
  bool busy = false;
  String? price;
  final _subs = <StreamSubscription>[];

  /// Debug builds only: lets a developer try the paid features without a store.
  bool get devUnlock => kDebugMode && _store.getBool(_devUnlockKey);

  bool get unlocked => _owned || devUnlock;
  Access get access => Access(unlocked);

  Future<void> init() async {
    // Last known answer from the store, so the unlock works offline.
    _owned = _store.getBool(_ownedKey);
    user = auth.currentUser;
    _subs.add(auth.changes.listen(_onUser));
    try {
      await purchases.init(userId: user?.uid);
      _subs.add(purchases.changes.listen(_setOwned));
      await refresh();
    } catch (e) {
      debugPrint('purchases unavailable: $e');
    }
    notifyListeners();
  }

  Future<void> _onUser(AppUser? u) async {
    if (u?.uid == user?.uid) return;
    user = u;
    notifyListeners();
    try {
      await purchases.identify(u?.uid);
      await refresh();
    } catch (e) {
      debugPrint('purchase identify failed: $e');
    }
  }

  Future<void> refresh() async {
    if (!purchases.available) return;
    try {
      _setOwned(await purchases.isUnlocked());
      price = await purchases.priceLabel();
      notifyListeners();
    } catch (e) {
      debugPrint('checking the unlock failed: $e');
    }
  }

  void _setOwned(bool owned) {
    if (owned == _owned) return;
    _owned = owned;
    _store.setBool(_ownedKey, owned);
    notifyListeners();
  }

  Future<PurchaseOutcome> buy() => _busy(() async {
    final outcome = await purchases.buyUnlock();
    if (outcome == PurchaseOutcome.unlocked) _setOwned(true);
    return outcome;
  });

  Future<bool> restore() => _busy(() async {
    final owned = await purchases.restore();
    _setOwned(owned);
    return owned;
  });

  Future<void> setDevUnlock(bool on) async {
    if (!kDebugMode) return;
    await _store.setBool(_devUnlockKey, on);
    notifyListeners();
  }

  Future<T> _busy<T>(Future<T> Function() f) async {
    busy = true;
    notifyListeners();
    try {
      return await f();
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  @override
  void dispose() {
    for (final s in _subs) {
      s.cancel();
    }
    super.dispose();
  }
}
