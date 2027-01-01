# Releasing Cert Tracer to the App Store and Google Play

Everything the stores ask for, and the order to do it in. Store rules here were read on Apple's and
Google's own pages on December 24, 2026; both change them often.

| What | Where |
|---|---|
| Listing text, links and form answers | [listing-apple.md](listing-apple.md), [listing-google.md](listing-google.md) |
| Screenshots, icons, feature graphic | [images/](images) |
| Privacy, terms and support pages | [`site/`](../../site) |
| How the images are made | [icon/](icon), [shots/](shots) |

Accounts, agreements, payments, tax forms, keys and the final submit are yours to do. Never commit
passwords, keys or `key.properties`.

## 1. Decide first

1. **App ID.** It is `xyz.moohh.ctracer` on both iOS and Android, and it can never change after the first
   upload. It is set as `applicationId` in `android/app/build.gradle.kts` and as the Bundle Identifier in Xcode.
2. **Price.** Pick a price in each store. Avoid writing it in screenshots or the app name.
3. **Who publishes it.** This name is public.
   - As a person: Apple shows your legal name. Google shows your legal name and, because the app is
     paid, **your full address**.
   - As a company: both show the company. Apple needs a D-U-N-S number and a company website.
4. **Contact details.** The pages and listings use the name and email in `site/details.json`. Change them there and in the two listing files together. The name must match the legal name on your store accounts.
5. **Names and trademarks.** Read the section at the end before you pay for accounts.

## 2. Publish the public pages

1. Read `site/pages/terms.html` and `site/pages/privacy.html`. They are drafts, not legal advice.
2. Check the name, email, governing law and date in `site/details.json`. The pages print them.
3. On GitHub, open Settings > Pages and set Source to **GitHub Actions**.
4. Merge to `main`, or run the **Public pages** workflow. Nothing is published while a detail is missing.
5. Check that the privacy, terms and support pages open. Both stores check these links.

## 3. Open the accounts

1. **Apple Developer Program:** 99 USD a year. Turn on two-factor authentication first.
2. **App Store Connect > Business:** accept the Paid Apps agreement and fill in bank and tax details.
   A paid app cannot go on sale before this is active.
3. **App Store Small Business Program:** apply for it to pay 15% commission. It is not automatic.
4. **Google Play Console:** open an account, verify your identity, and set up a payments profile so
   the app can have a price.

## 4. App Store

You need a Mac with Xcode 26 or later and Flutter 3.50.4 or later (`flutter --version`). The app does not use CocoaPods.

1. In App Store Connect, choose Apps > + > New App: iOS, name **Cert Tracer**, language, bundle ID
   `xyz.moohh.ctracer`, SKU.
2. Get the code ready from `mobile/`. Run this after every pull, because Xcode needs the files it makes:

   ```bash
   flutter pub get
   flutter build ios --config-only --release
   ```

3. Open `ios/Runner.xcworkspace` in Xcode, not `Runner.xcodeproj`. Under Runner > Signing & Capabilities, pick
   your team and leave automatic signing on.
4. Set the device to **Any iOS Device (arm64)**, choose Product > Archive, then Distribute App > TestFlight &
   App Store. Or run `flutter build ipa` and upload `build/ios/ipa/*.ipa` with Apple's Transporter app.

   If Xcode says a module such as `shared_preferences_foundation` is not found, close Xcode, run `flutter clean`
   and step 2 again, then reopen the workspace.
5. Install the build through TestFlight and try it on a real iPhone, and an iPad if you can.
6. Fill in the listing, images, privacy, age rating and other answers from [listing-apple.md](listing-apple.md).
7. Set the price and the countries. For the EU, answer the trader question first.
8. Pick the build, paste the review notes, add your contact details for the reviewer and submit.
   Choose manual release if you want both stores to open on the same day.

## 5. Google Play

1. Create an upload key, once. Back up the file and its password: you need them for every update.

   ```bash
   keytool -genkey -v -keystore ~/ctracer-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```

2. Create `mobile/android/key.properties` (git ignores it):

   ```properties
   storeFile=/full/path/to/ctracer-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```

3. Build the app bundle from `mobile/`. Without `key.properties` the build is signed with a debug key,
   which Google refuses.

   ```bash
   flutter build appbundle
   ```

4. In Play Console, choose Create app: `xyz.moohh.ctracer`, App, **Paid**.
5. Upload `build/app/outputs/bundle/release/app-release.aab` to **Internal testing** and try it on a
   phone. Internal testers install a paid app for free.
6. Fill in the listing, images, price and forms from [listing-google.md](listing-google.md).
7. **Closed test, if it applies.** A personal account created after November 13, 2023 must run a closed
   test with at least 12 testers for 14 days in a row before it can ask for production access. In a
   closed test of a paid app, **the testers have to buy it**. A low price during the test keeps that cheap.
8. Apply for production access if you needed the test, then send the production release for review.

## 6. After both are live

1. Add the store links as repository variables, so the web app shows the buttons in place of "coming
   soon": `APP_STORE_URL`, `PLAY_STORE_URL` and, if you like, `MOBILE_APP_PRICE`. Then redeploy the web app.
2. For every update, raise `version` in `mobile/pubspec.yaml` (`1.0.1+2`; the number after the plus
   must always go up), build again and upload.
3. If the look of the app changed, run the **Store screenshots** workflow on your feature branch. It
   retakes every picture from the real app and commits them.

## Names and trademarks

The app is called **Cert Tracer**. Keep "Claude" and "Anthropic" out of the name, subtitle, keywords and icon.
The rules below were read on December 30, 2026.

- **Apple**, [guideline 4.1(c)](https://developer.apple.com/app-store/review/guidelines/): another developer's brand
  or product name cannot be in your app's name or icon without that developer's approval.
- **Google**, [impersonation policy](https://support.google.com/googleplay/android-developer/answer/9888374): a
  title cannot mislead people about a link to another company.
- **Anthropic**, [trademark guidelines](https://www.anthropic.com/legal/trademark-guidelines): its trademarks may be
  used "only in materials we approve beforehand", and never in a way that implies it sponsors or endorses you.

The description, the app and the public pages still name the certifications, because people need to know which
exams the material covers. They also say that the app is independent, and no Anthropic logo or artwork is used.
A reviewer can still ask about those mentions; the review notes in [listing-apple.md](listing-apple.md) explain them.

Also check the terms you accepted if you have registered for one of these exams. Exam content is confidential,
so nothing you saw in a real exam may go into the app.

## Image sizes

| Folder | Size | Use |
|---|---|---|
| `iphone-6.9` | 1320 x 2868 | Large iPhone |
| `iphone-6.3` | 1206 x 2622 | Medium iPhone, required by Apple |
| `ipad-13` | 2064 x 2752 | iPad, required because the app runs on iPad |
| `android-phone` | 1080 x 1920 | Google Play phone |
| `android-7in`, `android-10in` | 1080 x 1920, 1440 x 2560 | Google Play tablets |

Apple says iPhone Duo pictures become required from April 2027 for apps built with the iOS 27.1 SDK or
later. Building with Xcode 26 does not trigger that. A header image for the App Store page is optional and is
not included.
