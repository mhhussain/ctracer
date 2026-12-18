import { describe, it, expect } from 'vitest'
import {
  CERT, DOMAINS, PHASES, COURSES, PROJECTS, EXAM_DAY_CHECKLIST, REFERENCE, ANTI_PATTERNS_ALL,
} from './index'
import { TASK_CONTENT, GLOSSARY, DECISION_RULES, EXAM_TRAPS } from './curriculum'

describe('data layer', () => {
  it('CERT has required fields and current exam facts', () => {
    expect(CERT.name).toBe('Claude Certified Architect – Foundations')
    expect(CERT.short).toBe('CCA-F')
    expect(CERT.code).toBe('CCAR-F')
    expect(CERT.cost).toBe('$125')
    expect(CERT.passing).toBe('720 / 1000')
    expect(CERT.passScaled).toBe(720)
    expect(CERT.totalQuestions).toBe(60)
    expect(CERT.durationMin).toBe(120)
    expect(CERT.validity).toBe('12 months')
    expect(CERT.delivery).toMatch(/Pearson VUE/)
    expect(CERT).not.toHaveProperty('launched')
    expect(CERT).not.toHaveProperty('freeFor')
  })

  it('has 5 domains', () => expect(DOMAINS).toHaveLength(5))

  it('domains have required fields', () => {
    DOMAINS.forEach((d) => {
      for (const k of ['id', 'num', 'short', 'name', 'weight', 'questions', 'color', 'hue', 'difficulty',
        'blurb', 'topics', 'build', 'antiPatterns', 'phase', 'tasks']) {
        expect(d).toHaveProperty(k)
      }
    })
  })

  it('domains follow the exam guide order, weights and per-paper counts', () => {
    expect(DOMAINS.map((d) => [d.id, d.num, d.weight, d.questions])).toEqual([
      ['d1', 1, 27, 14],
      ['d2', 2, 18, 11],
      ['d3', 3, 20, 12],
      ['d4', 4, 20, 12],
      ['d5', 5, 15, 11],
    ])
    expect(DOMAINS.reduce((s, d) => s + d.weight, 0)).toBe(100)
    expect(DOMAINS.reduce((s, d) => s + d.questions, 0)).toBe(60)
  })

  it('each topic keeps its colour after the reorder', () => {
    const byName = Object.fromEntries(DOMAINS.map((d) => [d.name, d.color]))
    expect(byName['Agentic Architecture & Orchestration']).toBe('amber')
    expect(byName['Tool Design & MCP Integration']).toBe('sky')
    expect(byName['Claude Code Configuration & Workflows']).toBe('violet')
    expect(byName['Prompt Engineering & Structured Output']).toBe('emerald')
    expect(byName['Context Management & Reliability']).toBe('pink')
  })

  it('domains list all 30 task statements, each with study content', () => {
    const all = DOMAINS.flatMap((d) => d.tasks)
    expect(all).toHaveLength(30)
    expect(new Set(all).size).toBe(30)
    DOMAINS.forEach((d) => {
      d.tasks.forEach((t) => {
        expect(t.startsWith(`${d.num}.`)).toBe(true)
        expect(TASK_CONTENT[t]).toBeDefined()
      })
    })
    expect(Object.keys(TASK_CONTENT).sort()).toEqual([...all].sort())
  })

  it('every domain tag in study content points at a real domain', () => {
    const ids = new Set(DOMAINS.map((d) => d.id))
    PHASES.flatMap((p) => p.tasks).filter((t) => t.domain).forEach((t) => expect(ids.has(t.domain)).toBe(true))
    COURSES.flatMap((c) => c.domains).forEach((d) => expect(ids.has(d)).toBe(true))
    PROJECTS.flatMap((p) => p.domains).forEach((d) => expect(ids.has(d)).toBe(true))
    GLOSSARY.forEach((g) => expect(ids.has(g.domain)).toBe(true))
    expect(Object.keys(DECISION_RULES).sort()).toEqual([...ids].sort())
    expect(Object.keys(EXAM_TRAPS).sort()).toEqual([...ids].sort())
  })

  it('remapped tags follow their topics', () => {
    const tag = (id) => PHASES.flatMap((p) => p.tasks).find((t) => t.id === id).domain
    expect(tag('p2t3')).toBe('d2') // Introduction to MCP
    expect(tag('p2t7')).toBe('d3') // Claude Code in Action
    expect(tag('p2t9')).toBe('d4') // Prompt Engineering module
    expect(COURSES.find((c) => c.id === 'c3').domains).toEqual(['d2'])
    expect(COURSES.find((c) => c.id === 'c4').domains).toEqual(['d3'])
    expect(PROJECTS.find((p) => p.id === 'pr4').domains).toEqual(['d2'])
    expect(PROJECTS.find((p) => p.id === 'pr5').domains).toEqual(['d4'])
  })

  it('has 4 phases with tasks', () => {
    expect(PHASES).toHaveLength(4)
    PHASES.forEach((p) => expect(p.tasks.length).toBeGreaterThan(0))
  })
  it('has 9 courses', () => expect(COURSES).toHaveLength(9))
  it('has 5 projects', () => expect(PROJECTS).toHaveLength(5))
  it('has 9 exam day checklist items', () => expect(EXAM_DAY_CHECKLIST).toHaveLength(9))
  it('has reference content', () => {
    expect(REFERENCE.api.length).toBeGreaterThan(0)
    expect(REFERENCE.claudeCode.claudeMd.length).toBeGreaterThan(0)
    expect(ANTI_PATTERNS_ALL.length).toBeGreaterThan(0)
  })
})
