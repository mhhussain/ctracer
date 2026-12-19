// functions/submitExam.js
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { loadBanks, scoreTimedSession, cleanAnswers, examIdOf } from './examBank.js'

export const submitExam = onCall({ invoker: 'public' }, async (req) => {
  const { sessionId, answers } = req.data || {}
  if (!sessionId || answers === null || typeof answers !== 'object' || Array.isArray(answers)) {
    throw new HttpsError('invalid-argument', 'sessionId and answers are required')
  }
  const db = getFirestore()
  const sref = db.collection('exam_sessions').doc(sessionId)

  let score, review, session
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(sref)
    if (!snap.exists) throw new HttpsError('not-found', 'session not found')
    session = snap.data()
    if (session.uid !== (req.auth?.uid ?? null)) {
      throw new HttpsError('permission-denied', 'not your session')
    }
    if (session.submitted) throw new HttpsError('failed-precondition', 'already submitted')
    if (!session.qids || !session.paperId) {
      throw new HttpsError('failed-precondition', 'This exam was started on the old question bank. Please start a new one.')
    }
    const result = scoreTimedSession(loadBanks(), session, cleanAnswers(answers, session.qids.length))
    score = result.score
    review = result.review
    tx.update(sref, { submitted: true, submittedAt: FieldValue.serverTimestamp() })
  })

  // persist the completed attempt (timed mode is always signed-in)
  if (req.auth) {
    await db.collection('users').doc(req.auth.uid).collection('exam_attempts').add({
      mode: session.mode,
      bankVersion: score.bankVersion,
      examId: examIdOf(session), // sessions started before the multi-exam layout are CCAR-F
      paperId: session.paperId,
      score: {
        pct: score.pct, scaled: score.scaled, pass: score.pass, perDomain: score.perDomain,
        perScenario: score.perScenario, points: score.points, correct: score.correct, total: score.total,
      },
      submittedAt: FieldValue.serverTimestamp(),
    })
  }
  return { score, review } // review carries the key, rationale and docs notes
})
