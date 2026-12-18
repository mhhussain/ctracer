// web/src/lib/practiceEngine.js
// Exam constants used across the practice screens. Scoring lives in the shared
// v2 engine (data/v2/engine.mjs via ./examEngine).
import { PASS_SCALED, DURATION_MIN } from './examEngine'

export { PASS_SCALED, DURATION_MIN }
// Percent equivalent of the 720/1000 pass line (used for trend lines).
export const PASS_PCT = Math.round(PASS_SCALED / 10)
