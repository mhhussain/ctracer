// web/src/data/exams/index.js — the Learn module of every exam, keyed by examId.
// Each module (web/src/data/exams/<examId>/content.js) has the same shape:
// { CERT, DOMAINS, EXAM_FACTS, SCENARIO_ARCHETYPES, TASK_CONTENT, DECISION_RULES, EXAM_TRAPS,
//   GLOSSARY, DOCS_DRIFT, REFERENCE, EXAM_DAY_CHECKLIST, ANTI_PATTERNS_ALL }.
// Screens read the selected exam's module through useExam().content.
import ccarF from './ccar-f/content.js'
import ccarP from './ccar-p/content.js'
import ccaoF from './ccao-f/content.js'
import ccdvF from './ccdv-f/content.js'
import ccdvP from './ccdv-p/content.js'

export const CONTENT_BY_EXAM = {
  'ccar-f': ccarF,
  'ccar-p': ccarP,
  'ccao-f': ccaoF,
  'ccdv-f': ccdvF,
  'ccdv-p': ccdvP,
}

// Unknown ids fall back to CCAR-F (records saved before the multi-exam layout have no examId).
export function getExamContent(examId) {
  return CONTENT_BY_EXAM[examId] ?? CONTENT_BY_EXAM['ccar-f']
}
