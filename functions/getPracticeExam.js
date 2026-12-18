// functions/getPracticeExam.js
// Returns one practice paper with its scenarios, answer key and rationale.
// Unauthenticated calls allowed: practice is the free study mode.
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { loadBank, buildPracticeExam } from './examBank.js'

export const getPracticeExam = onCall({ invoker: 'public' }, async (req) => {
  try {
    return buildPracticeExam(loadBank(), req.data?.paperId)
  } catch {
    throw new HttpsError('invalid-argument', 'unknown paper')
  }
})
