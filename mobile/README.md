# ctracer mobile

Claude Certification Tracer, the Flutter companion app for ctracer, sold as a paid download: study material, practice drills
and flash cards for the Claude certification exams. Everything ships inside the app, so there
is no backend, no sign-in and no connection needed. See `CLAUDE.md` for how it is built.

To release it to the App Store and Google Play, follow `store/README.md`.

## Run it

1. Install Flutter (CI uses 3.50.4 stable).
2. `flutter pub get && flutter run`

New or changed questions reach users with an app release: edit the content in `data/exams/`
or `web/src/data/exams/`, run `node data/exams/export.mjs` from the repo root, and ship a build.
