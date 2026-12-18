// web/src/hooks/useExamStats.js
// Read-only mock exam stats for the dashboard, sidebar and exam-day checklist.
// Subscribes only to completed attempts (no leaderboard, no active attempt).
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from './useAuth'
import { subscribeToAttempts } from '../lib/examStorage'
import { isV2, normalizeAttempt } from '../lib/attemptModel'
import { PASS_SCALED } from '../lib/examEngine'
import { PAPERS } from '../data/papers.generated'

const PAPER_IDS = new Set(PAPERS.map((p) => p.id))

function passed(score) {
  return score?.pass ?? ((score?.scaled ?? 0) >= PASS_SCALED)
}

// Derive stats for the current (v2) bank. Attempts saved from the old bank
// have no paper or scaled score, so they are left out.
export function examStats(attempts) {
  const v2 = (attempts ?? []).filter((a) => isV2(a) && a.score)

  const bestByPaper = {}
  for (const a of v2) {
    if (!PAPER_IDS.has(a.paperId)) continue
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

  return {
    attempts: v2.length,
    papersSat: Object.keys(bestByPaper).length,
    papersTotal: PAPERS.length,
    allPapersSat: Object.keys(bestByPaper).length === PAPERS.length,
    bestScaled: best ? best.score.scaled : null,
    bestPassed: best ? passed(best.score) : false,
    passedTimed: v2.some((a) => a.mode === 'timed' && passed(a.score)),
    bestByPaper,
    domainAccuracy,
  }
}

export function useExamStats() {
  const { user } = useAuth()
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

  const stats = useMemo(() => examStats(attempts), [attempts])
  return { ...stats, loading }
}
