import { useNavigate } from 'react-router-dom'
import { useProgress } from '../hooks/useProgress'
import { useExamStats } from '../hooks/useExamStats'
import { useExam } from '../exams/ExamContext'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import DomainTag from '../components/DomainTag'
import StatTile from '../components/StatTile'
import Pill from '../components/Pill'
import MobileAppPlug from '../components/MobileAppPlug'

const SCALE_MAX = 1000

function RingProgress({ pct }) {
  const r = 56
  const c = 2 * Math.PI * r
  const off = c - (pct / 100) * c
  return (
    <svg viewBox="0 0 140 140" width="140" height="140" className="ring">
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--border)" strokeWidth="10" />
      <circle
        cx="70" cy="70" r={r} fill="none" stroke="var(--accent)"
        strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={off}
        transform="rotate(-90 70 70)"
      />
    </svg>
  )
}

function studyLinks(DOMAINS, hasScenarios) {
  return [
    { to: '/blueprint', label: 'Exam Blueprint', meta: hasScenarios ? 'domains · scenarios' : 'domains · scoring' },
    ...DOMAINS.map((d) => ({ to: `/domain/${d.id}`, label: `D${d.num} ${d.short} deep dive`, meta: `${d.weight}%` })),
    { to: '/concepts', label: 'Key Concepts', meta: 'glossary · reference' },
  ]
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { progress, loading } = useProgress()
  const exam = useExamStats()
  const { content, papers: PAPERS } = useExam()
  const { CERT, DOMAINS, SCENARIO_ARCHETYPES } = content
  if (loading) return null
  const STUDY_LINKS = studyLinks(DOMAINS, SCENARIO_ARCHETYPES.length > 0)

  const hasMock = exam.bestScaled != null
  const ringPct = hasMock ? Math.round((exam.bestScaled / SCALE_MAX) * 100) : 0
  const hasDomainData = Object.keys(exam.domainAccuracy).length > 0

  return (
    <div className="screen">
      <div className="dash-grid">

        {/* Hero */}
        <Card className="hero">
          <div className="hero-l">
            <div className="hero-eyebrow">Active certification track</div>
            <h2 className="hero-title">{CERT.name}</h2>
            <div className="hero-meta">
              <span><span className="meta-k">Cost</span>{CERT.cost} {CERT.costNote}</span>
              <span><span className="meta-k">Format</span>{CERT.format}</span>
              <span><span className="meta-k">Duration</span>{CERT.duration}</span>
              <span><span className="meta-k">Pass</span>{CERT.passing}</span>
              {progress.examDate && (() => {
                const days = Math.ceil((new Date(progress.examDate) - new Date()) / 86_400_000)
                return (
                  <span>
                    <span className="meta-k">Exam in</span>
                    {days > 0 ? `${days} days` : 'Today!'}
                  </span>
                )
              })()}
            </div>
            <div className="hero-tags">
              <Pill tone="accent">Exam code {CERT.code}</Pill>
              <Pill tone="neutral" dim>Pearson VUE · proctored · no docs allowed</Pill>
              {CERT.registerUrl && <Pill tone="neutral" dim>Register via Anthropic Partner Academy</Pill>}
            </div>
          </div>
          <div className="hero-r">
            <div className="hero-ring">
              <RingProgress pct={ringPct} />
              <div className="hero-ring-label">
                {hasMock ? (
                  <>
                    <div className="hero-ring-num">{exam.bestScaled}</div>
                    <div className="hero-ring-sub">best mock</div>
                  </>
                ) : (
                  <div className="hero-ring-sub">No mock yet</div>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Stats row */}
        <div className="stat-row">
          <StatTile
            label="Mocks sat"
            value={`${exam.papersSat}/${exam.papersTotal}`}
            sub={`${exam.attempts} attempt${exam.attempts === 1 ? '' : 's'}`}
          />
          <StatTile
            label="Best score"
            value={hasMock ? exam.bestScaled : '—'}
            sub={hasMock ? (exam.bestPassed ? 'pass' : 'below pass') : 'no attempts yet'}
          />
          <StatTile label="Pass mark" value={CERT.passScaled} sub={`out of ${SCALE_MAX}`} />
          <StatTile
            label="Timed pass"
            value={exam.passedTimed ? 'Yes' : 'Not yet'}
            sub={`${CERT.passScaled}+ on a timed mock`}
          />
        </div>

        {/* Domain accuracy */}
        <Card className="dom-prog">
          <div className="card-head">
            <h3>Accuracy by exam domain</h3>
            <button className="link-btn" onClick={() => navigate('/blueprint')}>Exam blueprint →</button>
          </div>
          {!hasDomainData && (
            <p className="muted-sm">Sit a mock exam to see how you score in each domain.</p>
          )}
          <div className="dom-prog-list">
            {DOMAINS.map((d) => {
              const acc = exam.domainAccuracy[d.id]
              return (
                <button
                  key={d.id}
                  className="dom-row"
                  onClick={() => navigate(`/domain/${d.id}`)}
                >
                  <div className="dom-row-l">
                    <DomainTag domain={d} />
                    <span className="dom-row-name">{d.name}</span>
                  </div>
                  <div className="dom-row-bar">
                    <ProgressBar value={acc ? acc.pct : 0} color={d.color} height={5} />
                  </div>
                  <div className="dom-row-r">
                    <span className="dom-row-pct">{acc ? `${acc.pct}%` : '—'}</span>
                    <span className="dom-row-q">{d.questions}q · {d.weight}%</span>
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Mock exams */}
        <Card className="dash-mocks">
          <div className="card-head">
            <h3>Mock exams</h3>
            <Pill tone="accent">{exam.papersSat}/{exam.papersTotal} sat</Pill>
          </div>
          <div className="dash-mock-list">
            {!PAPERS.length && (
              <p className="muted-sm">Mock papers for {CERT.code} are coming. Start with the study material below.</p>
            )}
            {PAPERS.map((p) => {
              const best = exam.bestByPaper[p.id]
              return (
                <button key={p.id} className="dash-mock-row" onClick={() => navigate('/practice-exam')}>
                  <span className="dash-mock-l">
                    <span className="dash-mock-name">{p.title}</span>
                    <span className="dash-mock-sub">
                      {p.scenarios.length ? `${p.scenarios.length} scenarios · ` : ''}{p.questionCount} questions
                    </span>
                  </span>
                  {best ? (
                    <Pill tone={best.pass ? 'ok' : 'warn'}>Best {best.scaled}</Pill>
                  ) : (
                    <Pill tone="neutral" dim>Not sat</Pill>
                  )}
                </button>
              )
            })}
          </div>
          <button className="primary-btn" onClick={() => navigate('/practice-exam')}>
            Open practice exam →
          </button>
        </Card>

        {/* Study material */}
        <Card className="dash-study">
          <div className="card-head">
            <h3>Study material</h3>
            <button className="link-btn" onClick={() => navigate('/blueprint')}>Start with the blueprint →</button>
          </div>
          <div className="dash-study-grid">
            {STUDY_LINKS.map((l) => (
              <button key={l.to} className="lb-row" onClick={() => navigate(l.to)}>
                <span className="lb-row-l">{l.label}</span>
                <span className="lb-row-r">{l.meta} →</span>
              </button>
            ))}
          </div>
        </Card>

        <MobileAppPlug />

      </div>
    </div>
  )
}
