import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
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
})
