import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useExamStats, examStats } from './useExamStats'
import { BANK_VERSION } from '../lib/examEngine'
import { PAPERS } from '../data/papers.generated'

// vi.mock factories are hoisted — variables must be created with vi.hoisted()
const { mockUseAuth, mockSubscribe } = vi.hoisted(() => ({
  mockUseAuth: vi.fn().mockReturnValue({ user: null, loading: false }),
  mockSubscribe: vi.fn(),
}))

vi.mock('./useAuth', () => ({ useAuth: (...args) => mockUseAuth(...args) }))

// Only completed attempts are read; nothing else from examStorage is used.
vi.mock('../lib/examStorage', () => ({
  subscribeToAttempts: (...args) => mockSubscribe(...args),
}))

const dom = (correct, total) => ({ correct, total })
function v2(paperId, scaled, { mode = 'practice', perDomain = {} } = {}) {
  return {
    id: `${paperId}-${scaled}-${mode}`,
    bankVersion: BANK_VERSION,
    mode,
    paperId,
    score: { bankVersion: BANK_VERSION, scaled, pass: scaled >= 720, perDomain },
  }
}
// An attempt saved from the old 60-question bank (no bankVersion, percent score).
const legacy = { id: 'old', mode: 'timed', score: { pct: 90, perDomain: { d2: dom(10, 10) } } }

function setupSubscribe(rows) {
  const unsub = vi.fn()
  mockSubscribe.mockImplementation((_user, cb) => {
    cb(rows)
    return unsub
  })
  return unsub
}

describe('examStats', () => {
  it('is empty when there are no attempts', () => {
    const s = examStats([])
    expect(s.attempts).toBe(0)
    expect(s.papersSat).toBe(0)
    expect(s.papersTotal).toBe(PAPERS.length)
    expect(s.bestScaled).toBeNull()
    expect(s.bestPassed).toBe(false)
    expect(s.passedTimed).toBe(false)
    expect(s.allPapersSat).toBe(false)
    expect(s.bestByPaper).toEqual({})
    expect(s.domainAccuracy).toEqual({})
  })

  it('counts distinct papers, keeps the best score per paper and overall', () => {
    const s = examStats([
      v2('p1', 600),
      v2('p1', 700),
      v2('p2', 655, { mode: 'timed' }),
      legacy,
    ])
    expect(s.attempts).toBe(3)
    expect(s.papersSat).toBe(2)
    expect(s.bestScaled).toBe(700)
    expect(s.bestPassed).toBe(false)
    expect(s.bestByPaper.p1).toEqual({ scaled: 700, pass: false, mode: 'practice' })
    expect(s.bestByPaper.p2.scaled).toBe(655)
    expect(s.passedTimed).toBe(false)
  })

  it('passedTimed needs a passing timed attempt, not a passing practice one', () => {
    expect(examStats([v2('p1', 800)]).passedTimed).toBe(false)
    expect(examStats([v2('p1', 800, { mode: 'timed' })]).passedTimed).toBe(true)
    expect(examStats([v2('p1', 800, { mode: 'timed' })]).bestPassed).toBe(true)
  })

  it('allPapersSat is true once every paper has an attempt', () => {
    const s = examStats(PAPERS.map((p) => v2(p.id, 650)))
    expect(s.papersSat).toBe(PAPERS.length)
    expect(s.allPapersSat).toBe(true)
  })

  it('pools per-domain accuracy across v2 attempts and ignores old-bank attempts', () => {
    const s = examStats([
      v2('p1', 600, { perDomain: { d1: dom(7, 14), d2: dom(11, 11) } }),
      v2('p2', 700, { perDomain: { d1: dom(14, 14) } }),
      legacy,
    ])
    expect(s.domainAccuracy.d1).toEqual({ correct: 21, total: 28, pct: 75 })
    expect(s.domainAccuracy.d2).toEqual({ correct: 11, total: 11, pct: 100 })
    expect(s.domainAccuracy.d3).toBeUndefined()
  })
})

describe('useExamStats', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseAuth.mockReturnValue({ user: null, loading: false })
  })

  it('subscribes to completed attempts for the current user and derives stats', async () => {
    setupSubscribe([v2('p3', 760, { mode: 'timed' })])
    const { result } = renderHook(() => useExamStats())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(mockSubscribe).toHaveBeenCalledWith(null, expect.any(Function))
    expect(result.current.attempts).toBe(1)
    expect(result.current.papersSat).toBe(1)
    expect(result.current.bestScaled).toBe(760)
    expect(result.current.passedTimed).toBe(true)
  })

  it('unsubscribes and resubscribes when the user changes', async () => {
    const unsub1 = setupSubscribe([])
    const { rerender } = renderHook(() => useExamStats())
    const mockUser = { uid: 'uid-123' }
    mockUseAuth.mockReturnValue({ user: mockUser, loading: false })
    setupSubscribe([])
    rerender()
    await waitFor(() => expect(mockSubscribe).toHaveBeenCalledWith(mockUser, expect.any(Function)))
    expect(unsub1).toHaveBeenCalled()
  })
})
