// data/v2/engine.mjs — pure exam engine for the v2 scenario bank.
// Shared by the web app (imported directly) and Cloud Functions (copied to
// functions/v2/ by data/v2/export.mjs). No I/O, no randomness: papers are fixed.
import { DOMAINS_V2, PASS_SCALED, BANK_VERSION, scaledScore, domainPoints, isAnswerCorrect } from './blueprint.mjs'

export { BANK_VERSION, PASS_SCALED }

// bank = [{ paper, scenarios, questions }]
export function listPapers(bank) {
  return bank.map(({ paper, scenarios, questions }) => ({
    ...paper,
    questionCount: questions.length,
    scenarios: scenarios.map((s) => ({ id: s.id, archetype: s.archetype, title: s.title })),
  }))
}

export function getPaper(bank, paperId) {
  const p = bank.find((x) => x.paper.id === paperId)
  if (!p) throw new Error(`unknown paper: ${paperId}`)
  return p
}

// Selections are always stored as a sorted array of option indexes.
export function normalizeSelection(a) {
  if (a === undefined || a === null || a === '') return []
  const arr = Array.isArray(a) ? a : [a]
  return [...new Set(arr.map(Number).filter((n) => Number.isInteger(n) && n >= 0))].sort((x, y) => x - y)
}

// Client-safe copy of a question: no key, no rationale.
export function sanitizeQuestion(q) {
  return {
    qid: q.id,
    scenarioId: q.scenarioId,
    domain: q.domain,
    task: q.task,
    type: q.type,
    select: q.select,
    situation: q.situation,
    prompt: q.prompt,
    opts: q.options.map((o) => ({ text: o.text })),
  }
}

// Practice copy: everything, with the key expressed as opts[].correct.
export function practiceQuestion(q) {
  const key = new Set(q.correct)
  return {
    ...sanitizeQuestion(q),
    opts: q.options.map((o, i) => ({ text: o.text, why: o.why, correct: key.has(i) })),
    explanation: q.explanation,
    docsNote: q.docsNote || null,
  }
}

function paperHeader(p) {
  return { paper: { ...p.paper }, scenarios: p.scenarios.map((s) => ({ ...s })) }
}

export function practiceSet(bank, paperId) {
  const p = getPaper(bank, paperId)
  return { ...paperHeader(p), questions: p.questions.map(practiceQuestion) }
}

export function timedSet(bank, paperId) {
  const p = getPaper(bank, paperId)
  return { ...paperHeader(p), questions: p.questions.map(sanitizeQuestion) }
}

function emptyTally() {
  const t = {}
  DOMAINS_V2.forEach((d) => (t[d.id] = { correct: 0, total: 0 }))
  return t
}

// Core scorer. items = [{ qid, domain, scenarioId, correct: [idx...] }], answers = { [idx]: sel }.
export function scoreItems(items, answers = {}) {
  const perDomain = emptyTally()
  const perScenario = {}
  let correct = 0
  const results = items.map((it, idx) => {
    const selected = normalizeSelection(answers[idx])
    const ok = isAnswerCorrect(selected, it.correct)
    if (!perDomain[it.domain]) perDomain[it.domain] = { correct: 0, total: 0 }
    perDomain[it.domain].total++
    if (it.scenarioId) {
      perScenario[it.scenarioId] = perScenario[it.scenarioId] || { correct: 0, total: 0 }
      perScenario[it.scenarioId].total++
    }
    if (ok) {
      correct++
      perDomain[it.domain].correct++
      if (it.scenarioId) perScenario[it.scenarioId].correct++
    }
    return { idx, qid: it.qid, selected, correct: [...it.correct], isCorrect: ok, skipped: selected.length === 0 }
  })
  const total = items.length
  const pct = total ? Math.round((correct / total) * 100) : 0
  const scaled = scaledScore(perDomain)
  return {
    score: {
      bankVersion: BANK_VERSION, correct, total, pct, scaled,
      pass: scaled >= PASS_SCALED, perDomain, perScenario, points: domainPoints(perDomain),
    },
    results,
  }
}

// Server-side scoring of a stored timed session: look the questions up by id.
export function scoreSession(bank, paperId, qids, answers) {
  const p = getPaper(bank, paperId)
  const byId = new Map(p.questions.map((q) => [q.id, q]))
  const qs = qids.map((id) => {
    const q = byId.get(id)
    if (!q) throw new Error(`unknown question: ${id}`)
    return q
  })
  const { score, results } = scoreItems(
    qs.map((q) => ({ qid: q.id, domain: q.domain, scenarioId: q.scenarioId, correct: q.correct })),
    answers,
  )
  const review = results.map((r, i) => ({
    ...r,
    why: qs[i].options.map((o) => o.why),
    explanation: qs[i].explanation,
    docsNote: qs[i].docsNote || null,
  }))
  return { score, review }
}

// Client-side scoring when instances carry opts[].correct (practice, bundled timed).
export function scoreInstances(instances, answers) {
  return scoreItems(
    instances.map((inst) => ({
      qid: inst.qid,
      domain: inst.domain,
      scenarioId: inst.scenarioId,
      correct: inst.opts.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0),
    })),
    answers,
  )
}
