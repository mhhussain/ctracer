// web/src/exams/ExamContext.jsx
// The certification exam the learner is studying for. Every screen reads the selected
// exam's blueprint (data/exams/<examId>/blueprint.mjs), Learn module
// (web/src/data/exams/<examId>/content.js) and mock paper list from here.
// The choice is kept in localStorage ('ctracer_exam'); the default is CCAR-F.
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { EXAMS, DEFAULT_EXAM_ID, getBlueprint, hasExam } from '../lib/examEngine'
import { loadSelectedExam, saveSelectedExam } from '../lib/storage'
import { getExamContent } from '../data/exams'
import { PAPERS_BY_EXAM } from '../data/papers.generated'

// Everything a screen needs about one exam.
export function examValue(examId) {
  const id = hasExam(examId) ? examId : DEFAULT_EXAM_ID
  return {
    examId: id,
    exams: EXAMS,
    blueprint: getBlueprint(id),
    content: getExamContent(id),
    papers: PAPERS_BY_EXAM[id] ?? [],
  }
}

// Without a provider (isolated component tests) the app shows CCAR-F.
export const ExamContext = createContext({ ...examValue(DEFAULT_EXAM_ID), setExamId: () => {} })

export function ExamProvider({ children, initialExamId }) {
  const [examId, setExamIdState] = useState(() => {
    const saved = initialExamId ?? loadSelectedExam()
    return hasExam(saved) ? saved : DEFAULT_EXAM_ID
  })

  const setExamId = useCallback((id) => {
    if (!hasExam(id)) return
    saveSelectedExam(id)
    setExamIdState(id)
  }, [])

  const value = useMemo(() => ({ ...examValue(examId), setExamId }), [examId, setExamId])
  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>
}

// { examId, setExamId, exams, blueprint, content, papers }
export function useExam() {
  return useContext(ExamContext)
}
