import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ExamBlueprint from './ExamBlueprint'
import { ExamProvider } from '../exams/ExamContext'
import { DOCS_DRIFT, SCENARIO_ARCHETYPES } from '../data/exams/ccar-f/content'
import CCAR_P from '../data/exams/ccar-p/content'

const wrap = () => render(<MemoryRouter><ExamBlueprint /></MemoryRouter>)

describe('ExamBlueprint', () => {
  it('shows current exam facts', () => {
    wrap()
    expect(screen.getAllByText(/CCAR-F/).length).toBeGreaterThan(0)
    expect(screen.getByText('$125 USD per attempt')).toBeInTheDocument()
    expect(screen.getByText('12 months')).toBeInTheDocument()
    expect(screen.getAllByText(/Pearson VUE/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/\$99/)).not.toBeInTheDocument()
  })

  it('lists domains in guide order with weights and task statements for the open domain', () => {
    wrap()
    const legend = document.querySelectorAll('.legend-row')
    expect([...legend].map((r) => r.querySelector('.legend-w').textContent)).toEqual(['27%', '18%', '20%', '20%', '15%'])
    // D1 is open by default and lists its task statements
    expect(screen.getByText('Agentic Loops')).toBeInTheDocument()
    expect(screen.getByText('Session State and Resumption')).toBeInTheDocument()
  })

  it('opens another domain to show its task statements', async () => {
    wrap()
    await userEvent.click(screen.getByRole('button', { name: /Tool Design & MCP Integration/ }))
    expect(screen.getByText('Structured Error Responses')).toBeInTheDocument()
    expect(screen.queryByText('Agentic Loops')).not.toBeInTheDocument()
  })

  it('explains item types and scaled scoring', () => {
    wrap()
    expect(screen.getByText('Single answer')).toBeInTheDocument()
    expect(screen.getByText('Multiple response')).toBeInTheDocument()
    expect(screen.getByText(/all-or-nothing/)).toBeInTheDocument()
    expect(screen.getByText('weight × 1000 × share correct')).toBeInTheDocument()
  })

  it('shows all six scenario archetypes', () => {
    wrap()
    SCENARIO_ARCHETYPES.forEach((s) => expect(screen.getByText(s.title)).toBeInTheDocument())
  })

  it('shows a short docs-drift list that expands', async () => {
    wrap()
    const card = document.querySelector('.lr-drift')
    expect(within(card).getAllByRole('listitem')).toHaveLength(6)
    await userEvent.click(within(card).getByRole('button', { name: /Show all/ }))
    expect(within(card).getAllByRole('listitem')).toHaveLength(DOCS_DRIFT.length)
  })

  it('renders CCAR-P: seven domains and no scenario types section', () => {
    render(<ExamProvider initialExamId="ccar-p"><MemoryRouter><ExamBlueprint /></MemoryRouter></ExamProvider>)
    expect(screen.getByText(CCAR_P.CERT.name)).toBeInTheDocument()
    const legend = document.querySelectorAll('.legend-row')
    expect([...legend].map((r) => r.querySelector('.legend-w').textContent))
      .toEqual(['18%', '13%', '21%', '17%', '16%', '7%', '8%'])
    expect(document.querySelector('.donut-c-1').textContent).toBe('70')
    expect(screen.getByText(CCAR_P.TASK_CONTENT['1.1'].title)).toBeInTheDocument()
    expect(screen.queryByText(/scenario types/)).not.toBeInTheDocument()
    expect(document.querySelector('.lr-scen-grid')).toBeNull()
    expect(document.querySelectorAll('.dtag-cyan').length).toBeGreaterThan(0)
    expect(document.querySelectorAll('.dtag-orange').length).toBeGreaterThan(0)
  })
})
