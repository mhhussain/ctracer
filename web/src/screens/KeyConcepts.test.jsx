import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import KeyConcepts from './KeyConcepts'
import { ExamProvider } from '../exams/ExamContext'
import { GLOSSARY, DECISION_RULES, EXAM_TRAPS } from '../data/exams/ccar-f/content'
import CCAR_P from '../data/exams/ccar-p/content'

const wrap = (path = '/concepts') =>
  render(<MemoryRouter initialEntries={[path]}><KeyConcepts /></MemoryRouter>)

const glossaryTerms = () =>
  [...document.querySelectorAll('.lr-gloss-term')].map((el) => el.textContent)

describe('KeyConcepts', () => {
  it('renders the full glossary and the quick reference cards', () => {
    wrap()
    expect(glossaryTerms()).toHaveLength(GLOSSARY.length)
    expect(screen.getByText('API essentials')).toBeInTheDocument()
    expect(screen.getByText('MCP primitives')).toBeInTheDocument()
  })

  it('filters the glossary by domain', async () => {
    wrap()
    const group = screen.getByRole('group', { name: 'Filter by domain' })
    await userEvent.click(within(group).getByRole('button', { name: /D2/ }))
    const d2 = GLOSSARY.filter((g) => g.domain === 'd2').map((g) => g.term)
    expect(glossaryTerms()).toEqual(d2)
    expect(glossaryTerms()).toContain('.mcp.json')
    expect(glossaryTerms()).not.toContain('stop_reason')
    // Decision rules and traps follow the filter
    expect(screen.getByText(DECISION_RULES.d2[0].when)).toBeInTheDocument()
    expect(screen.getByText(EXAM_TRAPS.d2[0].trap)).toBeInTheDocument()
    expect(screen.queryByText(DECISION_RULES.d1[0].when)).not.toBeInTheDocument()
  })

  it('searches terms and definitions', async () => {
    wrap()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search glossary' }), 'stop_reason')
    const terms = glossaryTerms()
    expect(terms).toContain('stop_reason')
    expect(terms.length).toBeLessThan(GLOSSARY.length)
    expect(terms).not.toContain('Pydantic')
  })

  it('shows an empty state when nothing matches', async () => {
    wrap()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search glossary' }), 'zzzz-no-such-term')
    expect(glossaryTerms()).toHaveLength(0)
    expect(screen.getByText(/No terms match/)).toBeInTheDocument()
  })

  it('reads the starting domain filter from the URL', () => {
    wrap('/concepts?domain=d5')
    expect(glossaryTerms()).toEqual(GLOSSARY.filter((g) => g.domain === 'd5').map((g) => g.term))
  })

  it('renders the generic reference sections for CCAR-P', () => {
    render(<ExamProvider initialExamId="ccar-p"><MemoryRouter initialEntries={['/concepts']}><KeyConcepts /></MemoryRouter></ExamProvider>)
    const titles = [...document.querySelectorAll('.ref-generic h3')].map((el) => el.textContent)
    expect(titles).toEqual(CCAR_P.REFERENCE.sections.map((s) => s.title))
    const first = CCAR_P.REFERENCE.sections[0]
    expect(document.querySelectorAll('.ref-generic')[0].querySelectorAll('.ref-dl-row')).toHaveLength(first.rows.length)
    expect(screen.queryByText('API essentials')).not.toBeInTheDocument()
    expect(glossaryTerms()).toHaveLength(CCAR_P.GLOSSARY.length)
    expect(within(screen.getByRole('group', { name: 'Filter by domain' })).getAllByRole('button')).toHaveLength(8)
  })
})
