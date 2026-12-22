import { NavLink } from 'react-router-dom'
import { useTheme } from '../hooks/useTheme'
import { useProgress } from '../hooks/useProgress'
import { useExamStats } from '../hooks/useExamStats'
import { useAuth } from '../hooks/useAuth'
import ProgressBar from './ProgressBar'
import { useExam } from '../exams/ExamContext'

const GENERAL_ITEMS = [
  { to: '/', label: 'Dashboard', glyph: '◉', end: true },
  { to: '/blueprint', label: 'Exam Blueprint', glyph: '◐' },
]

const PREP_ITEMS = [
  { to: '/concepts', label: 'Key Concepts', glyph: '≡' },
  { to: '/practice-exam', label: 'Practice Exam', glyph: '◆' },
  { to: '/exam-day', label: 'Exam Day', glyph: '★' },
  { to: '/mobile', label: 'Mobile App', glyph: '▢' },
]

function SidebarExamBar({ examDate }) {
  const daysLeft = Math.ceil((new Date(examDate) - new Date()) / 86_400_000)
  const totalDays = 42
  const elapsed = totalDays - Math.max(daysLeft, 0)
  const pct = Math.min(Math.round((elapsed / totalDays) * 100), 100)
  const color = daysLeft > 14 ? 'accent' : 'amber'
  const label = daysLeft > 0 ? `${daysLeft}d` : 'Today!'
  return (
    <>
      <div className="sb-foot-row">
        <span>Exam in</span>
        <span className="sb-foot-pct">{label}</span>
      </div>
      <ProgressBar value={pct} color={color} height={4} />
    </>
  )
}

export default function Sidebar({ isOpen = false, onClose = () => {} }) {
  const { theme, toggleTheme } = useTheme()
  const { progress } = useProgress()
  const exam = useExamStats()
  const { user } = useAuth()
  const { examId, setExamId, exams, content } = useExam()
  const { CERT, DOMAINS } = content
  const mockPct = exam.papersTotal > 0 ? Math.round((exam.papersSat / exam.papersTotal) * 100) : 0

  return (
    <aside className={`sidebar${isOpen ? ' is-open' : ''}`}>
      <div className="sb-brand">
        <div className="sb-logo">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <rect x="2" y="2" width="20" height="20" rx="5" fill="var(--accent)" opacity="0.16" />
            <path
              d="M7 12.5 L10 16 L17 8"
              stroke="var(--accent)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="sb-brand-text">
          <div className="sb-brand-1">Exam Prep</div>
          <div className="sb-brand-2">{CERT.name}</div>
          <select
            className="sb-exam-select"
            aria-label="Certification exam"
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
          >
            {exams.map((b) => (
              <option key={b.examId} value={b.examId}>{b.code} · {b.short}</option>
            ))}
          </select>
        </div>
      </div>

      <nav className="sb-nav">
        <div className="sb-group-label">General</div>
        {GENERAL_ITEMS.map(({ to, label, glyph, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sb-item${isActive ? ' is-active' : ''}`}
            onClick={onClose}
          >
            <span className="sb-glyph">{glyph}</span>
            <span>{label}</span>
          </NavLink>
        ))}

        <div className="sb-group-label">Domain deep dives</div>
        {DOMAINS.map((d) => (
          <NavLink
            key={d.id}
            to={`/domain/${d.id}`}
            className={({ isActive }) => `sb-item sb-item-sub${isActive ? ' is-active' : ''}`}
            onClick={onClose}
          >
            <span className={`sb-domain-dot dtag-${d.color}`} />
            <span className="sb-domain-num">D{d.num}</span>
            <span>{d.short}</span>
            <span className="sb-domain-w">{d.weight}%</span>
          </NavLink>
        ))}

        <div className="sb-group-label">Prep finish</div>
        {PREP_ITEMS.map(({ to, label, glyph }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sb-item${isActive ? ' is-active' : ''}`}
            onClick={onClose}
          >
            <span className="sb-glyph">{glyph}</span>
            <span>{label}</span>
          </NavLink>
        ))}

        <NavLink
          to="/profile"
          className={({ isActive }) => `sb-item${isActive ? ' is-active' : ''}`}
          style={{ marginTop: 'auto' }}
          onClick={onClose}
        >
          <span className="sb-glyph">👤</span>
          <span>{user ? (user.displayName || user.email) : 'Log in'}</span>
        </NavLink>
      </nav>

      <div className="sb-foot">
        <div className="sb-foot-row">
          <span>Mocks sat</span>
          <span className="sb-foot-pct">{exam.papersSat}/{exam.papersTotal}</span>
        </div>
        <ProgressBar value={mockPct} color="accent" height={4} />
        {progress.examDate && <SidebarExamBar examDate={progress.examDate} />}
        <div className="sb-foot-meta">
          <span>
            {exam.bestScaled != null
              ? `Best ${exam.bestScaled} / 1000`
              : exam.papersTotal ? 'No mock sat yet' : 'Mock papers coming'}
          </span>
        </div>
        <button
          className="sidebar-theme-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? '☀' : '🌙'}
        </button>
      </div>
    </aside>
  )
}
