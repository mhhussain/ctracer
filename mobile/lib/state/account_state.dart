import 'dart:async';

import 'package:flutter/foundation.dart';

import '../services/auth_service.dart';

/// The signed-in user, if any. The app is a paid download, so there is no unlock to track:
/// everything is open once installed.
class AccountState extends ChangeNotifier {
  AccountState({required this.auth});
  final AuthService auth;

  AppUser? user;
  StreamSubscription<AppUser?>? _sub;

  void init() {
    user = auth.currentUser;
    _sub = auth.changes.listen((u) {
      if (u?.uid == user?.uid) return;
      user = u;
      notifyListeners();
    });
    notifyListeners();
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }
}
