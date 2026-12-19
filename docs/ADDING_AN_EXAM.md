# Adding a certification exam

The web app, the Cloud Functions and the question-bank tools all read the list of exams from
`data/exams/registry.mjs`. Adding an exam is mostly data: a blueprint, a (possibly empty) bank and a Learn
module. CCAR-P was added this way; use its files as the template.

## 1. Blueprint: `data/exams/<examId>/blueprint.mjs`

Plain data, no imports (it is copied into `functions/exams/`). Shape:

```js
export default {
  examId: 'ccar-x',                 // lower-case exam code; used in ids, URLs-free storage keys and Firestore paths
  code: 'CCAR-X', name: 'Claude Certified ...', short: 'CCA-X', audience: '...',
  items: 70, minutes: 120, pass: 720, scale: [100, 1000],
  paperPrefix: 'ccar-x-',           // paper ids become ccar-x-p1, ccar-x-p2, ...
  domains: [                        // ids d1..dN in guide order; weights sum to 100; perPaper sums to items
    { id: 'd1', num: 1, name: '...', weight: 18, perPaper: 13 },
  ],
  taskStatements: { '1.1': 'Title', ... },   // every domain needs at least one; 1.x belongs to d1
  archetypes: null,                 // or { id: 'Archetype title' } when the guide publishes scenario types
  scenariosPerPaper: null,          // or N: every item then belongs to one of N scenarios per paper
  scenarioItems: null,              // or { min, max } items per scenario (warning only)
  multiSelect: { min: 12, max: 18 },  // multiple-response items per paper
}
```

`scenariosPerPaper: null` means standalone items: papers have `scenarios: []` and no question carries a
`scenarioId`. The validator enforces both, and the runner hides the scenario panel.

## 2. Bank: `data/exams/<examId>/bank.mjs` and `papers/`

```js
export const BANK = []              // import each paper and append it as it is written
export default BANK
```

Keep an empty `papers/.gitkeep`. An exam with no papers is valid: the app shows "Mock papers for this exam are
coming" and the Functions refuse to start a session for it. Writing papers: `data/exams/AUTHORING.md`.

## 3. Register it

- `data/exams/registry.mjs`: import the blueprint and add it to `EXAMS` (the order is the switcher's order).
  Never change `DEFAULT_EXAM_ID` (`ccar-f`): attempts, sessions and leaderboard entries saved before the
  multi-exam layout have no `examId` and belong to CCAR-F.
- `data/exams/banks.mjs`: add the bank under the exam id.
- Run `node data/exams/validate.mjs` and `node data/exams/export.mjs`, and commit the generated files
  (`functions/exams/bank.json`, `functions/exams/<examId>/blueprint.js`, `functions/exams/registry.js`,
  `web/src/data/papers.generated.js`).

## 4. Learn module: `web/src/data/exams/<examId>/content.js`

Named exports plus a default export with the same shape as `web/src/data/exams/ccar-f/content.js`:
`CERT, DOMAINS, EXAM_FACTS, SCENARIO_ARCHETYPES, TASK_CONTENT, DECISION_RULES, EXAM_TRAPS, GLOSSARY,
DOCS_DRIFT, REFERENCE, EXAM_DAY_CHECKLIST, ANTI_PATTERNS_ALL`. Register it in `web/src/data/exams/index.js`.

- `DOMAINS[]` must match the blueprint (id, num, name, weight, `questions` = perPaper) and each needs a distinct
  `color` with `dtag-*` classes in `web/src/index.css` (amber, sky, violet, emerald, pink, cyan, orange; add
  more there if an exam has more domains).
- `TASK_CONTENT` needs an entry for every blueprint task statement, with the same title.
- `REFERENCE` is either CCAR-F's keyed cards or the generic `{ sections: [{ title, rows: [{ k, v }] }] }`,
  which Key Concepts renders as one table card per section.
- `SCENARIO_ARCHETYPES` may be `[]`; the blueprint and checklist screens then leave the scenario sections out.
- `EXAM_DAY_CHECKLIST` must start with `x1` (sat every mock) and `x2` (a timed pass): they are ticked from attempts.

`web/src/data/exams/content.test.js` checks all of this for every registered exam.

## 5. What follows automatically

- Sidebar exam switcher, Dashboard, Blueprint, deep dives, Key Concepts, Practice Exam, History, Exam Day
  checklist and the top bar all read the selected exam through `useExam()`.
- Attempts and timed sessions store `examId`; stats, history and best scores filter by it.
- Exam-day ticks and the exam date go to `progress.byExam[examId]`.
- Leaderboard: `leaderboards/{examId}/entries/{uid}` (CCAR-F keeps `leaderboard/{uid}`). The rule for the new
  path is already in `firestore.rules`, but the production workflow deploys Hosting and Functions only, so
  deploy the rules once by hand (`firebase deploy --only firestore:rules`) before the first non-CCAR-F post.
- The mobile app is not multi-exam yet.
