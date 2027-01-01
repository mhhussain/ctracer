# mobile — Flutter companion app

Its public name is **Claude Certification Tracer**, with **Cert Tracer** under the home screen icon, where the full name is cut off.
The web app, the repo and the app ID keep the name ctracer.

A paid companion to the web app with four tabs: Learn (each domain's reading material),
Practice (drills, where you pick how many questions), Cards (flash cards) and Profile. It covers
every exam in `data/exams/registry.mjs` and is fully offline: questions ship inside the app, there
is no backend and no sign-in, and progress stays on the device.

Sold as a paid download on the App Store and Google Play: there is no in-app purchase,
and everything in the app is open once installed. The web app stays free and links to the stores.
A change to the question bank reaches users only with a new app release.

## Commands

```bash
flutter pub get
flutter analyze
flutter test
dart format lib test store                # CI fails on unformatted code (page width 120)
flutter run
```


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
├── models/     exam.dart, learn.dart, attempt.dart — parsed from assets/exams/*.json
├── data/       exam_repository.dart — loads and caches ExamBundles
├── engine/     scoring.dart (drill results by domain), drills.dart, flashcards.dart — pure logic, unit tested
├── services/   local_store (SharedPreferences)
├── state/      ChangeNotifiers: ExamState (current exam), ProgressState (drills, question history, cards)
├── screens/    learn, practice, drill, results, flashcards, profile
└── widgets/    shared UI
```

Screens read state through Provider and never call SharedPreferences directly.
Import `package:material_ui/material_ui.dart`, not `package:flutter/material.dart` (deprecated since Flutter 3.47).

## Store release

`store/` holds the release guide (`README.md`), the listing text, the store images and the scripts that make
them. `store/shots/main.dart` is a second entry point that opens the app on one screen for screenshots; it is
never part of a release. After a change to how the app looks, run the **Store screenshots** workflow on the
branch. The privacy, terms and support pages Profile links to live in `site/` at the repo root: if the app
starts collecting data or using the network, update them and the store privacy answers first.

## Storage

Everything is saved on the device with SharedPreferences: drill results, how each question went
(unseen questions come first in a drill, then ones answered wrong), and each flash card's Leitner box.
There is no account, so nothing syncs between devices or with the web app.
