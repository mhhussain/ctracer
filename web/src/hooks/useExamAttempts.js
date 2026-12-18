// web/src/hooks/useExamAttempts.js
// Auth-aware exam state. Part A: practice mode (client-side). Part B: timed mode (server-side via Functions).
import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useAuth } from './useAuth'
import { db } from '../lib/firebase'
import { startExamFn, submitExamFn, postToLeaderboardFn, getPracticeExamFn } from '../lib/examFunctions'
import {
  EXAM_SOURCE, BANK_VERSION, DURATION_MIN, loadBundledBank, practiceSet, scoreInstances, normalizeSelection,
} from '../lib/examEngine'
import { isV2, normalizeAttempt } from '../lib/attemptModel'
import {
  subscribeToAttempts, addRemoteAttempt, addLocalAttempt,
  loadActive, saveActive, clearActive,
  loadPosted, savePosted, clearPosted,
} from '../lib/examStorage'

// Seeded leaderboard — used as fallback while Firestore data loads or if empty.
// Part A rendered these directly; Part B replaces with a real Firestore subscription.
export const SEED_LEADERBOARD = [
  { handle: 'agentsmith', score: 97, date: '2026-05-21', anon: false },
  { handle: 'mcp_maxine', score: 95, date: '2026-05-19', anon: false },
  { handle: 'Anonymous', score: 93, date: '2026-05-24', anon: true },
  { handle: 'promptwright', score: 92, date: '2026-05-12', anon: false },
  { handle: 'ctx_window', score: 90, date: '2026-05-18', anon: false },
  { handle: 'haiku_haiku', score: 88, date: '2026-05-20', anon: false },
  { handle: 'Anonymous', score: 87, date: '2026-05-22', anon: true },
  { handle: 'sonnet_dev', score: 85, date: '2026-05-15', anon: false },
  { handle: 'loop_breaker', score: 83, date: '2026-05-23', anon: false },
  { handle: 'tooluse_tia', score: 81, date: '2026-05-11', anon: false },
  { handle: 'ragnar', score: 78, date: '2026-05-17', anon: false },
  { handle: 'cache_control', score: 74, date: '2026-05-16', anon: false },
]

