// Writes test/fixtures/scoring_golden.json: scores worked out by the web app's engine
// (data/exams/engine.mjs) for fixed answer patterns, so the Dart port can be checked
// against it. Run from the repo root:
//   node mobile/tool/scoring_golden.mjs          write the file
//   node mobile/tool/scoring_golden.mjs --check  exit 1 if it is out of date
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { EXAMS } from '../../data/exams/registry.mjs'
import { BANKS } from '../../data/exams/banks.mjs'
import { practiceSet, scoreInstances } from '../../data/exams/engine.mjs'

// Deterministic pseudo-random answers (no Math.random, so the file is stable).
function lcg(seed) {
  let s = seed >>> 0
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32
}

const cases = []
for (const b of EXAMS) {
  const paperId = BANKS[b.examId][0].paper.id
  const set = practiceSet(BANKS[b.examId], paperId)
  const rnd = lcg(b.examId.length * 7919 + set.questions.length)
  const patterns = {
    allCorrect: (q) => q.opts.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0),
    blank: () => undefined,
    mostlyRight: (q) => {
      const key = q.opts.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0)
      return rnd() < 0.72 ? key : [(key[0] + 1) % q.opts.length, ...key.slice(1)]
    },
    random: (q) => {
      if (rnd() < 0.15) return undefined
      const n = q.select || 1
      const picks = new Set()
      while (picks.size < n) picks.add(Math.floor(rnd() * q.opts.length))
      return [...picks]
    },
  }
  for (const [name, pick] of Object.entries(patterns)) {
    const answers = {}
    set.questions.forEach((q, i) => {
      const a = pick(q)
      if (a !== undefined) answers[i] = a
    })
    const { score } = scoreInstances(b, set.questions, answers)
    cases.push({ examId: b.examId, paperId, pattern: name, answers, scaled: score.scaled, pct: score.pct, correct: score.correct, pass: score.pass, points: score.points })
  }
}

const out = JSON.stringify({ generatedBy: 'mobile/tool/scoring_golden.mjs', cases }, null, 1) + '\n'
const file = new URL('../test/fixtures/scoring_golden.json', import.meta.url)
if (process.argv.includes('--check')) {
  if (!existsSync(file) || readFileSync(file, 'utf8') !== out) {
    console.error('stale: mobile/test/fixtures/scoring_golden.json. Run: node mobile/tool/scoring_golden.mjs')
    process.exit(1)
  }
  console.log('scoring golden file is up to date')
} else {
  writeFileSync(file, out)
  console.log('wrote mobile/test/fixtures/scoring_golden.json')
}
