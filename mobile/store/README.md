# Releasing ctracer to the App Store and Google Play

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

1. **App ID.** It can never change after the first upload. Today it is `com.ctracer.ctracerMobile` on
   iOS and `com.ctracer.ctracer_mobile` on Android. An ID normally starts with a domain or name you
   control. `io.github.mhhussain.ctracer` fits that and works on both.
   - Android: `applicationId` in `android/app/build.gradle.kts`. Leave `namespace` as it is.
   - iOS: open `ios/Runner.xcworkspace` in Xcode, then Runner > Signing & Capabilities > Bundle Identifier.
2. **Price.** Pick a price in each store. Avoid writing it in screenshots or the app name.
3. **Who publishes it.** This name is public.
   - As a person: Apple shows your legal name. Google shows your legal name and, because the app is
     paid, **your full address**.
   - As a company: both show the company. Apple needs a D-U-N-S number and a company website.
4. **Contact details.** The pages and listings use the name and email in `site/details.json`. Change them there and in the two listing files together. The name must match the legal name on your store accounts.
5. **Names and trademarks.** Read the section at the end before you pay for accounts.

## 2. Publish the public pages

1. Read `site/pages/terms.html` and `site/pages/privacy.html`. They are drafts, not legal advice.
2. Fill in `governingLaw` in `site/details.json`: the state and country whose law the terms follow, such as
   "the State of Example, United States". Check the date there too.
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

You need a Mac with Xcode 26 or later.

1. In App Store Connect, choose Apps > + > New App: iOS, name, language, your bundle ID, SKU.
2. In Xcode, open `ios/Runner.xcworkspace`, pick your team under Signing & Capabilities and leave
   automatic signing on.
3. Build from `mobile/`:

   ```bash
   flutter pub get
   flutter build ipa
   ```

4. Upload `build/ios/ipa/*.ipa` with Apple's Transporter app, or use Xcode > Window > Organizer.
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

4. In Play Console, choose Create app: your app ID, App, **Paid**.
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

This is the main risk in review.

- **Anthropic** says its trademarks may be used only as it permits and in materials it approves
  beforehand, and never in a way that suggests it endorses you. Its
  [guidelines](https://www.anthropic.com/legal/trademark-guidelines) make no exception for study apps.
- **Apple** (guidelines 4.1 and 5.2.1) bars another company's name or brand in an app's name or icon
  without approval, and protected material inside an app without permission. A reviewer may ask for proof.
- **Google** may suspend an app whose use of a trademark could confuse people about who made it, and
  says not to imply a link that does not exist.

What this release does about it: Claude and Anthropic are not in the app name, subtitle, keywords, icon
or graphics, no Anthropic logo is used, and the listing, the app's Profile and the public pages all say that
the app is independent. The certification names do appear in the description, inside the app and so in
some screenshots, because buyers need to know which exams it covers.

That lowers the risk but does not remove it. The safest step is written permission from Anthropic before
launch. If a store objects, attach that permission, or describe the exams without the names.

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
