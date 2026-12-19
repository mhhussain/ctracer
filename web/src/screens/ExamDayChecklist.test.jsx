import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ExamDayChecklist from './ExamDayChecklist'
import { clearProgress, saveProgress } from '../lib/storage'
import { addLocalAttempt, clearExamStorage } from '../lib/examStorage'
import { BANK_VERSION } from '../lib/examEngine'
import { PAPERS_BY_EXAM } from '../data/papers.generated'
import { ExamProvider } from '../exams/ExamContext'

const PAPERS = PAPERS_BY_EXAM['ccar-f']

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

// Signed out, so attempts come from localStorage via examStorage.
function v2Attempt(paperId, scaled, mode = 'practice') {
  return {
    id: `${paperId}-${scaled}-${mode}`,
    bankVersion: BANK_VERSION,
    mode,
    paperId,
    submitted: true,
    submittedAt: Date.now(),
    score: { bankVersion: BANK_VERSION, scaled, pass: scaled >= 720, perDomain: {} },
  }
}

const satAll = () => PAPERS.forEach((p) => addLocalAttempt(v2Attempt(p.id, 650)))

describe('ExamDayChecklist', () => {
  beforeEach(() => {
    clearProgress()
    clearExamStorage()
  })

  it('renders the exam logistics hero card', () => {
    wrap(<ExamDayChecklist />)
    expect(screen.getByText('Exam logistics')).toBeInTheDocument()
    expect(screen.getByText('120 min')).toBeInTheDocument()
    expect(screen.getByText('60')).toBeInTheDocument()
    expect(screen.getByText('720 / 1000')).toBeInTheDocument()
  })

  it('renders the mock exam checklist items', () => {
    wrap(<ExamDayChecklist />)
    expect(screen.getByText('Sat all 5 mock exams')).toBeInTheDocument()
    expect(screen.getByText('Scored 720 or more on a timed mock')).toBeInTheDocument()
    expect(screen.getByText('Reviewed every missed question in your mock results')).toBeInTheDocument()
    expect(screen.queryByText(/Partner Network courses/)).not.toBeInTheDocument()
    expect(screen.queryByText(/projects built/)).not.toBeInTheDocument()
  })

  it('what to expect follows the exam facts and makes no pass-rate claim', () => {
    wrap(<ExamDayChecklist />)
    expect(screen.getByText(/each sitting uses 4 of the 6 scenario/)).toBeInTheDocument()
    expect(screen.getByText(/multiple response/)).toBeInTheDocument()
    expect(screen.getByText('60 items in 120 minutes')).toBeInTheDocument()
    expect(screen.getByText(/you need 720 to pass/)).toBeInTheDocument()
    expect(screen.getByText(/No reference materials allowed/)).toBeInTheDocument()
    expect(screen.queryByText(/first attempt/)).not.toBeInTheDocument()
  })

  it('shows 0% ready when nothing is done', () => {
    wrap(<ExamDayChecklist />)
    expect(screen.getByText('0%')).toBeInTheDocument()
    expect(screen.getByText('0 / 9 ready')).toBeInTheDocument()
  })

  it('x1 is unchecked until every mock exam has been sat', () => {
    PAPERS.slice(1).forEach((p) => addLocalAttempt(v2Attempt(p.id, 650)))
    wrap(<ExamDayChecklist />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).not.toBeChecked()
  })

  it('x1 is checked when all mock exams have been sat', () => {
    satAll()
    wrap(<ExamDayChecklist />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeChecked()
  })

  it('x2 is unchecked with no timed pass', () => {
    addLocalAttempt(v2Attempt('p1', 690, 'timed'))
    addLocalAttempt(v2Attempt('p2', 800, 'practice'))
    wrap(<ExamDayChecklist />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[1]).not.toBeChecked()
  })

  it('x2 is checked after a timed mock scored 720 or more', () => {
    addLocalAttempt(v2Attempt('p3', 720, 'timed'))
    wrap(<ExamDayChecklist />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[1]).toBeChecked()
  })

  it('old progress with courses and projects no longer ticks x1 or x2', () => {
    saveProgress(null, {
      courses: { c1: true, c2: true, c3: true, c4: true },
      projects: { pr1: 'complete', pr2: 'complete', pr3: 'complete', pr4: 'complete', pr5: 'complete' },
      tasks: {},
      exam_day: {},
    })
    wrap(<ExamDayChecklist />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).not.toBeChecked()
    expect(checkboxes[1]).not.toBeChecked()
  })

  it('manual checklist items can be toggled', async () => {
    wrap(<ExamDayChecklist />)
    // x3 is the third checkbox (index 2), a manual item
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[2]).not.toBeChecked()
    expect(checkboxes[2]).not.toBeDisabled()
    await userEvent.click(checkboxes[2])
    expect(checkboxes[2]).toBeChecked()
  })

  it('x1 and x2 auto-derived checkboxes are disabled', () => {
    wrap(<ExamDayChecklist />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeDisabled()
    expect(checkboxes[1]).toBeDisabled()
  })

  it('shows 100% ready and is-ready class when all items are done', () => {
    satAll()
    addLocalAttempt(v2Attempt('p1', 760, 'timed'))
    const exam_day = { x3: true, x4: true, x5: true, x6: true, x7: true, x8: true, x9: true }
    saveProgress(null, { exam_day, practiceScore: null, examDate: null })

    wrap(<ExamDayChecklist />)
    expect(screen.getByText('100%')).toBeInTheDocument()
    expect(screen.getByText('9 / 9 ready')).toBeInTheDocument()
    // The hero card should have the is-ready class
    const hero = document.querySelector('.exam-hero.is-ready')
    expect(hero).not.toBeNull()
  })

  it('CCAR-P: its own facts, no scenario line, and ticks kept apart from CCAR-F', async () => {
    const { unmount } = render(
      <ExamProvider initialExamId="ccar-p"><MemoryRouter><ExamDayChecklist /></MemoryRouter></ExamProvider>,
    )
    expect(screen.getByText('70 items in 120 minutes')).toBeInTheDocument()
    expect(screen.queryByText(/scenario types/)).not.toBeInTheDocument()
    const boxes = screen.getAllByRole('checkbox')
    expect(boxes[0]).not.toBeChecked() // no papers yet, so "sat all" can't be ticked
    await userEvent.click(boxes[2])
    expect(boxes[2]).toBeChecked()
    unmount()
    const saved = JSON.parse(localStorage.getItem('ctracer_progress'))
    expect(saved.byExam['ccar-p'].exam_day.x3).toBe(true)
    expect(saved.exam_day?.x3).toBeFalsy()
    wrap(<ExamDayChecklist />)
    expect(screen.getAllByRole('checkbox')[2]).not.toBeChecked()
  })
})
