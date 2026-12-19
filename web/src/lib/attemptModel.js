// web/src/lib/attemptModel.js
// Helpers that let the UI treat v2 (scenario bank) attempts and attempts saved
// from the old 60-question bank the same way, and sort attempts by exam.
import { BANK_VERSION, normalizeSelection, examIdOf } from './examEngine'

export { examIdOf }

// Attempts of one exam. Attempts saved before the multi-exam layout carry no examId:
// they (and every old-bank attempt) belong to CCAR-F.
export function attemptsForExam(attempts, examId) {
  return (attempts ?? []).filter((a) => examIdOf(a) === examId)
}

// The old bank used a different domain order: d2 Claude Code, d3 Prompt, d4 Tools.
export const LEGACY_DOMAIN_MAP = { d1: 'd1', d2: 'd3', d3: 'd4', d4: 'd2', d5: 'd5' }

export function isV2(a) {
  return a?.bankVersion === BANK_VERSION || a?.score?.bankVersion === BANK_VERSION
}

export function normalizeAttempt(a) {
  if (!a || isV2(a) || a.legacy) return a
  const perDomain = {}
  for (const [k, v] of Object.entries(a.score?.perDomain || {})) perDomain[LEGACY_DOMAIN_MAP[k] || k] = v
  return {
    ...a,
    legacy: true,
    score: a.score ? { ...a.score, perDomain } : a.score,
    instances: a.instances?.map((inst) => ({ ...inst, domain: LEGACY_DOMAIN_MAP[inst.domain] || inst.domain })),
  }
}

// Headline number: scaled score for v2, percent for old attempts.
export function scoreLabel(a) {
  if (!a?.score) return '—'
  return isV2(a) ? `${a.score.scaled}` : `${a.score.pct}%`
}

// 0-100 value for trend lines (scaled / 10 lines up with the 72% pass line).
export function trendValue(a) {
  if (!a?.score) return 0
  return isV2(a) ? Math.round(a.score.scaled / 10) : a.score.pct
}

// The pass mark on the 0-100 trend scale (720 / 1000 -> 72).
export function passTrend(passScaled) {
  return Math.round(passScaled / 10)
}

export function isAnswered(inst, sel) {
  const n = normalizeSelection(sel).length
  return inst?.select > 1 ? n === inst.select : n > 0
}

// One row per question for the results review, whatever the attempt's shape.
export function reviewRows(attempt) {
  const instances = attempt.instances ?? []
  return instances.map((inst, i) => {
    const rev = attempt.review?.[i]
    let selected = normalizeSelection(attempt.answers?.[i])
    let correct
    let why = inst.opts.map((o) => o.why ?? null)
    let explanation = inst.explanation ?? null
    let docsNote = inst.docsNote ?? null
    if (rev) {
      // server-scored timed attempt (v2 or legacy shape)
      if (Array.isArray(rev.correct)) {
        correct = rev.correct
        selected = normalizeSelection(rev.selected)
      } else {
        correct = rev.correctDisplayPos == null ? [] : [rev.correctDisplayPos]
        selected = normalizeSelection(rev.selectedPos)
      }
      if (rev.why) why = rev.why
      explanation = rev.explanation ?? explanation
      docsNote = rev.docsNote ?? docsNote
    } else {
      correct = inst.opts.map((o, k) => (o.correct ? k : -1)).filter((k) => k >= 0)
    }
    const isCorrect = selected.length === correct.length && correct.every((c) => selected.includes(c))
    return {
      i, inst, selected, correct, why, explanation, docsNote, isCorrect,
      skipped: selected.length === 0,
      prompt: inst.prompt ?? inst.stem,
      situation: inst.situation ?? null,
      flagged: !!attempt.flags?.[i],
    }
  })
}
