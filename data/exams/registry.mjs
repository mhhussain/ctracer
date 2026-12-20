// data/exams/registry.mjs — every certification exam the app supports, in display order.
// Plain data and pure helpers only (no banks, no I/O), so the web app can import it in
// production builds and the Cloud Functions get a copy (functions/exams/registry.js).
// To add an exam see docs/ADDING_AN_EXAM.md.
import ccarF from './ccar-f/blueprint.mjs'
import ccarP from './ccar-p/blueprint.mjs'
import ccaoF from './ccao-f/blueprint.mjs'
import ccdvF from './ccdv-f/blueprint.mjs'
import ccdvP from './ccdv-p/blueprint.mjs'

export const EXAMS = [ccarF, ccarP, ccaoF, ccdvF, ccdvP]

// Attempts, sessions and leaderboard entries saved before the multi-exam layout carry no
// examId; they all belong to CCAR-F.
export const DEFAULT_EXAM_ID = 'ccar-f'

export const EXAM_IDS = EXAMS.map((b) => b.examId)

export function hasExam(examId) {
  return EXAM_IDS.includes(examId)
}

export function getBlueprint(examId = DEFAULT_EXAM_ID) {
  const b = EXAMS.find((x) => x.examId === (examId || DEFAULT_EXAM_ID))
  if (!b) throw new Error(`unknown exam: ${examId}`)
  return b
}

// The exam a saved attempt, session or entry belongs to.
export function examIdOf(record) {
  return record?.examId || DEFAULT_EXAM_ID
}

// Paper id for the N-th paper of an exam: p1 for CCAR-F, ccar-p-p1 for later exams.
export function paperIdFor(blueprint, n) {
  return `${blueprint.paperPrefix}p${n}`
}
