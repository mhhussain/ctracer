import { useCallback, useEffect, useMemo, useState } from 'react'
import { DEFAULT_PROGRESS, saveProgress, subscribeToProgress } from '../lib/storage'
import { useAuth } from './useAuth'
import { useExam } from '../exams/ExamContext'
import { DEFAULT_EXAM_ID } from '../lib/examEngine'

// Exam-day ticks and the exam date are kept per exam without breaking older data:
// CCAR-F keeps the top-level exam_day and examDate fields it always had; every other
// exam stores { exam_day, examDate } under progress.byExam[examId].
export function examProgress(progress, examId = DEFAULT_EXAM_ID) {
  const src = examId === DEFAULT_EXAM_ID ? progress : progress?.byExam?.[examId]
  return { exam_day: src?.exam_day ?? {}, examDate: src?.examDate ?? null }
}

// Returns the whole progress document with one exam's fields replaced by fn(current).
export function withExamProgress(progress, examId, fn) {
  const next = fn(examProgress(progress, examId))
  if (examId === DEFAULT_EXAM_ID) return { ...progress, exam_day: next.exam_day, examDate: next.examDate }
  return {
    ...progress,
    byExam: { ...(progress.byExam ?? {}), [examId]: { exam_day: next.exam_day, examDate: next.examDate } },
  }
}

// Manual study progress for the selected exam: exam-day checklist ticks and the exam date.
// Mock exam results live in exam attempts (see useExamStats).
export function useProgress() {
  const { user } = useAuth()
  const { examId } = useExam()
  const [doc, setDoc] = useState(DEFAULT_PROGRESS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const unsubscribe = subscribeToProgress(user, (p) => {
      setDoc(p)
      setLoading(false)
    })
    return unsubscribe
  }, [user])

  const update = useCallback(
    (fn) => {
      setDoc((prev) => {
        const next = withExamProgress(prev, examId, fn)
        saveProgress(user, next)
        return next
      })
    },
    [user, examId],
  )

  const toggleExamDay = useCallback(
    (id) => update((p) => ({ ...p, exam_day: { ...p.exam_day, [id]: !p.exam_day?.[id] } })),
    [update],
  )

  const setExamDate = useCallback(
    (date) => update((p) => ({ ...p, examDate: date ?? null })),
    [update],
  )

  // The selected exam's view, keeping any other keys of the document (older study-plan
  // keys, practiceScore for the mobile app) visible as before.
  const progress = useMemo(() => ({ ...doc, ...examProgress(doc, examId) }), [doc, examId])

  return {
    progress,
    loading,
    toggleExamDay,
    setExamDate,
  }
}
