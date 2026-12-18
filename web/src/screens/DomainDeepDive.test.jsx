import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import DomainDeepDive from './DomainDeepDive'
import { ExamProvider } from '../exams/ExamContext'
import { TASK_CONTENT, DECISION_RULES, EXAM_TRAPS } from '../data/exams/ccar-f/content'
import CCAR_P from '../data/exams/ccar-p/content'

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/domain/:id" element={<DomainDeepDive />} />
      </Routes>
    </MemoryRouter>,
  )

describe('DomainDeepDive', () => {
  it('renders domain 1 with all its task statements and summaries', () => {
    at('/domain/d1')
    expect(screen.getAllByText('Agentic Architecture & Orchestration').length).toBeGreaterThan(0)
    for (const id of ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7']) {
      expect(screen.getByText(TASK_CONTENT[id].title)).toBeInTheDocument()
      expect(screen.getByText(TASK_CONTENT[id].summary)).toBeInTheDocument()
    }
  })

  it('uses the new domain ids (d2 is Tool Design & MCP)', () => {
    at('/domain/d2')
    expect(screen.getAllByText('Tool Design & MCP Integration').length).toBeGreaterThan(0)
    expect(screen.getByText(TASK_CONTENT['2.1'].title)).toBeInTheDocument()
    expect(screen.queryByText(TASK_CONTENT['3.1'].title)).not.toBeInTheDocument()
  })

  it('expands a task statement to show rules, anti-patterns and exam tips', async () => {
    at('/domain/d3')
    const t = TASK_CONTENT['3.6']
    expect(screen.queryByText(t.keyRules[0])).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: new RegExp(t.title) }))
    expect(screen.getByText(t.keyRules[0])).toBeInTheDocument()
    expect(screen.getByText(t.antiPatterns[0])).toBeInTheDocument()
    expect(screen.getByText(t.examTips[0])).toBeInTheDocument()
  })

  it('expand all opens every task statement', async () => {
    at('/domain/d5')
    await userEvent.click(screen.getByRole('button', { name: 'Expand all' }))
    for (const id of ['5.1', '5.6']) expect(screen.getByText(TASK_CONTENT[id].examTips[0])).toBeInTheDocument()
  })

  it("shows the domain's decision rules and exam traps", () => {
    at('/domain/d4')
    expect(screen.getByText(DECISION_RULES.d4[0].when)).toBeInTheDocument()
    expect(screen.getByText(EXAM_TRAPS.d4[0].trap)).toBeInTheDocument()
    expect(screen.queryByText(DECISION_RULES.d1[0].when)).not.toBeInTheDocument()
  })

  it('where to study links to practice and the glossary, not the study plan, courses or projects', async () => {
    render(
      <MemoryRouter initialEntries={['/domain/d2']}>
        <Routes>
          <Route path="/domain/:id" element={<DomainDeepDive />} />
          <Route path="/practice-exam" element={<div>Practice exam screen</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('Practice')).toBeInTheDocument()
    expect(screen.getByText('Terms')).toBeInTheDocument()
    expect(screen.queryByText('Phase')).not.toBeInTheDocument()
    expect(screen.queryByText('Courses')).not.toBeInTheDocument()
    expect(screen.queryByText('Projects')).not.toBeInTheDocument()
    expect(screen.queryByText('study phase')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Mock exams/ }))
    expect(screen.getByText('Practice exam screen')).toBeInTheDocument()
  })

  it('falls back to domain 1 for an unknown id', () => {
    at('/domain/zz')
    expect(screen.getByText(TASK_CONTENT['1.1'].title)).toBeInTheDocument()
  })

  it('shows the selected exam: CCAR-P has seven domains', () => {
    render(
      <ExamProvider initialExamId="ccar-p">
        <MemoryRouter initialEntries={['/domain/d7']}>
          <Routes>
            <Route path="/domain/:id" element={<DomainDeepDive />} />
          </Routes>
        </MemoryRouter>
      </ExamProvider>,
    )
    expect(screen.getAllByText('Developer Productivity and Operational Enablement').length).toBeGreaterThan(0)
    expect(screen.getByText('Domain 7 of 7')).toBeInTheDocument()
    for (const id of ['7.1', '7.2', '7.3']) expect(screen.getByText(CCAR_P.TASK_CONTENT[id].title)).toBeInTheDocument()
    expect(screen.getByText(CCAR_P.DECISION_RULES.d7[0].when)).toBeInTheDocument()
    expect(screen.queryByText(TASK_CONTENT['1.1'].title)).not.toBeInTheDocument()
  })
})
