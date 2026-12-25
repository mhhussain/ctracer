# Public pages

The privacy policy, terms of use and support page the app stores link to. GitHub Pages serves them
at `https://mhhussain.github.io/ctracer/`, and the app opens them from Profile.

1. Check `details.json`: the name, email, governing law and date the pages print. All of it is public.
2. Preview: `node site/build.mjs`, then open `site/dist/index.html`.
3. In the repository's Settings > Pages, set Source to **GitHub Actions** (once).
4. Merge to `main`. `.github/workflows/pages.yml` publishes the pages. While a detail is missing
   it skips publishing and says which one.

Only `site/dist` is published, never `docs/`, which holds internal plans. If the address changes,
change `_site` in `mobile/lib/screens/profile_screen.dart` too.
