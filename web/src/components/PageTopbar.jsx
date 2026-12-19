import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useProgress } from '../hooks/useProgress'
import { useExam } from '../exams/ExamContext'

// Titles and subtitles per route, for the selected exam.
function routeMeta({ blueprint, content, papers }) {
  const { CERT, DOMAINS } = content
  const mocks = papers.length
    ? `${papers.length} mock exam${papers.length === 1 ? '' : 's'}`
    : 'Mock exams coming'
  return {
    '/': { title: 'Dashboard', sub: `Your ${CERT.name} prep at a glance` },
    '/blueprint': { title: 'Exam Blueprint', sub: `${DOMAINS.length} domains · ${blueprint.items} questions · ${blueprint.minutes} minutes` },
    '/concepts': { title: 'Key Concepts', sub: 'Quick reference for exam day' },
    '/practice-exam': { title: 'Practice Exam', sub: `${mocks} · ${blueprint.items} questions · timed or practice · ${blueprint.pass} to pass` },
    '/exam-day': { title: 'Exam Day Checklist', sub: 'One last gut-check before you sit the exam' },
    '/profile': { title: 'Profile', sub: 'Account & settings' },
    '/mobile': { title: 'Mobile App', sub: 'Download the iOS & Android companion' },
  }
}

function daysUntil(dateStr) {
  return Math.ceil((new Date(dateStr) - new Date()) / 86_400_000)
}

export default function PageTopbar({ onMenuClick }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { progress, setExamDate } = useProgress()
  const exam = useExam()
  const DOMAINS = exam.content.DOMAINS
  const [modalOpen, setModalOpen] = useState(false)
  const [dateInput, setDateInput] = useState(progress.examDate ?? '')

  // Derive title/sub from path, including dynamic /domain/:id
  let meta = routeMeta(exam)[location.pathname]
  if (!meta) {
    const domainMatch = location.pathname.match(/^\/domain\/(.+)$/)
    if (domainMatch) {
      const d = DOMAINS.find((x) => x.id === domainMatch[1])
      meta = d
        ? { title: d.name, sub: `D${d.num} of ${DOMAINS.length} · ${d.weight}% of exam` }
        : { title: 'Domain', sub: '' }
    } else {
      meta = { title: '', sub: '' }
    }
  }

  const examDays = progress.examDate ? daysUntil(progress.examDate) : null
  const examBtnLabel =
    examDays !== null
      ? examDays > 0
        ? `Exam: ${examDays}d`
        : 'Exam: Today!'
      : 'Exam day'
  const examBtnShort =
    examDays !== null
      ? examDays > 0 ? `${examDays}d` : 'Today!'
      : '—'

  function handleSave() {
    if (dateInput) setExamDate(dateInput)
    setModalOpen(false)
  }

  function handleClear() {
    setExamDate(null)
    setDateInput('')
    setModalOpen(false)
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="topbar-hamburger"
            onClick={onMenuClick}
            aria-label="Open menu"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <rect y="3" width="18" height="2" rx="1" fill="currentColor" />
              <rect y="8" width="18" height="2" rx="1" fill="currentColor" />
              <rect y="13" width="14" height="2" rx="1" fill="currentColor" />
            </svg>
          </button>
          <div>
            <h1 className="topbar-title">{meta.title}</h1>
            {meta.sub && <div className="topbar-sub">{meta.sub}</div>}
          </div>
        </div>
        <div className="topbar-right">
          <button className="top-btn topbar-ref-btn" onClick={() => navigate('/concepts')}>
            ✦ Reference
          </button>
          <button
            className="top-btn primary"
            onClick={() => { setDateInput(progress.examDate ?? ''); setModalOpen(true) }}
          >
            📅{' '}
            <span className="topbar-exam-long">{examBtnLabel}</span>
            <span className="topbar-exam-short">{examBtnShort}</span>
          </button>
        </div>
      </header>

      {modalOpen && (
        <div className="modal-veil" onClick={() => setModalOpen(false)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="modal-eyebrow">Exam date</div>
                <h2 className="modal-title">Set your {exam.blueprint.code} exam date</h2>
              </div>
              <button className="x-btn" onClick={() => setModalOpen(false)} aria-label="Close">×</button>
            </div>
            <div style={{ padding: '24px 28px' }}>
              <input
                type="date"
                className="input"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                min={new Date().toISOString().slice(0, 10)}
              />
            </div>
            <div className="modal-foot">
              <button className="primary-btn" onClick={handleSave} disabled={!dateInput}>
                Save date
              </button>
              {progress.examDate && (
                <button className="ghost-btn" onClick={handleClear}>
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