// Best timed score on the current bank (the leaderboard ranks percent correct).
export function bestTimed(attempts) {
  const timed = attempts.filter((a) => a.mode === 'timed' && isV2(a) && !a.localOnly)
  if (!timed.length) return null
  return timed.reduce((b, a) => (a.score.pct > b.score.pct ? a : b))
}

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function useExamAttempts() {
  const { user } = useAuth()
  const [attempts, setAttempts] = useState([])
  // An in-progress attempt from the old bank can't be finished any more.
  const [active, setActive] = useState(() => {
    const a = loadActive()
    return a && isV2(a) ? a : null
  })
  const activeRef = useRef(active)
  const [posted, setPosted] = useState(() => loadPosted())
  // Real Firestore leaderboard (Part B). Null while loading; falls back to SEED_LEADERBOARD.
  const [leaderboard, setLeaderboard] = useState(null)
  // Attempts kept only in memory (preview builds, signed in): they are not
  // written to Firestore, so merge them in here.
  const [sessionOnly, setSessionOnly] = useState([])

  // subscribe to completed attempts (local or Firestore)
  useEffect(() => {
    const unsub = subscribeToAttempts(user, (rows) => setAttempts(rows.map(normalizeAttempt)))
    return unsub
  }, [user])

  // subscribe to real leaderboard from Firestore
  useEffect(() => {
    const ref = collection(db, 'leaderboard')
    const q = query(ref, orderBy('bestScore', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data()
        return {
          handle: data.anonymous ? 'Anonymous' : (data.displayName || 'Anonymous'),
          score: data.bestScore,
          anon: data.anonymous,
          date: data.updatedAt?.toDate?.().toISOString().slice(0, 10) || todayISO(),
          isYou: user?.uid === d.id,
        }
      })
      setLeaderboard(rows.length > 0 ? rows : SEED_LEADERBOARD)
    }, () => {
      // on error (e.g. offline), fall back to seed
      setLeaderboard(SEED_LEADERBOARD)
    })
    return unsub
  }, [user])

  // keep activeRef in sync with active state (avoids state-setter side-effects)
  useEffect(() => {
    activeRef.current = active
  }, [active])

  // persist the active attempt on every change (resume-after-refresh)
  useEffect(() => {
    if (active) saveActive(active)
    else clearActive()
  }, [active])

  const discardActive = useCallback(() => setActive(null), [])

  // Single-answer: choosing replaces the answer (and, in practice, locks it and
  // shows feedback). Multi-response: toggles, never more than `select` options;
  // in practice the answer locks when the learner presses Check.
  const select = useCallback((i, pos) => {
    setActive((a) => {
      if (!a || a.submitted) return a
      const inst = a.instances[i]
      const checked = a.checked || {}
      if (a.mode === 'practice' && checked[i]) return a
      const cur = normalizeSelection(a.answers[i])
      let next
      if ((inst.select || 1) <= 1) next = [pos]
      else if (cur.includes(pos)) next = cur.filter((p) => p !== pos)
      else if (cur.length >= inst.select) return a
      else next = normalizeSelection([...cur, pos])
      const answers = { ...a.answers }
      if (next.length) answers[i] = next
      else delete answers[i]
      const lock = a.mode === 'practice' && (inst.select || 1) <= 1
      return { ...a, answers, checked: lock ? { ...checked, [i]: true } : checked }
    })
  }, [])

  const check = useCallback((i) => {
    setActive((a) => {
      if (!a || a.mode !== 'practice') return a
      const inst = a.instances[i]
      if (normalizeSelection(a.answers[i]).length !== (inst.select || 1)) return a
      return { ...a, checked: { ...(a.checked || {}), [i]: true } }
    })
  }, [])

  const flag = useCallback((i) => {
    setActive((a) => (a ? { ...a, flags: { ...a.flags, [i]: !a.flags[i] } } : a))
  }, [])

  // startAttempt: practice and preview builds run client-side; timed goes through the server
  const startAttempt = useCallback(async (mode, paperId = 'p1') => {
    if (activeRef.current) return // don't overwrite an in-progress attempt
    const base = {
      mode,
      bankVersion: BANK_VERSION,
      paperId,
      createdAt: Date.now(),
      durationMs: mode === 'timed' ? DURATION_MIN * 60 * 1000 : null,
      answers: {},
      flags: {},
      checked: {},
      submitted: false,
    }
    const fromSet = (set) => ({
      paperTitle: set.paper.title,
      scenarios: set.scenarios,
      instances: set.questions,
    })
    try {
      if (EXAM_SOURCE === 'bundled') {
        const set = practiceSet(await loadBundledBank(), paperId)
        setActive({
          ...base,
          ...fromSet(set),
          id: `a${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          localOnly: mode === 'timed', // preview builds score timed runs locally
        })
        return
      }
      if (mode === 'practice') {
        const { data } = await getPracticeExamFn({ paperId })
        setActive({ ...base, ...fromSet(data), id: `a${Date.now()}_${Math.random().toString(36).slice(2, 7)}` })
        return
      }
      // timed: the server returns a session and questions without the answer key
      const { data } = await startExamFn({ mode: 'timed', paperId })
      setActive({ ...base, ...fromSet(data), id: data.sessionId, sessionId: data.sessionId })
    } catch (err) {
      console.error('starting the exam failed', err)
      throw err
    }
  }, [])

  // submit: client-side scoring when the instances carry the key; otherwise submitExam
  const submit = useCallback(async () => {
    const currentActive = activeRef.current
    if (!currentActive) return null
    const done = { ...currentActive, submitted: true, submittedAt: Date.now() }

    if (currentActive.mode === 'practice' || currentActive.localOnly) {
      setActive(() => null)
      const { score, results } = scoreInstances(currentActive.instances, currentActive.answers)
      const record = { ...done, score }
      if (currentActive.localOnly) {
        record.review = results.map((r, i) => ({
          ...r,
          why: currentActive.instances[i].opts.map((o) => o.why),
          explanation: currentActive.instances[i].explanation,
          docsNote: currentActive.instances[i].docsNote,
        }))
      }
      if (user && !currentActive.localOnly) await addRemoteAttempt(user, record)
      else if (user) setSessionOnly((prev) => [record, ...prev])
      else {
        addLocalAttempt(record)
        setAttempts((prev) => [record, ...prev.filter((a) => a.id !== record.id)])
      }
      return record
    }

    try {
      const { data } = await submitExamFn({
        sessionId: currentActive.sessionId,
        answers: currentActive.answers,
      })
      setActive(() => null)
      // data = { score: { scaled, pct, pass, perDomain, ... }, review: [...] }
      const record = { ...done, score: data.score, review: data.review }
      // The server already saved the attempt for signed-in users.
      setAttempts((prev) => [record, ...prev])
      return record
    } catch (err) {
      console.error('submitExam failed', err)
      throw err
    }
  }, [user])

  const postToLeaderboard = useCallback(async (handle, anon) => {
    if (!user) return
    try {
      await postToLeaderboardFn({ displayName: handle || user.displayName || '', anonymous: anon })
      // leaderboard subscription will update automatically via onSnapshot
    } catch (err) {
      console.error('postToLeaderboard failed', err)
      throw err
    }
  }, [user])

  const unpost = useCallback(() => {
    clearPosted()
    setPosted(null)
    // Note: removing from Firestore leaderboard requires a delete callable (Part B follow-up)
    // For now, the local posted state is cleared; the Firestore entry persists until manually removed.
  }, [])

  return {
    attempts: sessionOnly.length ? [...sessionOnly, ...attempts] : attempts,
    active,
    posted,
    leaderboard: leaderboard ?? SEED_LEADERBOARD,
    startAttempt,
    discardActive,
    select,
    check,
    flag,
    submit,
    postToLeaderboard,
    unpost,
  }
}
