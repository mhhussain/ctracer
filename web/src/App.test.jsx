import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

describe('App routing', () => {
  it('renders Dashboard at /', () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    // Sidebar brand is always present
    expect(document.querySelector('.sb-brand-2')).toBeInTheDocument()
  })

  it('renders sidebar-backdrop element', () => {
    const { container } = render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    expect(container.querySelector('.sidebar-backdrop')).toBeInTheDocument()
  })

  it('sidebar has links to all primary screens', () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Dashboard/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Exam Blueprint/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Key Concepts/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Practice Exam/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Exam Day/ })).toBeInTheDocument()
  })

  it('no longer links to the study plan, courses or projects', () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    expect(screen.queryByRole('link', { name: /Study Plan/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Courses/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Projects/ })).not.toBeInTheDocument()
    expect(document.querySelector('.sb-brand-1')).toHaveTextContent('Exam Prep')
  })

  it.each(['/plan', '/courses', '/projects'])('redirects the retired %s route to the dashboard', async (path) => {
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument()
  })

  it('switches exams from the sidebar and remembers the choice', async () => {
    localStorage.removeItem('ctracer_exam')
    const { unmount } = render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    const picker = screen.getByRole('combobox', { name: 'Certification exam' })
    expect(picker).toHaveValue('ccar-f')
    expect(document.querySelectorAll('.sb-domain-dot')).toHaveLength(5)
    await userEvent.selectOptions(picker, 'ccar-p')
    expect(document.querySelector('.sb-brand-2')).toHaveTextContent('Claude Certified Architect – Professional')
    expect(document.querySelectorAll('.sb-domain-dot')).toHaveLength(7)
    expect(localStorage.getItem('ctracer_exam')).toBe('ccar-p')
    unmount()
    render(<MemoryRouter initialEntries={['/domain/d7']}><App /></MemoryRouter>)
    expect(screen.getByRole('combobox', { name: 'Certification exam' })).toHaveValue('ccar-p')
    expect(screen.getAllByText(/D7 of 7/).length).toBeGreaterThan(0)
    localStorage.removeItem('ctracer_exam')
  })
})
