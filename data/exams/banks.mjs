// data/exams/banks.mjs — the full question bank of every exam, keyed by examId.
// Holds the answer key: used by the validator, the exporter (functions/exams/bank.json)
// and, in preview builds only, the web app (VITE_EXAM_SOURCE=bundled).
import ccarF from './ccar-f/bank.mjs'
import ccarP from './ccar-p/bank.mjs'
import ccdvP from './ccdv-p/bank.mjs'

export const BANKS = {
  'ccar-f': ccarF,
  'ccar-p': ccarP,
  'ccdv-p': ccdvP,
}
export default BANKS
