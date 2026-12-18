import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { DOMAINS, COURSES, PROJECTS } from '../data/index'
import { TASK_CONTENT, DECISION_RULES, EXAM_TRAPS } from '../data/curriculum'

function TaskStatement({ id, color, open, onToggle }) {
  const t = TASK_CONTENT[id]
  if (!t) return null
  return (
    <div className={`card lr-task${open ? ' is-open' : ''}`}>
      <button
        className="lr-task-head"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`ts-${id}`}
      >
        <span className={`exp-stripe dtag-${color}`} />
        <span className={`dtag dtag-${color}`}>{id}</span>
        <span className="lr-task-title">{t.title}</span>
        <span className="exp-chev">{open ? '−' : '+'}</span>
      </button>
      <p className="lr-task-summary">{t.summary}</p>
      {open && (
        <div className="lr-task-body" id={`ts-${id}`}>
          <div>
            <div className="col-head">Key rules</div>
            <ul className="topic-list">
              {t.keyRules.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
          <div>
            <div className="col-head">Anti-patterns</div>
            <ul className="anti-list">
              {t.antiPatterns.map((ap) => (
                <li key={ap}><span className="anti-x">✕</span>{ap}</li>
              ))}
            </ul>
          </div>
          <div className="lr-task-tips">
            <div className="col-head">Exam tips</div>
            <ul className="lr-tip-list">
              {t.examTips.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default function DomainDeepDive() {
  const { id } = useParams()
  const navigate = useNavigate()

  const domain = DOMAINS.find(d => d.id === id) ?? DOMAINS[0]
  const idx = DOMAINS.findIndex(d => d.id === domain.id)
  const prev = DOMAINS[(idx - 1 + DOMAINS.length) % DOMAINS.length]
  const next = DOMAINS[(idx + 1) % DOMAINS.length]
  const rules = DECISION_RULES[domain.id] ?? []
  const traps = EXAM_TRAPS[domain.id] ?? []

  // Open task statements, keyed by domain so switching domains starts collapsed.
  const [openState, setOpenState] = useState({ domain: domain.id, ids: [] })
  const openIds = openState.domain === domain.id ? openState.ids : []
  const allOpen = openIds.length === domain.tasks.length
  const toggle = (tid) =>
    setOpenState({
      domain: domain.id,
      ids: openIds.includes(tid) ? openIds.filter(x => x !== tid) : [...openIds, tid],
    })
  const toggleAll = () => setOpenState({ domain: domain.id, ids: allOpen ? [] : [...domain.tasks] })

  return (
    <div className="screen-container">
      <section className="sec">
        <header className="sec-head">
          <div>
            <h2 className="sec-title">{domain.name}</h2>
            <p className="sec-desc">
              D{domain.num} of {DOMAINS.length} · {domain.weight}% of exam · {domain.tasks.length} task statements
            </p>
          </div>
        </header>
      </section>

      {/* 1. Domain hero */}
      <div className="dom-hero">
        <div className={`dom-hero-stripe dtag-${domain.color}`} />
        <div className="dom-hero-l">
          <div className="dom-hero-eyebrow">
            <span className={`legend-sw dtag-${domain.color}`} />
            <span>Domain {domain.num} of {DOMAINS.length}</span>
            <span className={`pill ${idx === 0 ? 'pill-warn' : 'pill-dim'}`}>{domain.difficulty}</span>
          </div>
          <h1 className="dom-hero-title">{domain.name}</h1>
          <p className="dom-hero-blurb">{domain.blurb}</p>
        </div>
        <div className="dom-hero-r">
          <div className="dh-stat">
            <div className="dh-stat-v">
              {domain.weight}<span className="dh-stat-u">%</span>
            </div>
            <div className="dh-stat-l">of exam</div>
          </div>
          <div className="dh-stat">
            <div className="dh-stat-v">{domain.questions}</div>
            <div className="dh-stat-l">questions</div>
          </div>
          <div className="dh-stat">
            <div className="dh-stat-v">{domain.tasks.length}</div>
            <div className="dh-stat-l">task statements</div>
          </div>
          <div className="dh-stat">
            <div className="dh-stat-v">P{domain.phase}</div>
            <div className="dh-stat-l">study phase</div>
          </div>
        </div>
      </div>

      {/* 2. Task statements */}
      <section className="sec">
        <header className="sec-head">
          <div>
            <h2 className="sec-title">Task statements</h2>
            <p className="sec-desc">What the exam guide says you must be able to do. Open one for rules, traps and tips.</p>
          </div>
          <button className="ghost-btn-sm" onClick={toggleAll}>
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </header>
        <div className="lr-task-list">
          {domain.tasks.map(tid => (
            <TaskStatement
              key={tid}
              id={tid}
              color={domain.color}
              open={openIds.includes(tid)}
              onToggle={() => toggle(tid)}
            />
          ))}
        </div>
      </section>

      {/* 3. Decision rules + traps */}
      <div className="lr-two lr-gap-b">
        <div className="card lr-card">
          <h3>Decision rules</h3>
          <p className="muted-sm">If the question describes this, the answer is usually that.</p>
          <table className="ref-tab lr-rules-tab">
            <thead>
              <tr><th>If the scenario says…</th><th>Reach for…</th></tr>
            </thead>
            <tbody>
              {rules.map(r => (
                <tr key={r.when}>
                  <td>{r.when}</td>
                  <td className="ref-use">{r.then}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card lr-card">
          <h3>Exam traps</h3>
          <p className="muted-sm">Tempting answers that are wrong, and what to pick instead.</p>
          <ul className="lr-trap-list">
            {traps.map(t => (
              <li key={t.trap}>
                <div className="lr-trap"><span className="anti-x">✕</span>{t.trap}</div>
                <div className="lr-instead"><span className="lr-ok">✓</span>{t.instead}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 4. Build + where to study */}
      <div className="dom-grid">
        <div className="card dom-build">
          <h3>What to build</h3>
          <ol className="build-list">
            {domain.build.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ol>
        </div>

        <div className="card dom-links">
          <h3>Where to study</h3>
          <div className="link-block">
            <div className="lb-head">Phase</div>
            <button className="lb-row" onClick={() => navigate('/plan')}>
              <span className="lb-row-l">Phase {domain.phase} — study plan</span>
              <span className="lb-row-r">→</span>
            </button>
          </div>
          <div className="link-block">
            <div className="lb-head">Courses</div>
            {COURSES.filter(c => c.domains.includes(domain.id)).map(c => (
              <button key={c.id} className="lb-row" onClick={() => navigate('/courses')}>
                <span className="lb-row-l">{c.name}</span>
                <span className="lb-row-r">{c.hours}h →</span>
              </button>
            ))}
          </div>
          <div className="link-block">
            <div className="lb-head">Projects</div>
            {PROJECTS.filter(p => p.domains.includes(domain.id)).map(p => (
              <button key={p.id} className="lb-row" onClick={() => navigate('/projects')}>
                <span className="lb-row-l">{p.name}</span>
                <span className="lb-row-r">{p.complexity} →</span>
              </button>
            ))}
          </div>
          <div className="link-block">
            <div className="lb-head">Terms</div>
            <button className="lb-row" onClick={() => navigate(`/concepts?domain=${domain.id}`)}>
              <span className="lb-row-l">Glossary for D{domain.num}</span>
              <span className="lb-row-r">→</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5. Domain navigation */}
      <div className="dom-nav">
        <button className="dom-nav-btn" onClick={() => navigate(`/domain/${prev.id}`)}>
          ← <span className="dom-nav-eyebrow">D{prev.num}</span> {prev.short}
        </button>
        <button className="dom-nav-btn dom-nav-r" onClick={() => navigate(`/domain/${next.id}`)}>
          {next.short} <span className="dom-nav-eyebrow">D{next.num}</span> →
        </button>
      </div>
    </div>
  )
}
