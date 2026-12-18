# Writing bank v2 papers

Each paper is one file, `data/v2/papers/p<N>.mjs`, with a default export `{ paper, scenarios, questions }`.
Validate with `node data/v2/validate.mjs p<N>`.

```js
export default {
  paper: { id: 'p1', title: 'Mock exam 1', blurb: 'One sentence on the four scenarios.' },
  scenarios: [
    {
      id: 'p1-s1', archetype: 'support',            // support | codegen | research | devprod | ci | extraction
      title: 'Short scenario title',
      setup: 'A 60-110 word paragraph: who is building what, on which Claude surfaces, which tools/MCP servers, targets.',
      systems: ['Claude Agent SDK', 'MCP tools: lookup_policy, ...'],
      constraints: ['A measurable target or rule that later questions lean on', '...'],
    },
    // ... exactly 4 scenarios; questions for a scenario are contiguous, in scenario order
  ],
  questions: [
    {
      id: 'p1-q01', paperId: 'p1', scenarioId: 'p1-s1',
      domain: 'd1', task: '1.4',                    // task must belong to the domain (1.x -> d1)
      difficulty: 'scenario',                       // core | scenario | hard
      type: 'single', select: 1,                    // or type: 'multi', select: 2|3 with 5 options
      situation: '40-90 words: the specific situation for this item, with the one constraint that decides it.',
      prompt: 'One-sentence question. Multi-select prompts end with "(Choose two.)" or "(Choose three.)".',
      options: [
        { text: '10-30 words', why: 'Why this option is right or wrong here, 1-2 sentences.' },
        // 4 options for single, 5 for multi
      ],
      correct: [0],                                 // indexes into options; length === select
      explanation: '2-3 sentences: the principle being tested and how the constraint decides it.',
      docsNote: 'Optional. Where current Anthropic docs differ from the exam guide: what each says.',
    },
  ],
}
```

## Rules

- 60 questions per paper. Domain split exactly d1 14, d2 11, d3 12, d4 12, d5 11.
- Every one of the 30 task statements at least once per paper.
- 5-7 multi-select items per paper (aim for 4 "choose two" and 2 "choose three").
- 4 scenarios per paper, 10-20 questions each, all four from different archetypes.
- Original content only. Do not reuse wording, scenario premises, company types, tool names or numbers from any
  third-party prep material.
- Answer by the exam guide. If current docs moved on, still key the guide's answer and add `docsNote`.
- One defensible answer (or answer set). Distractors must be plausible practices that fail the item's stated
  constraint, not silly options. Keep option lengths similar; the key must not be the longest option by habit.
  Spread correct positions across A-D/E.
