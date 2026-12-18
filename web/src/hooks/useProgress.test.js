import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useProgress } from './useProgress'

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
})
