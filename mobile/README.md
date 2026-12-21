# ctracer mobile

Flutter companion app for ctracer: study material, practice drills, timed mock exams and flash
cards for the Claude certification exams, offline. See `CLAUDE.md` for how it is built.

## Run it

1. Install Flutter (CI uses 3.50.4 stable).
2. `cp config/example.json config/dev.json` and fill in what you have (all optional).
3. `flutter pub get && flutter run --dart-define-from-file=config/dev.json`

## Settings

| Key | What it is | Where it comes from |
|---|---|---|
| `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_STORAGE_BUCKET` | Same Firebase project as the web app | `firebase apps:sdkconfig` |
| `FIREBASE_ANDROID_APP_ID`, `FIREBASE_IOS_APP_ID` | The Android and iOS apps registered in Firebase | Firebase console, or `flutterfire configure` |
| `IOS_BUNDLE_ID` | iOS bundle id | Xcode project |
| `REVENUECAT_APPLE_KEY`, `REVENUECAT_GOOGLE_KEY` | RevenueCat public SDK keys | RevenueCat dashboard |

CI reads them from GitHub Actions secrets (the web app's `VITE_FIREBASE_*` secrets are reused;
`FIREBASE_MOBILE_API_KEY` overrides the API key if the mobile apps use their own).
