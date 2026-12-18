import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { useProgress, examProgress, withExamProgress } from './useProgress'
import { ExamProvider } from '../exams/ExamContext'

// vi.mock factories are hoisted — variables must be created with vi.hoisted()
const { mockUseAuth, mockSubscribe, mockSave } = vi.hoisted(() => ({
  mockUseAuth: vi.fn().mockReturnValue({ user: null, loading: false }),
  mockSubscribe: vi.fn(),
  mockSave: vi.fn(),
}))

// Mock useAuth — default to signed-out (null user)
vi.mock('./useAuth', () => ({ useAuth: (...args) => mockUseAuth(...args) }))

// Mock storage — controlled subscription
vi.mock('../lib/storage', () => ({
  DEFAULT_PROGRESS: { exam_day: {}, practiceScore: null, examDate: null },
  subscribeToProgress: (...args) => mockSubscribe(...args),
  saveProgress: (...args) => mockSave(...args),
  clearProgress: vi.fn(),
  loadSelectedExam: () => null,
  saveSelectedExam: vi.fn(),
}))

const DEFAULT = { exam_day: {}, practiceScore: null, examDate: null }

// Helper: make subscribeToProgress call the callback immediately with given progress
function setupSubscribe(progress = DEFAULT) {
  const unsub = vi.fn()
  mockSubscribe.mockImplementation((_user, cb) => {
    cb(progress)
    return unsub
  })
  return unsub
}

describe('useProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseAuth.mockReturnValue({ user: null, loading: false })
  })

  it('starts loading until subscription fires', async () => {
    // Subscribe never fires callback — simulates pending Firestore load
    const unsub = vi.fn()
    mockSubscribe.mockReturnValue(unsub)

    const { result } = renderHook(() => useProgress())
    expect(result.current.loading).toBe(true)
  })

  it('loading becomes false after subscription fires', async () => {
    setupSubscribe()
    const { result } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))
  })

  it('starts with empty progress', async () => {
    setupSubscribe()
    const { result } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.progress.exam_day).toEqual({})
    expect(result.current.progress.examDate).toBeNull()
  })

  it('no longer exposes study plan, course or project toggles or stats', async () => {
    setupSubscribe()
    const { result } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))
    for (const k of ['toggleCourse', 'toggleTask', 'setProject', 'cycleProject', 'stats']) {
      expect(result.current).not.toHaveProperty(k)
    }
  })

  it('toggleExamDay flips state and calls saveProgress', async () => {
    setupSubscribe()
    const { result } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.toggleExamDay('x3'))
    expect(result.current.progress.exam_day.x3).toBe(true)
    expect(mockSave).toHaveBeenCalledWith(null, expect.objectContaining({ exam_day: { x3: true } }))

    act(() => result.current.toggleExamDay('x3'))
    expect(result.current.progress.exam_day.x3).toBe(false)
  })

  it('keeps keys from older saved progress without breaking', async () => {
    setupSubscribe({ ...DEFAULT, courses: { c1: true }, projects: { pr1: 'complete' }, tasks: { p1t1: true } })
    const { result } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.toggleExamDay('x4'))
    expect(result.current.progress.exam_day.x4).toBe(true)
    expect(result.current.progress.courses).toEqual({ c1: true })
  })

  it('unsubscribes and resubscribes when user changes', async () => {
    const unsub1 = setupSubscribe()
    const { result, rerender } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(mockSubscribe).toHaveBeenCalledWith(null, expect.any(Function))

    // Simulate sign-in
    const mockUser = { uid: 'uid-123' }
    mockUseAuth.mockReturnValue({ user: mockUser, loading: false })
    const unsub2 = setupSubscribe()
    rerender()

    await waitFor(() => expect(mockSubscribe).toHaveBeenCalledWith(mockUser, expect.any(Function)))
    expect(unsub1).toHaveBeenCalled()
  })

  it('saveProgress passes user to storage', async () => {
    const mockUser = { uid: 'uid-123' }
    mockUseAuth.mockReturnValue({ user: mockUser, loading: false })
    setupSubscribe()

    const { result } = renderHook(() => useProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.toggleExamDay('x5'))
    expect(mockSave).toHaveBeenCalledWith(mockUser, expect.objectContaining({ exam_day: { x5: true } }))
  })

  it('setExamDate stores and returns exam date', () => {
    const { result } = renderHook(() => useProgress())
    act(() => result.current.setExamDate('2026-07-01'))
    expect(result.current.progress.examDate).toBe('2026-07-01')
  })

  it('setExamDate can be cleared with null', () => {
    const { result } = renderHook(() => useProgress())
    act(() => result.current.setExamDate('2026-07-01'))
    act(() => result.current.setExamDate(null))
    expect(result.current.progress.examDate).toBeNull()
  })

  it("keeps another exam's ticks and date under byExam, leaving CCAR-F fields alone", async () => {
    setupSubscribe({ ...DEFAULT, exam_day: { x3: true }, examDate: '2027-01-10' })
    const wrapper = ({ children }) => createElement(ExamProvider, { initialExamId: 'ccar-p' }, children)
    const { result } = renderHook(() => useProgress(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.progress.exam_day).toEqual({})
    expect(result.current.progress.examDate).toBeNull()

    act(() => result.current.toggleExamDay('x4'))
    act(() => result.current.setExamDate('2027-02-01'))
    const saved = mockSave.mock.calls.at(-1)[1]
    expect(saved.exam_day).toEqual({ x3: true })
    expect(saved.examDate).toBe('2027-01-10')
    expect(saved.byExam['ccar-p']).toEqual({ exam_day: { x4: true }, examDate: '2027-02-01' })
    expect(result.current.progress.examDate).toBe('2027-02-01')
  })
})

describe('examProgress / withExamProgress', () => {
  const doc = { exam_day: { x1: true }, examDate: '2027-01-01', byExam: { 'ccar-p': { exam_day: { x2: true }, examDate: null } } }

  it('reads CCAR-F from the top level and other exams from byExam', () => {
    expect(examProgress(doc, 'ccar-f')).toEqual({ exam_day: { x1: true }, examDate: '2027-01-01' })
    expect(examProgress(doc)).toEqual(examProgress(doc, 'ccar-f'))
    expect(examProgress(doc, 'ccar-p')).toEqual({ exam_day: { x2: true }, examDate: null })
    expect(examProgress({}, 'ccar-p')).toEqual({ exam_day: {}, examDate: null })
  })

  it('writes only the chosen exam', () => {
    const next = withExamProgress(doc, 'ccar-p', (p) => ({ ...p, examDate: '2027-03-03' }))
    expect(next.exam_day).toEqual({ x1: true })
    expect(next.byExam['ccar-p'].examDate).toBe('2027-03-03')
    const f = withExamProgress(doc, 'ccar-f', (p) => ({ ...p, exam_day: {} }))
    expect(f.exam_day).toEqual({})
    expect(f.byExam).toBe(doc.byExam)
  })
})
