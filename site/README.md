# Public pages

The privacy policy, terms of use and support page the app stores link to. GitHub Pages serves them
at `https://mhhussain.github.io/ctracer/`, and the app opens them from Profile.

1. Fill in `governingLaw` in `details.json`, like "the State of Example, United States", and check the
   other values. They are public once published.
2. Preview: `node site/build.mjs`, then open `site/dist/index.html`.
3. In the repository's Settings > Pages, set Source to **GitHub Actions** (once).
4. Merge to `main`. `.github/workflows/pages.yml` publishes the pages. While a detail is missing
   it skips publishing and says which one.

Only `site/dist` is published, never `docs/`, which holds internal plans. If the address changes,
change `_site` in `mobile/lib/screens/profile_screen.dart` too.
