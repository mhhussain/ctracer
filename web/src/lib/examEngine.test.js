// @vitest-environment node
// web/src/lib/examEngine.test.js — the shared engine, the exam registry and the generated copies.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { BANKS } from '../../../data/exams/banks.mjs'
import { buildOutputs } from '../../../data/exams/export.mjs'
import { checkPaper } from '../../../data/exams/validate.mjs'
import { practiceSet, scoreInstances, normalizeSelection, getBlueprint, EXAMS, examIdOf } from './examEngine'
import { isAnswered, normalizeAttempt, scoreLabel, attemptsForExam, passTrend } from './attemptModel'
import { PAPERS_BY_EXAM } from '../data/papers.generated'

const CCAR_F = getBlueprint('ccar-f')
const CCAR_P = getBlueprint('ccar-p')
const BANK = BANKS['ccar-f']
const keyOf = (q) => q.opts.map((o, k) => (o.correct ? k : -1)).filter((k) => k >= 0)

// A structurally valid CCAR-P paper: standalone items (no scenarios), the blueprint's domain counts,
// 15 multiple-response items (select 2 or 3, five options each).
function fakeCcarPPaper() {
  const pid = 'ccar-p-p1'
  const tasksOf = (num) => Object.keys(CCAR_P.taskStatements).filter((t) => t.startsWith(`${num}.`))
  const questions = []
  for (const d of CCAR_P.domains) {
    const ts = tasksOf(d.num)
    for (let k = 0; k < d.perPaper; k++) {
      const n = questions.length + 1
      let select = 1
      if (k === 0) select = d.num <= 3 ? 3 : 2
      else if (k === 1 || (d.id === 'd3' && k === 2)) select = 2
      questions.push({
        id: `${pid}-q${String(n).padStart(2, '0')}`, paperId: pid,
        domain: d.id, task: ts[k % ts.length], difficulty: 'core',
        type: select > 1 ? 'multi' : 'single', select,
        situation: 'A short case with the constraint that decides it.',
        prompt: select === 3 ? 'Which three? (Choose three.)' : select === 2 ? 'Which two? (Choose two.)' : 'Which one?',
        options: Array.from({ length: select > 1 ? 5 : 4 }, (_, i) => ({ text: `option ${i}`, why: 'because' })),
        correct: Array.from({ length: select }, (_, i) => i),
        explanation: 'why it is so',
      })
    }
  }
  return { mod: { paper: { id: pid, title: 'Mock exam 1' }, scenarios: [], questions } }
}

describe('exam engine', () => {
  it('scores a perfect paper at 1000 and an empty one at 0', () => {
    const set = practiceSet(BANK, 'p5')
    const perfect = {}
    set.questions.forEach((q, i) => { perfect[i] = keyOf(q) })
    expect(scoreInstances(CCAR_F, set.questions, perfect).score).toMatchObject({ correct: 60, scaled: 1000, pass: true })
    expect(scoreInstances(CCAR_F, set.questions, {}).score).toMatchObject({ correct: 0, scaled: 0, pass: false })
  })

  it('weights domains by the blueprint: all of CCAR-F D1 alone is 270', () => {
    const set = practiceSet(BANK, 'p1')
    const ans = {}
    set.questions.forEach((q, i) => { if (q.domain === 'd1') ans[i] = keyOf(q) })
    const { score } = scoreInstances(CCAR_F, set.questions, ans)
    expect(score.scaled).toBe(270)
    expect(score.points.d1).toBe(270)
    expect(Object.keys(score.perDomain)).toEqual(['d1', 'd2', 'd3', 'd4', 'd5'])
  })

  it('scores a CCAR-P paper over its seven domains, with standalone items', () => {
    const { mod } = fakeCcarPPaper()
    const set = practiceSet([mod], 'ccar-p-p1')
    expect(set.scenarios).toEqual([])
    expect(set.questions.every((q) => q.scenarioId === null)).toBe(true)
    const perfect = {}
    set.questions.forEach((q, i) => { perfect[i] = keyOf(q) })
    const { score } = scoreInstances(CCAR_P, set.questions, perfect)
    expect(score).toMatchObject({ correct: 70, total: 70, scaled: 1000, pass: true })
    expect(Object.keys(score.perDomain)).toHaveLength(7)
    const d3Only = {}
    set.questions.forEach((q, i) => { if (q.domain === 'd3') d3Only[i] = keyOf(q) })
    expect(scoreInstances(CCAR_P, set.questions, d3Only).score.scaled).toBe(210)
  })

  it('normalizes selections', () => {
    expect(normalizeSelection(2)).toEqual([2])
    expect(normalizeSelection([3, 1, 3])).toEqual([1, 3])
    expect(normalizeSelection(undefined)).toEqual([])
  })
})

