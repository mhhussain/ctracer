// web/src/components/practice/ResultsReview.test.jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ResultsReview from './ResultsReview'
import { normalizeAttempt } from '../../lib/attemptModel'

const noop = () => {}
const props = { posted: null, onPost: noop, onRetake: noop, onHome: noop, onLeaderboard: noop }

const perDomain = {
  d1: { correct: 1, total: 1 }, d2: { correct: 0, total: 1 },
  d3: { correct: 0, total: 0 }, d4: { correct: 0, total: 0 }, d5: { correct: 0, total: 0 },
}

// A v2 timed attempt right after submitExam: sanitized instances + server review.
function v2TimedAttempt() {
  return {
    mode: 'timed', bankVersion: 2, paperId: 'p1', paperTitle: 'Mock exam 1',
    scenarios: [{ id: 'p1-s1', title: 'Support agent' }],
    score: {
      bankVersion: 2, correct: 1, total: 2, pct: 50, scaled: 270, pass: false, perDomain,
      points: { d1: 270, d2: 0, d3: 0, d4: 0, d5: 0 }, perScenario: { 'p1-s1': { correct: 1, total: 2 } },
    },
    answers: { 0: [1], 1: [0, 2] },
    flags: { 1: true },
    instances: [
      { qid: 'p1-q01', scenarioId: 'p1-s1', domain: 'd1', task: '1.1', type: 'single', select: 1,
        situation: 'Situation one.', prompt: 'Prompt one?', opts: [{ text: 'A1' }, { text: 'B1' }, { text: 'C1' }, { text: 'D1' }] },
      { qid: 'p1-q02', scenarioId: 'p1-s1', domain: 'd2', task: '2.2', type: 'multi', select: 2,
        situation: 'Situation two.', prompt: 'Prompt two? Choose two.', opts: ['A2', 'B2', 'C2', 'D2', 'E2'].map((text) => ({ text })) },
    ],
    review: [
      { idx: 0, selected: [1], correct: [1], isCorrect: true, why: ['w', 'Right because.', 'w', 'w'], explanation: 'Because one.', docsNote: null },
      { idx: 1, selected: [0, 2], correct: [0, 3], isCorrect: false, why: ['a', 'b', 'Wrong because.', 'd', 'e'], explanation: 'Because two.', docsNote: 'Docs differ.' },
    ],
  }
}

describe('ResultsReview: v2 scenario attempts', () => {
  it('shows the scaled score, scenario context, per-option rationale and docs notes', () => {
    render(<ResultsReview attempt={v2TimedAttempt()} {...props} />)
    expect(screen.getByText('270')).toBeInTheDocument()
    expect(screen.getByText(/scaled score of 270 out of 1000/)).toBeInTheDocument()
    expect(screen.getByText('Situation two.')).toBeInTheDocument()
    expect(screen.getByText('Wrong because.')).toBeInTheDocument()
    expect(screen.getByText('Docs differ.')).toBeInTheDocument()
    expect(screen.getByText('✓ Correct')).toBeInTheDocument()
    expect(screen.getByText('✕ Incorrect')).toBeInTheDocument()
    expect(screen.getByText('Post to leaderboard →')).toBeInTheDocument()
  })

  it('filters to flagged questions', async () => {
    const u = userEvent.setup()
    render(<ResultsReview attempt={v2TimedAttempt()} {...props} />)
    await u.click(screen.getByRole('button', { name: 'Flagged' }))
    expect(screen.queryByText('Prompt one?')).not.toBeInTheDocument()
    expect(screen.getByText('Prompt two? Choose two.')).toBeInTheDocument()
  })

  it('hides leaderboard posting for preview runs scored in the browser', () => {
    render(<ResultsReview attempt={{ ...v2TimedAttempt(), localOnly: true }} {...props} />)
    expect(screen.queryByText('Post to leaderboard →')).not.toBeInTheDocument()
  })
})

describe('ResultsReview: attempts from the old bank', () => {
  it('renders an old practice attempt with remapped domains', () => {
    const old = normalizeAttempt({
      mode: 'practice',
      score: { correct: 1, total: 1, pct: 100, pass: true, perDomain: { d1: { correct: 0, total: 0 }, d2: { correct: 1, total: 1 }, d3: { correct: 0, total: 0 }, d4: { correct: 0, total: 0 }, d5: { correct: 0, total: 0 } } },
      answers: { 0: 0 },
      instances: [{ qid: 'x', domain: 'd2', stem: 'Old stem?', opts: [{ text: 'Yes', correct: true }, { text: 'No', correct: false }], explanation: 'Old because.' }],
    })
    expect(old.instances[0].domain).toBe('d3') // old d2 was Claude Code, now d3
    render(<ResultsReview attempt={old} {...props} />)
    expect(screen.getByText('Old stem?')).toBeInTheDocument()
    expect(screen.getByText('✓ Correct')).toBeInTheDocument()
    expect(screen.getByText(/old question bank/)).toBeInTheDocument()
  })

  it('degrades gracefully for a history attempt that has no instances/review', () => {
    render(<ResultsReview attempt={{ mode: 'timed', score: { correct: 1, total: 2, pct: 50, pass: false, perDomain } }} {...props} />)
    expect(screen.getByText('Not yet, keep going')).toBeInTheDocument()
    expect(screen.getByText(/Question breakdown unavailable/i)).toBeInTheDocument()
  })
})

describe('ResultsReview: a CCAR-P attempt', () => {
  it('reads domains and task titles from the attempt exam, with no scenario section', () => {
    const perDomainP = Object.fromEntries(['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'].map((d) => [d, { correct: 0, total: 0 }]))
    perDomainP.d6 = { correct: 1, total: 1 }
    const attempt = {
      mode: 'practice', bankVersion: 2, examId: 'ccar-p', paperId: 'ccar-p-p1', paperTitle: 'Mock exam 1',
      scenarios: [],
      score: {
        bankVersion: 2, correct: 1, total: 1, pct: 100, scaled: 70, pass: false, perDomain: perDomainP,
        points: { d1: 0, d2: 0, d3: 0, d4: 0, d5: 0, d6: 70, d7: 0 }, perScenario: {},
      },
      answers: { 0: [1] }, flags: {},
      instances: [
        { qid: 'ccar-p-p1-q01', scenarioId: null, domain: 'd6', task: '6.2', type: 'single', select: 1,
          situation: 'Standalone case.', prompt: 'Which record?', explanation: 'Because.',
          opts: [0, 1, 2, 3].map((i) => ({ text: `O${i}`, why: `W${i}`, correct: i === 1 })) },
      ],
    }
    render(<ResultsReview attempt={attempt} {...props} />)
    expect(document.querySelectorAll('.pe-points tbody tr')).toHaveLength(8) // 7 domains + total
    expect(screen.getByText(/Task 6\.2 · Architecture decision records/)).toBeInTheDocument()
    expect(screen.queryByText(/^Scenario:/)).not.toBeInTheDocument()
    expect(screen.getByText('Standalone case.')).toBeInTheDocument()
  })
})
