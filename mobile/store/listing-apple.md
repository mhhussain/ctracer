# App Store listing

Paste each block into App Store Connect. Limits are Apple's, checked December 24, 2026, and
`node mobile/store/check.mjs` checks them again. Values in **[brackets]** are yours to fill in.

**The name uses Anthropic's product name.** Apple does not allow that without Anthropic's approval. See
"Names and trademarks" in [README.md](README.md) before you submit. The subtitle and keywords leave it out.

## Text

Name (30):

```text name=apple-name max=30
Claude Certification Tracer
```

Subtitle (30):

```text name=apple-subtitle max=30
Practice drills & flash cards
```

Promotional text (170, can change without a new version):

```text name=apple-promo max=170
Study in the spare minutes of your day. Reading notes, practice questions with full explanations and flash cards, with no account and no connection needed.
```

Keywords (100 bytes, no spaces after commas):

```text name=apple-keywords max=100
exam,prep,quiz,architect,developer,associate,LLM,agent,prompt,MCP,questions,test,offline,notes
```

Description (4,000):

```text name=apple-description max=4000
Claude Certification Tracer helps you prepare for Anthropic's Claude certification exams. It is an independent study app, with original questions and notes, and everything works offline.

FIVE CERTIFICATIONS IN ONE APP
• Claude Certified Architect, Foundations and Professional
• Claude Certified Developer, Foundations and Professional
• Claude Certified Associate, Foundations

LEARN
Read through every exam domain, one topic at a time. Each topic has a short summary, the key rules, the mistakes to avoid and exam tips.

PRACTICE
Pick 10, 20 or 40 questions and start. After each answer you see why the right option is right and why the others are not. Questions you have not seen come first, then the ones you got wrong. When you finish, you see your result for each domain and can go back over every question.

More than 1,500 practice questions are included.

FLASH CARDS
More than 800 cards cover key terms, decision rules and common traps. Cards you miss come back sooner, and cards you know come back later.

BUY ONCE
One price, with everything included. No subscription, no ads and no in-app purchases.

PRIVATE
No account and no tracking. Your progress stays on your device.

Claude Certification Tracer is not affiliated with, endorsed by or sponsored by Anthropic. Claude and the certification names are trademarks of Anthropic, used only to say which exams the material is about. The questions are original practice questions, not real exam questions, and using the app does not guarantee that you will pass.
```

## Links and other fields

| Field | Value |
|---|---|
| Support URL | `https://mhhussain.github.io/ctracer/support/` |
| Marketing URL (optional) | `https://mhhussain.github.io/ctracer/` |
| Privacy Policy URL | `https://mhhussain.github.io/ctracer/privacy/` |
| Primary category | Education |
| Secondary category (optional) | Reference |
| Copyright | 2027 Mohammed Hussain (use the year of release) |
| SKU (only you see it) | `ctracer-ios` |
| Primary language | English (U.S.) |
| License agreement | Keep Apple's standard one. A custom one must print your address and phone number |
| Price | **[your price]** |

## Images

Upload `images/iphone-6.9/` to the large iPhone size, `images/iphone-6.3/` to the medium iPhone
size (the one Apple requires) and `images/ipad-13/` to the 13-inch iPad size, in number order. The
icon comes with the build. `images/app-store-icon-1024.png` is a copy for anywhere else you need it.

## App privacy

Choose **No, we do not collect data from this app**. The code backs this up: the app has no
network code, analytics or ads, it saves progress with SharedPreferences on the device only, and its
links open in the phone's browser. Answer again if a later version adds any of these.

## Age rating

Suggested answers, which should give the lowest rating, 4+. The answers are your statement to
Apple, so read each one before you save it.

| Group | Answer | Why |
|---|---|---|
| Parental controls, age assurance | No | The app has neither |
| Unrestricted web access | No | Links open three fixed pages in the phone's browser |
| User-generated content, social media, messaging, shared location | No | There is no way to post, share or chat |
| Advertising | No | No ads |
| Mature themes, medical, sexual content, violence, weapons | None or No | Study material only |
| Gambling, simulated gambling, contests, loot boxes | None or No | Drills are private, with no ranking or prizes |

## Other questions

- **Export compliance:** the app has no encryption of its own and makes no network connections, so
  the matching answer is that it uses none of the listed algorithms.
- **Content rights:** the questions and notes were written for Claude Certification Tracer.
- **EU trader status:** yours to decide. Selling a paid app often counts as trading, and Apple then
  shows your address, phone number and email on the EU listing. Without an answer the app is not sold in the EU.

## Notes for App Review

```text name=apple-review max=4000
Claude Certification Tracer is a paid, offline study app. There is no sign-in, no in-app purchase and no network use, so no demo account is needed.

To try it: Learn > any domain > any topic. Practice > Start drill > pick an answer > Check. Cards > Study cards > Show answer. Profile switches between the five certifications and links to the privacy policy, terms and support pages.

The app is independent. Its name and text mention Anthropic's product and certifications only to say which exams the study material covers, and says so in the description and under Profile > Independent study app. All questions and notes are original. No Anthropic logo or artwork is used.
```
