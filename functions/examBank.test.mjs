import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadBank, buildPracticeExam, buildTimedSession, scoreTimedSession, cleanAnswers, DEFAULT_PAPER } from './examBank.js'

const bank = loadBank()

test('bank.json holds five 60-question papers', () => {
  assert.equal(bank.length, 5)
  for (const p of bank) assert.equal(p.questions.length, 60)
})

test('timed session leaks no answer key or rationale', () => {
  const { paperId, qids, sanitized } = buildTimedSession(bank, 'p2')
  assert.equal(paperId, 'p2')
  assert.equal(qids.length, 60)
  assert.equal(sanitized.scenarios.length, 4)
  const json = JSON.stringify(sanitized)
  assert.equal(/"correct"|"why"|"explanation"|"docsNote"/.test(json), false)
})

test('defaults to the first paper and rejects unknown papers', () => {
  assert.equal(buildTimedSession(bank, undefined).paperId, DEFAULT_PAPER)
  assert.throws(() => buildTimedSession(bank, 'p9'))
})

test('scoring: all keys correct gives 1000 and a pass; multi-select is all-or-nothing', () => {
  const session = buildTimedSession(bank, 'p1')
  const qs = bank[0].questions
  const all = {}
  qs.forEach((q, i) => { all[i] = q.correct })
  const full = scoreTimedSession(bank, session, all)
  assert.equal(full.score.correct, 60)
  assert.equal(full.score.scaled, 1000)
  assert.equal(full.score.pass, true)

  const multiIdx = qs.findIndex((q) => q.type === 'multi')
  const partial = { ...all, [multiIdx]: [qs[multiIdx].correct[0]] }
  const res = scoreTimedSession(bank, session, partial)
  assert.equal(res.score.correct, 59)
  assert.equal(res.review[multiIdx].isCorrect, false)
  assert.equal(typeof res.review[multiIdx].explanation, 'string')
})

test('empty submission scores zero and fails', () => {
  const session = buildTimedSession(bank, 'p3')
  const { score } = scoreTimedSession(bank, session, {})
  assert.equal(score.scaled, 0)
  assert.equal(score.pass, false)
})

test('practice exam carries the key and rationale', () => {
  const set = buildPracticeExam(bank, 'p4')
  for (const q of set.questions) {
    assert.equal(q.opts.filter((o) => o.correct).length, q.select)
    assert.ok(q.explanation)
  }
})

test('cleanAnswers drops out-of-range indexes and normalises', () => {
  assert.deepEqual(cleanAnswers({ 0: 2, 1: [3, 1, 1], 99: 0, x: 1, 2: [] }, 60), { 0: [2], 1: [1, 3] })
})
