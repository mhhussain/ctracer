import { describe, it, expect } from 'vitest'
import {
  CERT, DOMAINS, EXAM_DAY_CHECKLIST, REFERENCE, ANTI_PATTERNS_ALL,
  TASK_CONTENT, GLOSSARY, DECISION_RULES, EXAM_TRAPS,
} from './ccar-f/content.js'
import * as DATA from './ccar-f/content.js'
import { CONTENT_BY_EXAM, getExamContent } from './index.js'
import { EXAMS, getBlueprint } from '../../lib/examEngine'

const CONTENT_KEYS = [
  'CERT', 'DOMAINS', 'EXAM_FACTS', 'SCENARIO_ARCHETYPES', 'TASK_CONTENT', 'DECISION_RULES', 'EXAM_TRAPS',
  'GLOSSARY', 'DOCS_DRIFT', 'REFERENCE', 'EXAM_DAY_CHECKLIST', 'ANTI_PATTERNS_ALL',
]
const DOMAIN_KEYS = ['id', 'num', 'short', 'name', 'weight', 'questions', 'color', 'hue', 'difficulty',
  'blurb', 'topics', 'build', 'antiPatterns', 'tasks']
// Colours with dtag-* classes in index.css.
const DOMAIN_COLORS = ['amber', 'sky', 'violet', 'emerald', 'pink', 'cyan', 'orange', 'lime']

describe('CCAR-F Learn module', () => {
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
        'blurb', 'topics', 'build', 'antiPatterns', 'tasks']) {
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
    GLOSSARY.forEach((g) => expect(ids.has(g.domain)).toBe(true))
    expect(Object.keys(DECISION_RULES).sort()).toEqual([...ids].sort())
    expect(Object.keys(EXAM_TRAPS).sort()).toEqual([...ids].sort())
  })

  it('no longer ships the study plan, courses or projects', () => {
    expect(DATA).not.toHaveProperty('PHASES')
    expect(DATA).not.toHaveProperty('COURSES')
    expect(DATA).not.toHaveProperty('PROJECTS')
    DOMAINS.forEach((d) => expect(d).not.toHaveProperty('phase'))
  })

  it('has 9 exam day checklist items, the first three about the mock exams', () => {
    expect(EXAM_DAY_CHECKLIST).toHaveLength(9)
    expect(EXAM_DAY_CHECKLIST.slice(0, 3).map((c) => c.id)).toEqual(['x1', 'x2', 'x3'])
    expect(EXAM_DAY_CHECKLIST[0].label).toMatch(/mock/i)
    expect(EXAM_DAY_CHECKLIST[1].label).toMatch(/720/)
  })
  it('has reference content', () => {
    expect(REFERENCE.api.length).toBeGreaterThan(0)
    expect(REFERENCE.claudeCode.claudeMd.length).toBeGreaterThan(0)
    expect(ANTI_PATTERNS_ALL.length).toBeGreaterThan(0)
  })
})

