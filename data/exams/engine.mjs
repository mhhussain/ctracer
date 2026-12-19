// data/exams/engine.mjs — pure exam engine shared by every exam.
// Scoring is parameterised by an exam blueprint (data/exams/<examId>/blueprint.mjs).
// Shared by the web app (imported directly) and Cloud Functions (copied to
// functions/exams/ by data/exams/export.mjs). No imports, no I/O, no randomness: papers are fixed.

// Version of the scenario-bank schema. Attempts saved from the original 60-question bank
// carry no bankVersion; every exam in data/exams/ uses version 2.
export const BANK_VERSION = 2

// Scaled score: each domain contributes weight% of the scale maximum (1000), scaled by the
// share of its items answered correctly.
export function scaledScore(blueprint, perDomain) {
  const max = blueprint.scale[1]
  let total = 0
  for (const d of blueprint.domains) {
    const pd = perDomain[d.id]
    if (!pd || !pd.total) continue
    total += (d.weight / 100) * max * (pd.correct / pd.total)
  }
  return Math.round(total)
}

export function domainPoints(blueprint, perDomain) {
  const max = blueprint.scale[1]
  const out = {}
  for (const d of blueprint.domains) {
    const pd = perDomain[d.id] || { correct: 0, total: 0 }
    out[d.id] = pd.total ? Math.round((d.weight / 100) * max * (pd.correct / pd.total)) : 0
  }
  return out
}

// A multi-select item is correct only when the chosen set equals the key exactly.
export function isAnswerCorrect(selected, correct) {
  if (selected === undefined || selected === null) return false
  const sel = Array.isArray(selected) ? selected : [selected]
  if (sel.length !== correct.length) return false
  const s = new Set(sel.map(Number))
  return correct.every((c) => s.has(c))
}

// bank = [{ paper, scenarios, questions }]; scenarios is [] for exams with standalone items (CCAR-P)
export function listPapers(bank) {
  return bank.map(({ paper, scenarios = [], questions }) => ({
    ...paper,
    questionCount: questions.length,
    scenarios: scenarios.map((s) => ({ id: s.id, archetype: s.archetype ?? null, title: s.title })),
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
    scenarioId: q.scenarioId ?? null, // standalone items have no scenario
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
  return { paper: { ...p.paper }, scenarios: (p.scenarios ?? []).map((s) => ({ ...s })) }
}

export function practiceSet(bank, paperId) {
  const p = getPaper(bank, paperId)
  return { ...paperHeader(p), questions: p.questions.map(practiceQuestion) }
}

export function timedSet(bank, paperId) {
  const p = getPaper(bank, paperId)
  return { ...paperHeader(p), questions: p.questions.map(sanitizeQuestion) }
}

function emptyTally(blueprint) {
  const t = {}
  blueprint.domains.forEach((d) => (t[d.id] = { correct: 0, total: 0 }))
  return t
}

// Core scorer. items = [{ qid, domain, scenarioId, correct: [idx...] }], answers = { [idx]: sel }.
export function scoreItems(blueprint, items, answers = {}) {
  const perDomain = emptyTally(blueprint)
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
  const scaled = scaledScore(blueprint, perDomain)
  return {
    score: {
      bankVersion: BANK_VERSION, correct, total, pct, scaled,
      pass: scaled >= blueprint.pass, perDomain, perScenario, points: domainPoints(blueprint, perDomain),
    },
    results,
  }
}

// Server-side scoring of a stored timed session: look the questions up by id.
export function scoreSession(blueprint, bank, paperId, qids, answers) {
  const p = getPaper(bank, paperId)
  const byId = new Map(p.questions.map((q) => [q.id, q]))
  const qs = qids.map((id) => {
    const q = byId.get(id)
    if (!q) throw new Error(`unknown question: ${id}`)
    return q
  })
  const { score, results } = scoreItems(
    blueprint,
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
export function scoreInstances(blueprint, instances, answers) {
  return scoreItems(
    blueprint,
    instances.map((inst) => ({
      qid: inst.qid,
      domain: inst.domain,
      scenarioId: inst.scenarioId,
      correct: inst.opts.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0),
    })),
    answers,
  )
}
