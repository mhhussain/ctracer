# Writing mock exam papers

Every exam lives in its own folder, `data/exams/<examId>/`:

```
data/exams/
├── registry.mjs        # EXAMS: every blueprint, in display order; getBlueprint(examId)
├── banks.mjs           # BANKS: every exam's bank, keyed by examId
├── engine.mjs          # shared scoring engine, parameterised by a blueprint
├── validate.mjs        # node data/exams/validate.mjs [examId] [paperId]
├── export.mjs          # node data/exams/export.mjs [--check]
├── ccar-f/
│   ├── blueprint.mjs   # items, minutes, domains (weight, perPaper), task statements, archetypes, rules
│   ├── bank.mjs        # explicit, ordered list of the exam's papers
│   └── papers/p1.mjs … p5.mjs
└── ccar-p/
    ├── blueprint.mjs
    ├── bank.mjs        # starts empty; add each paper as it is written
    └── papers/
```

To add a whole new exam, see `docs/ADDING_AN_EXAM.md`.

## The paper file

Each paper is one file, `data/exams/<examId>/papers/p<N>.mjs`, with a default export `{ paper, scenarios, questions }`.

Ids:

- Paper ids are the blueprint's `paperPrefix` plus `p<N>`: `p1` … `p5` for CCAR-F (kept from before the
  multi-exam layout so saved attempts stay valid), `ccar-p-p1` for CCAR-P and every later exam (`<examId>-p<N>`).
- Scenario ids are `<paperId>-s<N>` and question ids `<paperId>-q<NN>`, numbered in array order.

A CCAR-P paper (standalone items, the real exam's format):

```js
export default {
  paper: { id: 'ccar-p-p1', title: 'Mock exam 1', blurb: 'One sentence on what the paper covers.' },
  scenarios: [],                                    // CCAR-P items stand alone: always empty
  questions: [
    {
      id: 'ccar-p-p1-q01', paperId: 'ccar-p-p1',    // no scenarioId on CCAR-P items
      domain: 'd1', task: '1.4',                    // the task must belong to the domain (1.x -> d1)
      difficulty: 'scenario',                       // core | scenario | hard
      type: 'single', select: 1,                    // or type: 'multi', select: 2|3 with 5 options
      situation: '50-110 words: a self-contained mini-case with the constraints that decide it.',
      prompt: 'One-sentence question. Multi-select prompts end with "(Choose two.)" or "(Choose three.)".',
      options: [
        { text: '10-35 words', why: 'Why this option is right or wrong here, 1-2 sentences.' },
        // 4 options for single, 5 for multi
      ],
      correct: [0],                                 // indexes into options; length === select
      explanation: '2-3 sentences: the principle being tested and how the constraint decides it.',
      docsNote: 'Optional. Where current Anthropic docs differ from the exam guide: what each says.',
    },
  ],
}
```

A CCAR-F paper groups its items under four scenarios, each item naming its scenario:

```js
  scenarios: [
    {
      id: 'p1-s1',
      archetype: 'support',                         // one of the blueprint's archetypes
      title: 'Short scenario title',
      setup: 'A 60-110 word paragraph: who is building what, on which Claude surfaces, which tools/MCP servers, targets.',
      systems: ['Claude Agent SDK', 'MCP tools: lookup_policy, ...'],
      constraints: ['A measurable target or rule that later questions lean on', '...'],
    },
    // ... four in all; the questions of a scenario are contiguous, in scenario order
  ],
  questions: [
    { id: 'p1-q01', paperId: 'p1', scenarioId: 'p1-s1', /* ...the same item fields as above... */ },
  ],
```

## Rules the validator enforces (from the blueprint)

| Rule | Blueprint field | CCAR-F | CCAR-P |
|---|---|---|---|
| Items per paper | `items` | 60 | 70 |
| Items per domain (exact) | `domains[].perPaper` | d1 14, d2 11, d3 12, d4 12, d5 11 | d1 13, d2 9, d3 15, d4 12, d5 11, d6 5, d7 5 |
| Every task statement at least once per paper (when items >= task count) | `taskStatements` | 30 tasks | 39 tasks |
| Multiple-response items per paper | `multiSelect` | 5-7 | 12-18 (aim for 15: 12 "choose two", 3 "choose three") |
| Scenarios per paper | `scenariosPerPaper` | exactly 4, every item in one | `null`: `scenarios: []` and no item has a `scenarioId` |
| Scenario archetype | `archetypes` | one of the six, all four different by convention | `null` (the guide lists none) |
| Items per scenario (warning only) | `scenarioItems` | 8-22 | none |

Always: options 4 for single and 5 for multi (select 2 or 3), `correct.length === select`, a task that belongs
to the item's domain, unique ids with the right prefix, scenario questions contiguous, a non-empty explanation
and a `why` for every option.

## Workflow

1. Write `data/exams/<examId>/papers/p<N>.mjs`.
2. Check it on its own: `node data/exams/validate.mjs <examId> <paperId>` (works before it is in `bank.mjs`).
3. Import it in `data/exams/<examId>/bank.mjs` and append it to `BANK`. A paper file that is not listed there
   fails validation, so it cannot be forgotten.
4. Run `node data/exams/validate.mjs` and `node data/exams/export.mjs`, and commit the regenerated files
   (`functions/exams/` and `web/src/data/papers.generated.js`). CI runs both with `--check`.

## Content rules

- Original content only. Do not reuse wording, scenario premises, company types, tool names or numbers from any
  third-party prep material.
- Answer by the exam guide. If current docs moved on, still key the guide's answer and add `docsNote`.
- One defensible answer (or answer set). Distractors must be plausible practices that fail the item's stated
  constraint, not silly options. Keep option lengths similar; the key must not be the longest option by habit.
  Spread correct positions across A-D/E.
- CCAR-F: aim for 4 "choose two" and 2 "choose three" items per paper; the four scenarios use four different
  archetypes.
- CCAR-P: items in domain order (d1 first), about 15 core, 40 scenario and 15 hard; each situation states the
  constraints (cost, latency, governance, compliance, SLAs) that make one answer best.