describe('every exam has a Learn module that matches its blueprint', () => {
  it('registers one content module per exam, and unknown ids fall back to CCAR-F', () => {
    expect(Object.keys(CONTENT_BY_EXAM).sort()).toEqual(EXAMS.map((b) => b.examId).sort())
    expect(getExamContent('nope')).toBe(CONTENT_BY_EXAM['ccar-f'])
    expect(getExamContent(undefined)).toBe(CONTENT_BY_EXAM['ccar-f'])
  })

  describe.each(EXAMS.map((b) => [b.code, b]))('%s', (_code, b) => {
    const c = getExamContent(b.examId)

    it('has every content key with the right type', () => {
      for (const k of CONTENT_KEYS) expect(c).toHaveProperty(k)
      expect(Array.isArray(c.SCENARIO_ARCHETYPES)).toBe(true)
      expect(Array.isArray(c.GLOSSARY)).toBe(true)
      expect(Array.isArray(c.DOCS_DRIFT)).toBe(true)
      expect(Array.isArray(c.EXAM_DAY_CHECKLIST)).toBe(true)
      expect(Array.isArray(c.ANTI_PATTERNS_ALL)).toBe(true)
      expect(c.REFERENCE.sections || c.REFERENCE.api).toBeTruthy()
    })

    it('CERT and EXAM_FACTS agree with the blueprint', () => {
      expect(c.CERT.code).toBe(b.code)
      expect(c.CERT.name).toBe(b.name)
      expect(c.CERT.short).toBe(b.short)
      expect(c.CERT.totalQuestions).toBe(b.items)
      expect(c.CERT.durationMin).toBe(b.minutes)
      expect(c.CERT.passScaled).toBe(b.pass)
      expect(c.EXAM_FACTS.items).toBe(b.items)
      expect(c.EXAM_FACTS.minutes).toBe(b.minutes)
    })

    it('DOMAINS match the blueprint domains, weights and per-paper counts', () => {
      expect(c.DOMAINS.map((d) => [d.id, d.num, d.name, d.weight, d.questions]))
        .toEqual(b.domains.map((d) => [d.id, d.num, d.name, d.weight, d.perPaper]))
      c.DOMAINS.forEach((d) => {
        for (const k of DOMAIN_KEYS) expect(d).toHaveProperty(k)
        expect(DOMAIN_COLORS).toContain(d.color)
      })
      expect(new Set(c.DOMAINS.map((d) => d.color)).size).toBe(c.DOMAINS.length)
    })

    it('every task statement in the blueprint has a TASK_CONTENT entry with its title', () => {
      const ids = Object.keys(b.taskStatements)
      expect(Object.keys(c.TASK_CONTENT).sort()).toEqual([...ids].sort())
      for (const t of ids) {
        const tc = c.TASK_CONTENT[t]
        expect(tc.title).toBe(b.taskStatements[t])
        expect(tc.summary).toBeTruthy()
        for (const k of ['keyRules', 'antiPatterns', 'examTips']) expect(Array.isArray(tc[k])).toBe(true)
      }
      expect(c.DOMAINS.flatMap((d) => d.tasks).sort()).toEqual([...ids].sort())
      c.DOMAINS.forEach((d) => d.tasks.forEach((t) => expect(t.startsWith(`${d.num}.`)).toBe(true)))
    })

    it('decision rules, traps and glossary point at real domains', () => {
      const ids = new Set(c.DOMAINS.map((d) => d.id))
      expect(Object.keys(c.DECISION_RULES).sort()).toEqual([...ids].sort())
      expect(Object.keys(c.EXAM_TRAPS).sort()).toEqual([...ids].sort())
      c.GLOSSARY.forEach((g) => expect(ids.has(g.domain)).toBe(true))
    })

    it('has auto-tracked mock items x1 and x2 on the exam-day checklist', () => {
      expect(c.EXAM_DAY_CHECKLIST.slice(0, 2).map((x) => x.id)).toEqual(['x1', 'x2'])
      expect(c.EXAM_DAY_CHECKLIST[1].label).toMatch(String(b.pass))
      expect(new Set(c.EXAM_DAY_CHECKLIST.map((x) => x.id)).size).toBe(c.EXAM_DAY_CHECKLIST.length)
    })
  })

  it('CCAR-P facts follow Exam Guide v1.1', () => {
    const c = getExamContent('ccar-p')
    const b = getBlueprint('ccar-p')
    expect(c.CERT.name).toBe('Claude Certified Architect – Professional')
    expect(c.CERT.short).toBe('CCA-P')
    expect(c.CERT.cost).toBe('$175')
    expect(c.CERT.validity).toBe('12 months')
    expect(c.EXAM_FACTS.guideVersion).toMatch(/v1\.1/)
    expect(c.SCENARIO_ARCHETYPES).toEqual([])
    expect(b.archetypes).toBeNull()
    expect(c.DOMAINS).toHaveLength(7)
    expect(c.DOMAINS.reduce((s, d) => s + d.questions, 0)).toBe(70)
  })
})
