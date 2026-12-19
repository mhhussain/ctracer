import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Dashboard from './Dashboard'
import { clearProgress } from '../lib/storage'
import { addLocalAttempt, clearExamStorage } from '../lib/examStorage'
import { BANK_VERSION } from '../lib/examEngine'
import { PAPERS_BY_EXAM } from '../data/papers.generated'
import { ExamProvider } from '../exams/ExamContext'

const PAPERS = PAPERS_BY_EXAM['ccar-f']

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

// Signed out, so attempts come from localStorage via examStorage.
function v2Attempt(paperId, scaled, { mode = 'practice', perDomain = {} } = {}) {
  return {
    id: `${paperId}-${scaled}-${mode}`,
    bankVersion: BANK_VERSION,
    mode,
    paperId,
    submitted: true,
    submittedAt: Date.now(),
    score: { bankVersion: BANK_VERSION, scaled, pass: scaled >= 720, perDomain },
  }
}

describe('Dashboard', () => {
  beforeEach(() => {
    clearProgress()
    clearExamStorage()
  })

  it('shows certification name', () => {
    wrap(<Dashboard />)
    expect(screen.getByText(/Claude Certified Architect/i)).toBeInTheDocument()
  })

  it('shows all 5 domain names', () => {
    wrap(<Dashboard />)
    expect(screen.getByText(/Agentic Architecture/i)).toBeInTheDocument()
    expect(screen.getByText(/Claude Code Configuration/i)).toBeInTheDocument()
    expect(screen.getByText(/Prompt Engineering/i)).toBeInTheDocument()
    expect(screen.getByText(/Tool Design/i)).toBeInTheDocument()
    expect(screen.getByText(/Context Management/i)).toBeInTheDocument()
  })

  it('no longer shows the study plan, courses or projects', () => {
    wrap(<Dashboard />)
    expect(screen.queryByText(/What to do today/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Study phase pipeline/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/^Courses$/)).not.toBeInTheDocument()
    expect(screen.queryByText(/^Projects$/)).not.toBeInTheDocument()
  })

  it('shows empty mock state when no exam has been sat', () => {
    wrap(<Dashboard />)
    expect(screen.getByText('No mock yet')).toBeInTheDocument()
    for (const p of PAPERS) expect(screen.getByText(p.title)).toBeInTheDocument()
    expect(screen.getAllByText('Not sat')).toHaveLength(PAPERS.length)
    expect(screen.getByText(`0/${PAPERS.length}`)).toBeInTheDocument()
    expect(screen.getByText(/Sit a mock exam to see how you score/i)).toBeInTheDocument()
  })

  it('shows the pass mark tile', () => {
    wrap(<Dashboard />)
    expect(screen.getByText('Pass mark')).toBeInTheDocument()
    expect(screen.getByText('720')).toBeInTheDocument()
  })

  it('shows best mock score, per-paper bests and domain accuracy from attempts', () => {
    addLocalAttempt(v2Attempt('p1', 610, { perDomain: { d1: { correct: 7, total: 14 } } }))
    addLocalAttempt(v2Attempt('p1', 655, { perDomain: { d1: { correct: 14, total: 14 } } }))
    addLocalAttempt(v2Attempt('p2', 540))
    wrap(<Dashboard />)
    expect(screen.queryByText('No mock yet')).not.toBeInTheDocument()
    expect(screen.getByText('best mock')).toBeInTheDocument()
    expect(screen.getByText('Best 655')).toBeInTheDocument()
    expect(screen.getByText('Best 540')).toBeInTheDocument()
    expect(screen.getAllByText('Not sat')).toHaveLength(PAPERS.length - 2)
    expect(screen.getByText(`2/${PAPERS.length}`)).toBeInTheDocument()
    expect(screen.getByText('3 attempts')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument() // d1: 21 of 28
    expect(screen.queryByText(/Sit a mock exam to see how you score/i)).not.toBeInTheDocument()
  })

  it('links to the study material', () => {
    wrap(<Dashboard />)
    expect(screen.getByRole('button', { name: /Exam Blueprint/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Key Concepts/ })).toBeInTheDocument()
    for (let n = 1; n <= 5; n++) {
      expect(screen.getByRole('button', { name: new RegExp(`D${n} .* deep dive`) })).toBeInTheDocument()
    }
  })

  it('opens the practice exam from the mock exams card', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/practice-exam" element={<div>Practice exam screen</div>} />
        </Routes>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: /Open practice exam/ }))
    expect(screen.getByText('Practice exam screen')).toBeInTheDocument()
  })

  it('opens a domain deep dive from a domain row', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/domain/:id" element={<div>Deep dive screen</div>} />
        </Routes>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: /Context Management & Reliability/ }))
    expect(screen.getByText('Deep dive screen')).toBeInTheDocument()
  })

  it('follows the selected exam: CCAR-P has seven deep dives and its own mock papers', () => {
    render(<ExamProvider initialExamId="ccar-p"><MemoryRouter><Dashboard /></MemoryRouter></ExamProvider>)
    expect(screen.getAllByText(/Claude Certified Architect – Professional/).length).toBeGreaterThan(0)
    for (let n = 1; n <= 7; n++) {
      expect(screen.getByRole('button', { name: new RegExp(`D${n} .* deep dive`) })).toBeInTheDocument()
    }
    expect(screen.queryByText(/Mock papers for CCAR-P are coming/)).not.toBeInTheDocument()
    for (const p of PAPERS_BY_EXAM['ccar-p']) expect(screen.getByText(p.title)).toBeInTheDocument()
  })

  it('ignores CCAR-F attempts when CCAR-P is selected', () => {
    addLocalAttempt(v2Attempt('p1', 800))
    render(<ExamProvider initialExamId="ccar-p"><MemoryRouter><Dashboard /></MemoryRouter></ExamProvider>)
    expect(screen.getByText('No mock yet')).toBeInTheDocument()
  })
})
