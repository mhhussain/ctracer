// functions/postToLeaderboard.js
// Posts the caller's best timed score for one exam. data: { displayName?, anonymous?, examId? }
// CCAR-F entries stay in leaderboard/{uid}; other exams use leaderboards/{examId}/entries/{uid}.
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { getBlueprint, bestTimedPct, leaderboardPath } from './examBank.js'

export const postToLeaderboard = onCall({ invoker: 'public' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'sign-in required')
  const { displayName, anonymous } = req.data || {}
  let examId
  try {
    examId = getBlueprint(req.data?.examId).examId
  } catch {
    throw new HttpsError('invalid-argument', 'unknown exam')
  }
  const db = getFirestore()

  // server computes the user's best timed score for this exam — clients can't forge it
  const attemptsSnap = await db
    .collection('users').doc(req.auth.uid).collection('exam_attempts')
    .where('mode', '==', 'timed').get()
  const best = bestTimedPct(attemptsSnap.docs.map((d) => d.data()), examId)
  if (best == null) throw new HttpsError('failed-precondition', 'no timed score to post')

  const [col, ...rest] = leaderboardPath(examId)
  const ref = rest.length
    ? db.collection(col).doc(rest[0]).collection(rest[1]).doc(req.auth.uid)
    : db.collection(col).doc(req.auth.uid)
  await ref.set({
    displayName: anonymous ? null : (displayName || null),
    anonymous: !!anonymous,
    bestScore: best,
    examId,
    updatedAt: FieldValue.serverTimestamp(),
  })
  return { bestScore: best, examId }
})
