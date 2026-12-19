// web/src/hooks/useExamStats.js
// Read-only mock exam stats for the dashboard, sidebar and exam-day checklist, for the
// selected exam. Subscribes only to completed attempts (no leaderboard, no active attempt).
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from './useAuth'
import { useExam } from '../exams/ExamContext'
import { subscribeToAttempts } from '../lib/examStorage'
import { isV2, normalizeAttempt, attemptsForExam } from '../lib/attemptModel'
import { DEFAULT_EXAM_ID, getBlueprint } from '../lib/examEngine'
import { PAPERS_BY_EXAM } from '../data/papers.generated'

// Derive stats for one exam's current bank. Attempts of other exams, and attempts saved
// from the old CCAR-F bank (no paper or scaled score), are left out.
export function examStats(attempts, examId = DEFAULT_EXAM_ID) {
  const papers = PAPERS_BY_EXAM[examId] ?? []
  const paperIds = new Set(papers.map((p) => p.id))
  const passScaled = getBlueprint(examId).pass
  const passed = (score) => score?.pass ?? ((score?.scaled ?? 0) >= passScaled)
  const v2 = attemptsForExam(attempts, examId).filter((a) => isV2(a) && a.score)

  const bestByPaper = {}
  for (const a of v2) {
    if (!paperIds.has(a.paperId)) continue
    const cur = bestByPaper[a.paperId]
    if (!cur || a.score.scaled > cur.scaled) {
      bestByPaper[a.paperId] = { scaled: a.score.scaled, pass: passed(a.score), mode: a.mode }
    }
  }

  const best = v2.reduce((b, a) => (!b || a.score.scaled > b.score.scaled ? a : b), null)

  // Accuracy per domain, pooled across every v2 attempt (correct / total).
  const tally = {}
  for (const a of v2) {
    for (const [id, d] of Object.entries(a.score.perDomain ?? {})) {
      if (!d?.total) continue
      tally[id] = tally[id] ?? { correct: 0, total: 0 }
      tally[id].correct += d.correct ?? 0
      tally[id].total += d.total
    }
  }
  const domainAccuracy = Object.fromEntries(
    Object.entries(tally).map(([id, t]) => [id, { ...t, pct: Math.round((t.correct / t.total) * 100) }]),
  )

  const papersSat = Object.keys(bestByPaper).length
  return {
    attempts: v2.length,
    papersSat,
    papersTotal: papers.length,
    // An exam whose mock papers are still being written has nothing to sit yet.
    allPapersSat: papers.length > 0 && papersSat === papers.length,
    bestScaled: best ? best.score.scaled : null,
    bestPassed: best ? passed(best.score) : false,
    passedTimed: v2.some((a) => a.mode === 'timed' && passed(a.score)),
    bestByPaper,
    domainAccuracy,
  }
}

export function useExamStats() {
  const { user } = useAuth()
  const { examId } = useExam()
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const unsub = subscribeToAttempts(user, (rows) => {
      setAttempts((rows ?? []).map(normalizeAttempt))
      setLoading(false)
    })
    return unsub
  }, [user])

  const stats = useMemo(() => examStats(attempts, examId), [attempts, examId])
  return { ...stats, loading }
}
