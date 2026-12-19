import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  loadBanks, buildPracticeExam, buildTimedSession, scoreTimedSession, cleanAnswers,
  getBlueprint, leaderboardPath, bestTimedPct, DEFAULT_EXAM_ID,
} from './examBank.js'
import { EXAMS } from './exams/registry.js'

const banks = loadBanks()
const ccarF = banks['ccar-f']

test('bank.json is keyed by exam and matches the registry', () => {
  assert.deepEqual(Object.keys(banks).sort(), EXAMS.map((b) => b.examId).sort())
  for (const b of EXAMS) {
    for (const p of banks[b.examId]) {
      assert.equal(p.questions.length, b.items)
      assert.ok(p.paper.id.startsWith(`${b.paperPrefix}p`))
    }
  }
})

test('CCAR-F keeps five 60-question papers with ids p1..p5', () => {
  assert.equal(DEFAULT_EXAM_ID, 'ccar-f')
  assert.deepEqual(ccarF.map((p) => p.paper.id), ['p1', 'p2', 'p3', 'p4', 'p5'])
  for (const p of ccarF) assert.equal(p.questions.length, 60)
})

test('timed session leaks no answer key or rationale and carries the exam and duration', () => {
  const s = buildTimedSession(banks, 'ccar-f', 'p2')
  assert.equal(s.examId, 'ccar-f')
  assert.equal(s.paperId, 'p2')
  assert.equal(s.qids.length, 60)
  assert.equal(s.durationMs, 120 * 60 * 1000)
  assert.equal(s.sanitized.scenarios.length, 4)
  const json = JSON.stringify(s.sanitized)
  assert.equal(/"correct"|"why"|"explanation"|"docsNote"/.test(json), false)
})

test('defaults to CCAR-F and its first paper; rejects unknown exams and papers', () => {
  const s = buildTimedSession(banks, undefined, undefined)
  assert.equal(s.examId, 'ccar-f')
  assert.equal(s.paperId, 'p1')
  assert.throws(() => buildTimedSession(banks, 'ccar-f', 'p9'))
  assert.throws(() => buildTimedSession(banks, 'nope', 'p1'))
  assert.throws(() => buildPracticeExam(banks, 'nope'))
})

test('an exam with no papers yet refuses to start rather than serving another exam', () => {
  for (const b of EXAMS) {
    if (banks[b.examId].length) continue
    assert.throws(() => buildTimedSession(banks, b.examId), /no papers/)
    assert.throws(() => buildPracticeExam(banks, b.examId), /no papers/)
  }
})

test('scoring: all keys correct gives 1000 and a pass; multi-select is all-or-nothing', () => {
  const session = buildTimedSession(banks, 'ccar-f', 'p1')
  const qs = ccarF[0].questions
  const all = {}
  qs.forEach((q, i) => { all[i] = q.correct })
  const full = scoreTimedSession(banks, session, all)
  assert.equal(full.score.correct, 60)
  assert.equal(full.score.scaled, 1000)
  assert.equal(full.score.pass, true)

  const multiIdx = qs.findIndex((q) => q.type === 'multi')
  const partial = { ...all, [multiIdx]: [qs[multiIdx].correct[0]] }
  const res = scoreTimedSession(banks, session, partial)
  assert.equal(res.score.correct, 59)
  assert.equal(res.review[multiIdx].isCorrect, false)
  assert.equal(typeof res.review[multiIdx].explanation, 'string')
})

test('sessions saved before the multi-exam layout (no examId) score as CCAR-F', () => {
  const { paperId, qids } = buildTimedSession(banks, 'ccar-f', 'p4')
  const all = {}
  ccarF[3].questions.forEach((q, i) => { all[i] = q.correct })
  const { score } = scoreTimedSession(banks, { paperId, qids }, all)
  assert.equal(score.scaled, 1000)
  assert.deepEqual(Object.keys(score.perDomain), ['d1', 'd2', 'd3', 'd4', 'd5'])
})

test('empty submission scores zero and fails', () => {
  const session = buildTimedSession(banks, 'ccar-f', 'p3')
  const { score } = scoreTimedSession(banks, session, {})
  assert.equal(score.scaled, 0)
  assert.equal(score.pass, false)
})

test('practice exam carries the key and rationale', () => {
  const set = buildPracticeExam(banks, 'ccar-f', 'p4')
  assert.equal(set.examId, 'ccar-f')
  for (const q of set.questions) {
    assert.equal(q.opts.filter((o) => o.correct).length, q.select)
    assert.ok(q.explanation)
  }
})

