import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';

/// The signed-in user, if any. The same Firebase account works on the web app.
class AppUser {
  const AppUser({required this.uid, this.email});
  final String uid;
  final String? email;
}

abstract class AuthService {
  /// False when the build has no Firebase config: the app is then local-only.
  bool get available;
  AppUser? get currentUser;
  Stream<AppUser?> get changes;
  Future<void> signIn(String email, String password);
  Future<void> signUp(String email, String password);
  Future<void> sendPasswordReset(String email);
  Future<void> signOut();
}

class NoAuthService implements AuthService {
  @override
  bool get available => false;
  @override
  AppUser? get currentUser => null;
  @override
  Stream<AppUser?> get changes => const Stream.empty();
  Never _unavailable() => throw StateError('Sign-in is not set up in this build');
  @override
  Future<void> signIn(String email, String password) async => _unavailable();
  @override
  Future<void> signUp(String email, String password) async => _unavailable();
  @override
  Future<void> sendPasswordReset(String email) async => _unavailable();
  @override
  Future<void> signOut() async {}
}

class FirebaseAuthService implements AuthService {
  FirebaseAuthService([FirebaseAuth? auth]) : _auth = auth ?? FirebaseAuth.instance;
  final FirebaseAuth _auth;

  AppUser? _map(User? u) => u == null ? null : AppUser(uid: u.uid, email: u.email);

  @override
  bool get available => true;
  @override
  AppUser? get currentUser => _map(_auth.currentUser);
  @override
  Stream<AppUser?> get changes => _auth.authStateChanges().map(_map);
  @override
  Future<void> signIn(String email, String password) =>
      _auth.signInWithEmailAndPassword(email: email.trim(), password: password);
  @override
  Future<void> signUp(String email, String password) =>
      _auth.createUserWithEmailAndPassword(email: email.trim(), password: password);
  @override
  Future<void> sendPasswordReset(String email) => _auth.sendPasswordResetEmail(email: email.trim());
  @override
  Future<void> signOut() => _auth.signOut();
}

/// Turns Firebase's error codes into a sentence for the sign-in form.
String authErrorMessage(Object e) {
  if (e is FirebaseAuthException) {
    return switch (e.code) {
      'invalid-email' => 'That email address does not look right.',
      'user-disabled' => 'This account has been disabled.',
      'user-not-found' || 'wrong-password' || 'invalid-credential' => 'The email or password is not right.',
      'email-already-in-use' => 'There is already an account with this email. Sign in instead.',
      'weak-password' => 'Use a password of at least 6 characters.',
      'network-request-failed' => 'No connection. Try again when you are online.',
      'too-many-requests' => 'Too many tries. Wait a minute and try again.',
      _ => e.message ?? 'Sign-in failed.',
    };
  }
  return 'Sign-in failed.';
}
