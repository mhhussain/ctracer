# mobile — Flutter companion app

A paid companion to the web app: the same study material, practice drills, timed mock exams
and flash cards, for every exam in `data/exams/registry.mjs`, working offline.
Free download with a one-time in-app unlock (see "Paid features").

## Commands

```bash
flutter pub get
flutter analyze
flutter test
dart format lib test                      # CI fails on unformatted code (page width 120)
flutter run --dart-define-from-file=config/dev.json
```

`config/dev.json` is gitignored; copy `config/example.json` and fill it in. Every value is
optional: without Firebase values the app is local-only, without a RevenueCat key nothing
can be bought (debug builds have a developer unlock on the Profile screen).

## Content: one source for web and mobile

The app never has its own copy of the questions or study material. `node data/exams/export.mjs`
(repo root) writes `assets/exams/manifest.json` and `assets/exams/<examId>.json` from:

- `data/exams/<examId>/blueprint.mjs` and the papers in `data/exams/<examId>/papers/`
- `web/src/data/exams/<examId>/content.js` (the Learn module)

CI (`export.mjs --check`, in both the web and mobile workflows) fails when the assets are stale,
so content changes reach both apps. Never edit `assets/exams/` by hand.

Scoring is a Dart port of `data/exams/engine.mjs` (`lib/engine/scoring.dart`).
`test/fixtures/scoring_golden.json` holds scores from the JS engine
(`node mobile/tool/scoring_golden.mjs`); the Dart tests must match it.

## Layout

```
lib/
├── config/     env.dart (dart-define settings), access.dart (free vs paid: the only place that decides)
├── models/     exam.dart, learn.dart, attempt.dart — parsed from assets/exams/*.json
├── data/       exam_repository.dart — loads and caches ExamBundles
├── engine/     scoring.dart, drills.dart, flashcards.dart — pure logic, unit tested
├── services/   local_store, auth (Firebase), sync (Firestore), purchases (RevenueCat); each has a no-op version
├── state/      ChangeNotifiers: ExamState (current exam), AccountState (user, unlock), ProgressState
├── screens/    one file per area: home, learn, practice, question_runner, results, flashcards, paywall, profile
└── widgets/    shared UI
```

Screens read state through Provider and never call SharedPreferences, Firestore or RevenueCat directly.
Import `package:material_ui/material_ui.dart`, not `package:flutter/material.dart` (deprecated since Flutter 3.47).

## Storage and sync

- Everything is saved on the device first (SharedPreferences), so the app works offline.
- Signed in (same Firebase email/password account as the web), finished mocks are copied to
  `users/{uid}/exam_attempts` in the web's record shape with `mode: 'practice'`, `timed`, `source: 'mobile'`.
  They are never written as `mode: 'timed'`: the web leaderboard only counts server-scored timed sittings.
- Drill history, flash-card boxes and checklist ticks go to `users/{uid}/mobile/{examId}`; the newest review of each item wins on merge.
- On sign-in the app reads the account's mock history, including mocks sat on the web.

## Paid features

`lib/config/access.dart` decides what is free: all Learn material, mock paper 1 of each exam (and drills
drawn from it), and the first 8 cards of each flash-card deck. The unlock (RevenueCat entitlement `pro`,
a non-consumable product in both stores) opens everything for every exam.
