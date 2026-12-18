// functions/examBank.js
// Loads the v2 scenario bank (functions/v2/bank.json, generated from data/v2 by
// data/v2/export.mjs and deployed with the functions) and wraps the shared engine.
// The bank ships with the code, so there is nothing to seed into Firestore.
import { readFileSync } from 'node:fs'
import { practiceSet, timedSet, scoreSession, getPaper, normalizeSelection } from './v2/engine.js'

export { BANK_VERSION, PASS_SCALED } from './v2/engine.js'

let _bank = null
export function loadBank() {
  if (!_bank) _bank = JSON.parse(readFileSync(new URL('./v2/bank.json', import.meta.url), 'utf8'))
  return _bank
}

export const DEFAULT_PAPER = 'p1'

export function resolvePaperId(bank, paperId) {
  const id = paperId || DEFAULT_PAPER
  getPaper(bank, id) // throws on unknown ids
  return id
}

export function buildPracticeExam(bank, paperId) {
  return practiceSet(bank, resolvePaperId(bank, paperId))
}

// Timed: client gets sanitized questions; the session stores only ids (the key
// stays in bank.json on the server).
export function buildTimedSession(bank, paperId) {
  const id = resolvePaperId(bank, paperId)
  const set = timedSet(bank, id)
  return { paperId: id, qids: set.questions.map((q) => q.qid), sanitized: set }
}

export function scoreTimedSession(bank, session, answers) {
  return scoreSession(bank, session.paperId, session.qids, answers)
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
