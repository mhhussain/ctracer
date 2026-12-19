// functions/getPracticeExam.js
// Returns one practice paper of an exam with its scenarios, answer key and rationale.
// Unauthenticated calls allowed: practice is the free study mode.
// data: { examId?: string (default 'ccar-f'), paperId?: string (default: the exam's first paper) }
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { loadBanks, buildPracticeExam } from './examBank.js'

export const getPracticeExam = onCall({ invoker: 'public' }, async (req) => {
  try {
    return buildPracticeExam(loadBanks(), req.data?.examId, req.data?.paperId)
  } catch {
    throw new HttpsError('invalid-argument', 'unknown exam or paper')
  }
})
