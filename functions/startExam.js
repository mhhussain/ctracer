// functions/startExam.js
// Starts a timed session for one paper of an exam. data: { mode: 'timed', examId?, paperId? }
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { loadBanks, buildTimedSession, BANK_VERSION } from './examBank.js'

export const startExam = onCall({ invoker: 'public' }, async (req) => {
  const mode = req.data?.mode
  if (mode !== 'timed') {
    throw new HttpsError('invalid-argument', 'startExam only supports timed mode; practice runs client-side')
  }
  if (!req.auth) {
    throw new HttpsError('unauthenticated', 'Timed exams require sign-in')
  }

  let session
  try {
    session = buildTimedSession(loadBanks(), req.data?.examId, req.data?.paperId)
  } catch {
    throw new HttpsError('invalid-argument', 'unknown exam or paper')
  }
  const ref = await getFirestore().collection('exam_sessions').add({
    uid: req.auth.uid,
    mode,
    bankVersion: BANK_VERSION,
    examId: session.examId,
    paperId: session.paperId,
    qids: session.qids, // the key stays in bank.json on the server
    createdAt: FieldValue.serverTimestamp(),
    durationMs: session.durationMs,
    submitted: false,
  })

  return { sessionId: ref.id, mode, durationMs: session.durationMs, ...session.sanitized } // no answer key leaves the server
})