test('CCAR-P blueprint: 70 items over 7 domains, 120 minutes', () => {
  const b = getBlueprint('ccar-p')
  assert.equal(b.items, 70)
  assert.equal(b.minutes, 120)
  assert.equal(b.domains.length, 7)
  assert.equal(b.domains.reduce((s, d) => s + d.perPaper, 0), 70)
  assert.equal(b.domains.reduce((s, d) => s + d.weight, 0), 100)
  assert.equal(Object.keys(b.taskStatements).length, 39)
})

test('leaderboard: CCAR-F keeps leaderboard/{uid}, other exams get their own collection', () => {
  assert.deepEqual(leaderboardPath('ccar-f'), ['leaderboard'])
  assert.deepEqual(leaderboardPath(undefined), ['leaderboard'])
  assert.deepEqual(leaderboardPath('ccar-p'), ['leaderboards', 'ccar-p', 'entries'])
  assert.throws(() => leaderboardPath('nope'))
})

test('best timed score is per exam; attempts without examId count as CCAR-F', () => {
  const attempts = [
    { mode: 'timed', score: { pct: 70 } }, // old attempt: CCAR-F
    { mode: 'timed', examId: 'ccar-f', score: { pct: 65 } },
    { mode: 'practice', examId: 'ccar-f', score: { pct: 99 } },
    { mode: 'timed', examId: 'ccar-p', score: { pct: 90 } },
  ]
  assert.equal(bestTimedPct(attempts, 'ccar-f'), 70)
  assert.equal(bestTimedPct(attempts, 'ccar-p'), 90)
  assert.equal(bestTimedPct([], 'ccar-p'), null)
})

test('cleanAnswers drops out-of-range indexes and normalises', () => {
  assert.deepEqual(cleanAnswers({ 0: 2, 1: [3, 1, 1], 99: 0, x: 1, 2: [] }, 60), { 0: [2], 1: [1, 3] })
})

// A CCAR-P paper shaped like the real ones: standalone items (no scenarios), select 2 and 3.
function fakeCcarPBank() {
  const b = getBlueprint('ccar-p')
  const pid = 'ccar-p-p1'
  const questions = []
  for (const d of b.domains) {
    const ts = Object.keys(b.taskStatements).filter((t) => t.startsWith(`${d.num}.`))
    for (let k = 0; k < d.perPaper; k++) {
      const select = k === 0 ? 3 : k === 1 ? 2 : 1
      questions.push({
        id: `${pid}-q${String(questions.length + 1).padStart(2, '0')}`, paperId: pid,
        domain: d.id, task: ts[k % ts.length], difficulty: 'core',
        type: select > 1 ? 'multi' : 'single', select,
        situation: 'case', prompt: 'which?',
        options: Array.from({ length: select > 1 ? 5 : 4 }, (_, i) => ({ text: `o${i}`, why: 'w' })),
        correct: select === 3 ? [1, 2, 4] : select === 2 ? [0, 4] : [3],
        explanation: 'e',
      })
    }
  }
  return { 'ccar-f': ccarF, 'ccar-p': [{ paper: { id: pid, title: 'Mock exam 1' }, scenarios: [], questions }] }
}

test('CCAR-P: standalone items, select-3 scoring and a 70-item session', () => {
  const fake = fakeCcarPBank()
  const s = buildTimedSession(fake, 'ccar-p')
  assert.equal(s.examId, 'ccar-p')
  assert.equal(s.paperId, 'ccar-p-p1')
  assert.equal(s.qids.length, 70)
  assert.deepEqual(s.sanitized.scenarios, [])
  assert.ok(s.sanitized.questions.every((q) => q.scenarioId === null))
  const qs = fake['ccar-p'][0].questions
  const all = {}
  qs.forEach((q, i) => { all[i] = q.correct })
  const full = scoreTimedSession(fake, { examId: 'ccar-p', paperId: s.paperId, qids: s.qids }, cleanAnswers(all, 70))
  assert.equal(full.score.scaled, 1000)
  assert.equal(Object.keys(full.score.perDomain).length, 7)
  assert.deepEqual(full.score.perScenario, {})
  // two of three picks on a select-3 item scores nothing for it
  const partial = scoreTimedSession(fake, { examId: 'ccar-p', paperId: s.paperId, qids: s.qids }, { ...all, 0: [1, 2] })
  assert.equal(partial.score.correct, 69)
  assert.equal(partial.review[0].isCorrect, false)
})
