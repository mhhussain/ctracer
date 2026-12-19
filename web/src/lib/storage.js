import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase'

const KEY = 'ctracer_progress'

// Older documents may still carry courses / projects / tasks keys from the
// retired study plan. They are passed through untouched and never read.
// practiceScore is kept because the mobile app shares this document.
export const DEFAULT_PROGRESS = {
  exam_day: {},
  practiceScore: null,
  examDate: null, // ISO date string "YYYY-MM-DD" or null
}

function getLocalProgress() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_PROGRESS }
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_PROGRESS }
  }
}

export function subscribeToProgress(user, callback) {
  if (!user) {
    callback(getLocalProgress())
    return () => {}
  }
  const ref = doc(db, 'users', user.uid, 'progress', 'data')
  return onSnapshot(ref, (snap) => {
    callback(snap.exists() ? { ...DEFAULT_PROGRESS, ...snap.data() } : { ...DEFAULT_PROGRESS })
  })
}

export function saveProgress(user, progress) {
  if (!user) {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress))
    } catch {
      // quota exceeded or private browsing — in-memory state is still updated
    }
    return
  }
  const ref = doc(db, 'users', user.uid, 'progress', 'data')
  setDoc(ref, progress, { merge: true }).catch(() => {
    // Firestore has built-in offline persistence; this catch is a safety net only
  })
}

export function clearProgress() {
  localStorage.removeItem(KEY)
}

export async function resetProgress(user) {
  clearProgress() // always wipe localStorage
  if (!user) return
  const ref = doc(db, 'users', user.uid, 'progress', 'data')
  await setDoc(ref, DEFAULT_PROGRESS) // overwrite Firestore with clean defaults
}

// ---- selected certification exam (device-local, signed in or not) ----
export const EXAM_CHOICE_KEY = 'ctracer_exam'

export function loadSelectedExam() {
  try {
    return localStorage.getItem(EXAM_CHOICE_KEY)
  } catch {
    return null
  }
}

export function saveSelectedExam(examId) {
  try {
    localStorage.setItem(EXAM_CHOICE_KEY, examId)
  } catch {
    // private browsing — the choice still holds for this session
  }
}
