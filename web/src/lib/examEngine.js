// web/src/lib/examEngine.js
// The exam engine and exam registry, shared with Cloud Functions (data/exams).
// Production builds fetch questions from the Functions; preview builds
// (VITE_EXAM_SOURCE=bundled) bundle the banks so new content can be tried on a
// PR preview before the Functions that serve it are deployed.
export {
  BANK_VERSION, normalizeSelection, practiceSet, scoreInstances,
} from '../../../data/exams/engine.mjs'
export {
  EXAMS, EXAM_IDS, DEFAULT_EXAM_ID, getBlueprint, hasExam, examIdOf,
} from '../../../data/exams/registry.mjs'

export const EXAM_SOURCE = import.meta.env.VITE_EXAM_SOURCE === 'bundled' ? 'bundled' : 'server'

// The full bank (with the answer key) of one exam, for preview builds only.
export async function loadBundledBank(examId) {
  // The literal comparison lets the bundler drop this import (and the answer
  // key with it) from production builds.
  if (import.meta.env.VITE_EXAM_SOURCE === 'bundled') {
    const { BANKS } = await import('../../../data/exams/banks.mjs')
    const bank = BANKS[examId]
    if (!bank) throw new Error(`unknown exam: ${examId}`)
    return bank
  }
  throw new Error('The bundled question bank is only available in preview builds')
}
