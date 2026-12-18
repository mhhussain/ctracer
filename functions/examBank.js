// functions/examBank.js
// Loads every exam's question bank (functions/exams/bank.json, generated from data/exams by
// data/exams/export.mjs and deployed with the functions) and wraps the shared engine.
// The banks ship with the code, so there is nothing to seed into Firestore.
import { readFileSync } from 'node:fs'
import { practiceSet, timedSet, scoreSession, getPaper, normalizeSelection } from './exams/engine.js'
import { getBlueprint, examIdOf, DEFAULT_EXAM_ID } from './exams/registry.js'

export { BANK_VERSION } from './exams/engine.js'
export { getBlueprint, examIdOf, DEFAULT_EXAM_ID } from './exams/registry.js'

// { [examId]: [{ paper, scenarios, questions }] }
let _banks = null
export function loadBanks() {
  if (!_banks) _banks = JSON.parse(readFileSync(new URL('./exams/bank.json', import.meta.url), 'utf8'))
  return _banks
}

// The blueprint and bank for an exam id (default CCAR-F). Throws on unknown exams.
export function resolveExam(banks, examId) {
  const blueprint = getBlueprint(examId || DEFAULT_EXAM_ID)
  return { blueprint, bank: banks[blueprint.examId] ?? [] }
}

// The paper to serve: the one asked for, else the exam's first paper. Throws on unknown ids
// and when the exam has no papers yet.
export function resolvePaperId(bank, paperId) {
  const id = paperId || bank[0]?.paper.id
  if (!id) throw new Error('this exam has no papers yet')
  getPaper(bank, id) // throws on unknown ids
  return id
}

export function buildPracticeExam(banks, examId, paperId) {
  const { blueprint, bank } = resolveExam(banks, examId)
  return { examId: blueprint.examId, ...practiceSet(bank, resolvePaperId(bank, paperId)) }
}

// Timed: client gets sanitized questions; the session stores only ids (the key
// stays in bank.json on the server). The duration comes from the exam's blueprint.
export function buildTimedSession(banks, examId, paperId) {
  const { blueprint, bank } = resolveExam(banks, examId)
  const id = resolvePaperId(bank, paperId)
  const set = timedSet(bank, id)
  return {
    examId: blueprint.examId,
    paperId: id,
    qids: set.questions.map((q) => q.qid),
    durationMs: blueprint.minutes * 60 * 1000,
    sanitized: { examId: blueprint.examId, ...set },
  }
}

// Sessions started before the multi-exam layout carry no examId: they are CCAR-F.
export function scoreTimedSession(banks, session, answers) {
  const { blueprint, bank } = resolveExam(banks, examIdOf(session))
  return scoreSession(blueprint, bank, session.paperId, session.qids, answers)
}

// answers arrive as { [idx]: number | number[] }; keep only valid indexes.
export function cleanAnswers(answers, count) {
  const out = {}
  for (const [k, v] of Object.entries(answers || {})) {
    const i = Number(k)
    if (!Number.isInteger(i) || i < 0 || i >= count) continue
    const sel = normalizeSelection(v).filter((n) => n < 5)
    if (sel.length) out[i] = sel
  }
  return out
}

// ---- leaderboard ----

// CCAR-F keeps its original collection (leaderboard/{uid}); later exams get their own.
export function leaderboardPath(examId) {
  const id = getBlueprint(examId || DEFAULT_EXAM_ID).examId
  return id === DEFAULT_EXAM_ID ? ['leaderboard'] : ['leaderboards', id, 'entries']
}

// Best timed percent for one exam from a user's attempts (attempts without examId are CCAR-F).
export function bestTimedPct(attempts, examId) {
  const id = examId || DEFAULT_EXAM_ID
  let best = null
  for (const a of attempts) {
    if (a?.mode !== 'timed' || examIdOf(a) !== id) continue
    // score is stored as { pct, scaled, pass, perDomain, ... } by submitExam
    const s = a.score?.pct
    if (typeof s !== 'number' || !isFinite(s)) continue
    if (best == null || s > best) best = s
  }
  return best
}
