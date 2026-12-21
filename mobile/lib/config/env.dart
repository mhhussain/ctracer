import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

/// Build-time configuration, passed with `--dart-define` or `--dart-define-from-file`.
/// Nothing secret or project-specific is committed (see the repo's CLAUDE.md):
/// CI reads the values from GitHub Actions secrets, and local builds use a
/// gitignored `config/dev.json` (see mobile/README.md).
///
/// Every value is optional. Without the Firebase values the app runs local-only
/// (no sign-in, no sync); without a RevenueCat key the unlock can't be bought.
class Env {
  static const firebaseApiKey = String.fromEnvironment('FIREBASE_API_KEY');
  static const firebaseProjectId = String.fromEnvironment('FIREBASE_PROJECT_ID');
  static const firebaseSenderId = String.fromEnvironment('FIREBASE_MESSAGING_SENDER_ID');
  static const firebaseStorageBucket = String.fromEnvironment('FIREBASE_STORAGE_BUCKET');
  static const firebaseAndroidAppId = String.fromEnvironment('FIREBASE_ANDROID_APP_ID');
  static const firebaseIosAppId = String.fromEnvironment('FIREBASE_IOS_APP_ID');
  static const iosBundleId = String.fromEnvironment('IOS_BUNDLE_ID');

  static const revenueCatAppleKey = String.fromEnvironment('REVENUECAT_APPLE_KEY');
  static const revenueCatGoogleKey = String.fromEnvironment('REVENUECAT_GOOGLE_KEY');

  /// Web app address, shown on the profile screen.
  static const webAppUrl = String.fromEnvironment('WEB_APP_URL', defaultValue: 'https://iammoo-ctracer.web.app');

  static bool get _isIos => !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;
  static bool get _isAndroid => !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  static String get _firebaseAppId => _isIos ? firebaseIosAppId : (_isAndroid ? firebaseAndroidAppId : '');

  static FirebaseOptions? get firebaseOptions {
    if (firebaseApiKey.isEmpty || firebaseProjectId.isEmpty || _firebaseAppId.isEmpty) return null;
    return FirebaseOptions(
      apiKey: firebaseApiKey,
      appId: _firebaseAppId,
      messagingSenderId: firebaseSenderId,
      projectId: firebaseProjectId,
      storageBucket: firebaseStorageBucket.isEmpty ? null : firebaseStorageBucket,
      iosBundleId: _isIos && iosBundleId.isNotEmpty ? iosBundleId : null,
    );
  }

  static String get revenueCatKey => _isIos ? revenueCatAppleKey : (_isAndroid ? revenueCatGoogleKey : '');
}
