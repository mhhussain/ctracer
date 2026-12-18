// @vitest-environment node
// web/src/lib/examEngine.test.js — the shared v2 engine and the generated copies.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { BANK } from '../../../data/v2/bank.mjs'
import { practiceSet, scoreInstances, normalizeSelection } from './examEngine'
import { buildOutputs } from '../../../data/v2/export.mjs'
import { isAnswered, normalizeAttempt, scoreLabel } from './attemptModel'

describe('exam engine', () => {
  it('scores a perfect paper at 1000 and an empty one at 0', () => {
    const set = practiceSet(BANK, 'p5')
    const perfect = {}
    set.questions.forEach((q, i) => { perfect[i] = q.opts.map((o, k) => (o.correct ? k : -1)).filter((k) => k >= 0) })
    expect(scoreInstances(set.questions, perfect).score).toMatchObject({ correct: 60, scaled: 1000, pass: true })
    expect(scoreInstances(set.questions, {}).score).toMatchObject({ correct: 0, scaled: 0, pass: false })
  })

  it('weights domains: all of D1 alone is 270', () => {
    const set = practiceSet(BANK, 'p1')
    const ans = {}
    set.questions.forEach((q, i) => {
      if (q.domain === 'd1') ans[i] = q.opts.map((o, k) => (o.correct ? k : -1)).filter((k) => k >= 0)
    })
    const { score } = scoreInstances(set.questions, ans)
    expect(score.scaled).toBe(270)
    expect(score.points.d1).toBe(270)
  })

  it('normalizes selections', () => {
    expect(normalizeSelection(2)).toEqual([2])
    expect(normalizeSelection([3, 1, 3])).toEqual([1, 3])
    expect(normalizeSelection(undefined)).toEqual([])
  })
})

describe('attempt model', () => {
  it('counts a multi-response item as answered only with every pick made', () => {
    expect(isAnswered({ select: 2 }, [1])).toBe(false)
    expect(isAnswered({ select: 2 }, [1, 4])).toBe(true)
    expect(isAnswered({ select: 1 }, 0)).toBe(true)
  })

  it('labels old attempts by percent and remaps their domains', () => {
    const old = normalizeAttempt({ mode: 'timed', score: { pct: 80, pass: true, perDomain: { d4: { correct: 3, total: 4 } } } })
    expect(old.legacy).toBe(true)
    expect(old.score.perDomain.d2).toEqual({ correct: 3, total: 4 })
    expect(scoreLabel(old)).toBe('80%')
  })
})

describe('generated bank copies', () => {
  it('functions/v2 and papers.generated.js match data/v2 (run node data/v2/export.mjs)', () => {
    for (const [rel, body] of Object.entries(buildOutputs())) {
      const cur = readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8')
      expect(cur, rel).toBe(body)
    }
  })
})
