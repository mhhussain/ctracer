// web/src/screens/PracticeExam.test.jsx
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import PracticeExam from './PracticeExam'
import { AuthProvider } from '../lib/AuthContext'
import { clearExamStorage } from '../lib/examStorage'
import { ExamProvider } from '../exams/ExamContext'

// Mock firebase/auth so AuthProvider doesn't need a real Firebase app.
// onAuthStateChanged calls back with null (signed-out) synchronously.
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth, cb) => { cb(null); return () => {} },
  getAuth: vi.fn(),
}))

// Mock firestore so subscribeToAttempts + the leaderboard subscription don't blow up.
// getFirestore is needed because src/lib/firebase.js calls it at module load.
vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  collection: vi.fn(),
  addDoc: vi.fn(),
  onSnapshot: vi.fn(() => () => {}),
  query: vi.fn(),
  orderBy: vi.fn(),
}))

// Mock functions so firebase.js init (getFunctions + connectFunctionsEmulator)
// and the exam callables don't require a live backend. getPracticeExam returns
// a real paper of the requested exam built by the shared engine.
vi.mock('firebase/functions', async () => {
  const { BANKS } = await import('../../../data/exams/banks.mjs')
  const { practiceSet } = await import('../../../data/exams/engine.mjs')
  return {
    getFunctions: vi.fn(() => ({})),
    connectFunctionsEmulator: vi.fn(),
    httpsCallable: vi.fn(() => vi.fn(async (req) => ({
      data: practiceSet(BANKS[req?.examId || 'ccar-f'], req?.paperId || 'p1'),
    }))),
  }
})

const wrap = (ui, examId = 'ccar-f') => render(
  <AuthProvider><ExamProvider initialExamId={examId}><MemoryRouter>{ui}</MemoryRouter></ExamProvider></AuthProvider>,
)

describe('PracticeExam', () => {
  beforeEach(() => clearExamStorage())

  it('renders the hub with both modes and the five papers', () => {
    wrap(<PracticeExam />)
    expect(screen.getByText('Timed Exam')).toBeInTheDocument()
    expect(screen.getByText('Practice')).toBeInTheDocument()
    for (let n = 1; n <= 5; n++) expect(screen.getByText(`Mock exam ${n}`)).toBeInTheDocument()
  })

  it('gates timed mode behind sign-in when signed out', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />)
    await u.click(screen.getByRole('radio', { name: /Timed Exam/i }))
    expect(screen.getAllByText(/Sign in to start/i).length).toBe(5)
  })

  it('starts a practice paper and shows the scenario with the first question', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />)
    await u.click(screen.getAllByRole('button', { name: /Start practice/i })[1])
    expect(await screen.findByText(/of 60/i)).toBeInTheDocument()
    expect(screen.getByText(/Scenario 1 of 4/)).toBeInTheDocument()
    expect(document.querySelector('.pe-q-situation')).toBeTruthy()
    expect(document.querySelector('.pe-run-paper').textContent).toBe('Mock exam 2')
  })

  it('reveals instant feedback with per-option rationale after answering', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />)
    await u.click(screen.getAllByRole('button', { name: /Start practice/i })[0])
    await screen.findByText(/of 60/i)
    await u.click(document.querySelector('.pe-opt'))
    expect(document.querySelector('.pe-feedback')).toBeTruthy()
    expect(document.querySelectorAll('.pe-opt-why').length).toBe(4)
  })

  it('multi-response questions need the stated number of picks and a Check', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />)
    await u.click(screen.getAllByRole('button', { name: /Start practice/i })[0])
    await screen.findByText(/of 60/i)
    // walk to the first multi-response question
    while (!document.querySelector('.pe-q-multi')) {
      await u.click(screen.getByRole('button', { name: /Skip|Next/ }))
    }
    const need = /Choose three/.test(document.querySelector('.pe-q-multi').textContent) ? 3 : 2
    const opts = document.querySelectorAll('.pe-opt')
    expect(opts.length).toBe(5)
    for (let k = 0; k < need; k++) await u.click(opts[k])
    expect(document.querySelector('.pe-feedback')).toBeNull()
    await u.click(screen.getByRole('button', { name: 'Check answer' }))
    expect(document.querySelector('.pe-feedback')).toBeTruthy()
  })

  it('shows an empty leaderboard banner state and the seeded board', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />)
    await u.click(screen.getAllByRole('button', { name: /Leaderboard/i })[0])
    expect(screen.getByText(/No timed score yet/i)).toBeInTheDocument()
    expect(screen.getByText('agentsmith')).toBeInTheDocument()
  })

  it('shows a coming-soon state for an exam with no mock papers yet, with a way back to CCAR-F', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />, 'ccar-p')
    expect(screen.getByText('Mock papers for this exam are coming')).toBeInTheDocument()
    expect(screen.queryByText('Timed Exam')).not.toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Practise CCAR-F instead' }))
    expect(screen.getByText('Timed Exam')).toBeInTheDocument()
    expect(screen.getByText('Mock exam 1')).toBeInTheDocument()
  })

  it('keeps an unfinished attempt to its own exam', async () => {
    const u = userEvent.setup()
    wrap(<PracticeExam />)
    await u.click(screen.getAllByRole('button', { name: /Start practice/i })[0])
    await screen.findByText(/of 60/i)
    expect(JSON.parse(localStorage.getItem('ctracer_exam_active')).examId).toBe('ccar-f')
  })
})
