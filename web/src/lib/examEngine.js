// web/src/lib/examEngine.js
// The v2 exam engine and blueprint, shared with Cloud Functions (data/v2).
// Production builds fetch questions from the Functions; preview builds
// (VITE_EXAM_SOURCE=bundled) bundle the bank so new content can be tried on a
// PR preview before the Functions that serve it are deployed.
export {
  BANK_VERSION, PASS_SCALED, normalizeSelection, practiceSet, scoreInstances,
} from '../../../data/v2/engine.mjs'
export { DOMAINS_V2, TASK_STATEMENTS, ARCHETYPES, DURATION_MIN, PAPER_SIZE } from '../../../data/v2/blueprint.mjs'

export const EXAM_SOURCE = import.meta.env.VITE_EXAM_SOURCE === 'bundled' ? 'bundled' : 'server'

export async function loadBundledBank() {
  // The literal comparison lets the bundler drop this import (and the answer
  // key with it) from production builds.
  if (import.meta.env.VITE_EXAM_SOURCE === 'bundled') {
    const mod = await import('../../../data/v2/bank.mjs')
    return mod.BANK
  }
  throw new Error('The bundled question bank is only available in preview builds')
}
