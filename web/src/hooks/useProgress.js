import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_PROGRESS, saveProgress, subscribeToProgress } from '../lib/storage'
import { useAuth } from './useAuth'

// Manual study progress: exam-day checklist ticks and the exam date.
// Mock exam results live in exam attempts (see useExamStats).
export function useProgress() {
  const { user } = useAuth()
  const [progress, setProgress] = useState(DEFAULT_PROGRESS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const unsubscribe = subscribeToProgress(user, (p) => {
      setProgress(p)
      setLoading(false)
    })
    return unsubscribe
  }, [user])

  const update = useCallback(
    (fn) => {
      setProgress((prev) => {
        const next = fn(prev)
        saveProgress(user, next)
        return next
      })
    },
    [user],
  )

  const toggleExamDay = useCallback(
    (id) => update((p) => ({ ...p, exam_day: { ...p.exam_day, [id]: !p.exam_day?.[id] } })),
    [update],
  )

  const setExamDate = useCallback(
    (date) => update((p) => ({ ...p, examDate: date ?? null })),
    [update],
  )

  return {
    progress,
    loading,
    toggleExamDay,
    setExamDate,
  }
}
