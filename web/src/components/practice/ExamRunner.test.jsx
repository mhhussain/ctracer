// web/src/components/practice/ExamRunner.test.jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import ExamRunner from './ExamRunner'

const noop = () => {}
const handlers = {
  onSelect: noop, onCheck: noop, onFlag: noop, onNav: noop, onPrev: noop, onNext: noop, onSubmit: noop, onExit: noop,
}

// A CCAR-P practice attempt: standalone items, no scenarios, a choose-three item.
function ccarPAttempt() {
  const opts = (n, key) => Array.from({ length: n }, (_, i) => ({ text: `Option ${i}`, why: `Why ${i}`, correct: key.includes(i) }))
  return {
    mode: 'practice', bankVersion: 2, examId: 'ccar-p', paperId: 'ccar-p-p1', paperTitle: 'Mock exam 1',
    scenarios: [], answers: {}, flags: {}, checked: {},
    instances: [
      { qid: 'ccar-p-p1-q01', scenarioId: null, domain: 'd7', task: '7.3', type: 'multi', select: 3,
        situation: 'A standalone case.', prompt: 'Which controls apply? (Choose three.)', opts: opts(5, [0, 2, 4]), explanation: 'E' },
      { qid: 'ccar-p-p1-q02', scenarioId: null, domain: 'd6', task: '6.2', type: 'single', select: 1,
        situation: 'Another case.', prompt: 'Which record?', opts: opts(4, [1]), explanation: 'E' },
    ],
  }
}

describe('ExamRunner with standalone (CCAR-P) items', () => {
  it('hides the scenario panel and shows the item situation, its domain and task from CCAR-P', () => {
    render(<ExamRunner attempt={ccarPAttempt()} current={0} secondsLeft={null} {...handlers} />)
    expect(document.querySelector('.pe-scen')).toBeNull()
    expect(screen.getByText('A standalone case.')).toBeInTheDocument()
    expect(screen.getByText(/D7 · /)).toBeInTheDocument()
    expect(screen.getByText(/Task 7\.3 · Accountability for AI-generated code/)).toBeInTheDocument()
    expect(document.querySelector('.pe-q-multi').textContent).toMatch(/Choose three/)
    expect(document.querySelectorAll('.pe-opt')).toHaveLength(5)
    expect(screen.getByText('of 2')).toBeInTheDocument()
  })
})