describe('exam registry and validator', () => {
  it('lists CCAR-F first, then CCAR-P, then later exams, with consistent blueprints', () => {
    expect(EXAMS.map((b) => b.examId).slice(0, 2)).toEqual(['ccar-f', 'ccar-p'])
    for (const b of EXAMS) {
      expect(b.domains.reduce((s, d) => s + d.perPaper, 0)).toBe(b.items)
      expect(b.domains.reduce((s, d) => s + d.weight, 0)).toBe(100)
      expect(b.pass).toBe(720)
    }
    expect(CCAR_P.items).toBe(70)
    expect(CCAR_P.domains.map((d) => d.perPaper)).toEqual([13, 9, 15, 12, 11, 5, 5])
    expect(() => getBlueprint('nope')).toThrow()
  })

  it('accepts a standalone CCAR-P paper with select-2 and select-3 items', () => {
    const { mod } = fakeCcarPPaper()
    const r = checkPaper(CCAR_P, mod, 'ccar-p-p1')
    expect(r.errors).toEqual([])
    const multi = mod.questions.filter((q) => q.type === 'multi')
    expect(multi).toHaveLength(15)
    expect(new Set(multi.map((q) => q.select))).toEqual(new Set([2, 3]))
    expect(r.summary).toMatch(/d1:13 d2:9 d3:15 d4:12 d5:11 d6:5 d7:5/)
  })

  it('rejects scenarios and scenarioIds on a CCAR-P paper', () => {
    const { mod } = fakeCcarPPaper()
    const withId = structuredClone(mod)
    withId.questions[4].scenarioId = 'ccar-p-p1-s1'
    expect(checkPaper(CCAR_P, withId, 'ccar-p-p1').errors.join()).toMatch(/standalone: remove scenarioId/)
    const withScen = structuredClone(mod)
    withScen.scenarios = [{ id: 'ccar-p-p1-s1', title: 'Case', setup: Array(40).fill('word').join(' '), systems: ['x'], constraints: ['y'] }]
    expect(checkPaper(CCAR_P, withScen, 'ccar-p-p1').errors.join()).toMatch(/scenarios must be \[\]/)
  })

  it('takes the per-domain counts from the blueprint', () => {
    const { mod } = fakeCcarPPaper()
    const moved = structuredClone(mod)
    Object.assign(moved.questions[12], { domain: 'd2', task: '2.1' }) // last d1 item becomes a d2 item
    const errs = checkPaper(CCAR_P, moved, 'ccar-p-p1').errors.join()
    expect(errs).toMatch(/domain d1 has 12 items; the blueprint wants 13/)
    expect(errs).toMatch(/domain d2 has 10 items; the blueprint wants 9/)
  })

  it('checks item shape: task in domain, option count, key length', () => {
    const { mod } = fakeCcarPPaper()
    const wrongTask = structuredClone(mod)
    wrongTask.questions[0].task = '7.1' // a d7 task on a d1 item
    expect(checkPaper(CCAR_P, wrongTask, 'ccar-p-p1').errors.join()).toMatch(/does not belong/)
    const fourOpts = structuredClone(mod)
    fourOpts.questions[0].options.pop() // a select-3 item needs five options
    expect(checkPaper(CCAR_P, fourOpts, 'ccar-p-p1').errors.join()).toMatch(/needs 5 options/)
    const shortKey = structuredClone(mod)
    shortKey.questions[0].correct = [0, 1] // select 3
    expect(checkPaper(CCAR_P, shortKey, 'ccar-p-p1').errors.join()).toMatch(/length must equal select/)
  })

  it('still requires contiguous scenarios on CCAR-F', () => {
    const split = structuredClone(BANK[0])
    const last = split.questions.length - 1
    split.questions[last].scenarioId = split.scenarios[0].id // s1 again after s4
    expect(checkPaper(CCAR_F, split, 'p1').errors.join()).toMatch(/contiguous/)
    const loose = structuredClone(BANK[0])
    delete loose.questions[0].scenarioId
    expect(checkPaper(CCAR_F, loose, 'p1').errors.join()).toMatch(/scenarioId required/)
  })

  it('CCAR-F papers still validate and keep their ids', () => {
    const seen = new Set()
    BANK.forEach((p, i) => expect(checkPaper(CCAR_F, p, `p${i + 1}`, seen).errors).toEqual([]))
    expect(PAPERS_BY_EXAM['ccar-f'].map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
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

  it('attempts without an examId belong to CCAR-F', () => {
    const rows = [{ id: 'a' }, { id: 'b', examId: 'ccar-f' }, { id: 'c', examId: 'ccar-p' }]
    expect(examIdOf(rows[0])).toBe('ccar-f')
    expect(attemptsForExam(rows, 'ccar-f').map((a) => a.id)).toEqual(['a', 'b'])
    expect(attemptsForExam(rows, 'ccar-p').map((a) => a.id)).toEqual(['c'])
    expect(passTrend(720)).toBe(72)
  })
})

describe('generated bank copies', () => {
  it('functions/exams and papers.generated.js match data/exams (run node data/exams/export.mjs)', () => {
    for (const [rel, body] of Object.entries(buildOutputs())) {
      const cur = readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8')
      expect(cur, rel).toBe(body)
    }
  })
})
