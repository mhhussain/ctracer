import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useExam } from '../exams/ExamContext'
import Card from '../components/Card'
import DomainTag from '../components/DomainTag'

// Arc math for donut slices. Angles in degrees, -90 offset so first slice starts at top.
function arc(startDeg, endDeg) {
  const cx = 110, cy = 110, R = 88, r = 56
  const a1 = ((startDeg - 90) * Math.PI) / 180
  const a2 = ((endDeg - 90) * Math.PI) / 180
  const large = endDeg - startDeg > 180 ? 1 : 0
  const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1)
  const x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2)
  const x3 = cx + r * Math.cos(a2), y3 = cy + r * Math.sin(a2)
  const x4 = cx + r * Math.cos(a1), y4 = cy + r * Math.sin(a1)
  return `M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r} ${r} 0 ${large} 0 ${x4} ${y4} Z`
}

// Approximate points one item is worth in each domain (weight share of 1000 spread over its items).
const pointsPerItem = (d) => Math.round((d.weight * 10) / d.questions)

const NUM_WORD = { 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' }

function factsFor(CERT) {
  return [
    { k: 'Exam code', v: CERT.code },
    { k: 'Items', v: `${CERT.totalQuestions} items` },
    { k: 'Time', v: `${CERT.durationMin} minutes` },
    { k: 'Pass mark', v: `${CERT.passScaled} scaled (out of 1,000)` },
    { k: 'Fee', v: CERT.fee },
    { k: 'Audience', v: CERT.audience },
    { k: 'Delivery', v: CERT.delivery },
    { k: 'Results', v: CERT.scoring },
    { k: 'Valid for', v: CERT.validity },
    { k: 'Retakes', v: CERT.retakes },
    { k: 'Renewal', v: CERT.renewal },
    { k: 'Scenarios', v: CERT.scenarios },
    { k: 'Exam guide', v: CERT.guideNote },
  ].filter((f) => f.v)
}

const DRIFT_PREVIEW = 6

export default function ExamBlueprint() {
  const navigate = useNavigate()
  const { content } = useExam()
  const { CERT, DOMAINS, TASK_CONTENT, SCENARIO_ARCHETYPES, DOCS_DRIFT } = content
  const [hovered, setHovered] = useState(null)
  const [expanded, setExpanded] = useState('d1')
  const [showAllDrift, setShowAllDrift] = useState(false)
  const drift = showAllDrift ? DOCS_DRIFT : DOCS_DRIFT.slice(0, DRIFT_PREVIEW)
  const [first, last] = [DOMAINS[0], DOMAINS[DOMAINS.length - 1]]

  const totalWeight = DOMAINS.reduce((s, d) => s + d.weight, 0)
  const maxWeight = Math.max(...DOMAINS.map((d) => d.weight))
  const heaviest = DOMAINS.find((d) => d.weight === maxWeight)
  const taskCount = DOMAINS.reduce((s, d) => s + d.tasks.length, 0)
  const DOMAIN_MAP = Object.fromEntries(DOMAINS.map((d) => [d.id, d]))
  let acc = 0
  const slices = DOMAINS.map((d) => {
    const start = acc
    const end = acc + d.weight
    acc = end
    return { ...d, startDeg: (start / totalWeight) * 360, endDeg: (end / totalWeight) * 360 }
  })
  const FACTS = factsFor(CERT)
  const partsWord = NUM_WORD[DOMAINS.length] ?? DOMAINS.length

  return (
    <div className="screen-container">
      {/* Exam facts */}
      <section className="sec">
        <header className="sec-head">
          <div>
            <h2 className="sec-title">{CERT.name}</h2>
            <p className="sec-desc">
              {CERT.code} · {CERT.totalQuestions} items · {CERT.durationMin} min · pass at {CERT.passScaled} ·
              {' '}{DOMAINS.length} domains, {taskCount} task statements · guide {CERT.guideVersion}
            </p>
          </div>
        </header>
        <Card className="lr-facts">
          <dl className="lr-facts-grid">
            {FACTS.map(({ k, v }) => (
              <div key={k} className="lr-fact">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section className="sec">
        <div className="bp-grid">
          {/* Donut + legend */}
          <Card className="bp-donut">
            <div className="donut-wrap">
              <svg viewBox="0 0 220 220" width={220} height={220} aria-label="Domain weights">
                {slices.map((s) => (
                  <path
                    key={s.id}
                    d={arc(s.startDeg, s.endDeg)}
                    className={`donut-slice dtag-${s.color}${hovered === s.id ? ' is-hov' : hovered ? ' is-dim' : ''}`}
                    onMouseEnter={() => setHovered(s.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => setExpanded(s.id)}
                  />
                ))}
              </svg>
              <div className="donut-center">
                <div className="donut-c-1">{CERT.totalQuestions}</div>
                <div className="donut-c-2">questions</div>
              </div>
            </div>
            <div className="donut-legend">
              {DOMAINS.map((d) => (
                <button
                  key={d.id}
                  className={`legend-row${hovered === d.id ? ' is-hov' : ''}`}
                  onClick={() => setExpanded(d.id)}
                  onMouseEnter={() => setHovered(d.id)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <span className={`legend-sw dtag-${d.color}`} />
                  <span className="legend-num">D{d.num}</span>
                  <span className="legend-name">{d.short}</span>
                  <span className="legend-w">{d.weight}%</span>
                  <span className="legend-q">{d.questions}q</span>
                </button>
              ))}
            </div>
          </Card>

          {/* Weight bars */}
          <Card className="bp-bars">
            <h3>Weight & task statements</h3>
            <p className="muted-sm">
              Domain {heaviest.num} carries the most marks. Question counts are the split one {CERT.totalQuestions}-item
              practice paper uses.
            </p>
            <div className="bars">
              {DOMAINS.map((d) => (
                <div
                  key={d.id}
                  className="bar-row"
                  onMouseEnter={() => setHovered(d.id)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className="bar-row-head">
                    <span
                      className={`dtag dtag-${d.color}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/domain/${d.id}`)}
                    >
                      D{d.num}
                    </span>
                    <span className="lr-bar-name">{d.short}</span>
                    <span className={`pill ${d.weight === maxWeight ? 'pill-warn' : 'pill-dim'}`}>
                      {d.difficulty}
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill dtag-${d.color}`}
                      style={{ width: `${(d.weight / maxWeight) * 100}%` }}
                    />
                    <span className="bar-lab">
                      {d.weight}% · {d.questions} questions · {d.tasks.length} task statements
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Expandable domain cards with their task statements */}
        <div className="bp-expand">
          {DOMAINS.map((d) => {
            const isOpen = expanded === d.id
            return (
              <Card key={d.id} className={`exp-card${isOpen ? ' is-open' : ''}`}>
                <button className="exp-head" onClick={() => setExpanded(isOpen ? null : d.id)}>
                  <span className={`exp-stripe dtag-${d.color}`} />
                  <span className={`dtag dtag-${d.color}`}>D{d.num}</span>
                  <span className="exp-name">{d.name}</span>
                  <span className="exp-meta">
                    <span className="pill pill-dim">{d.tasks.length} tasks</span>
                    <span className="pill pill-dim">{d.questions}q</span>
                    <span className="pill pill-dim">{d.weight}%</span>
                  </span>
                  <span className="exp-chev">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div className="exp-body">
                    <p className="exp-blurb">{d.blurb}</p>
                    <div className="exp-cols">
                      <div>
                        <div className="col-head">Task statements</div>
                        <ul className="lr-ts-list">
                          {d.tasks.map((t) => (
                            <li key={t}>
                              <span className="lr-ts-id">{t}</span>
                              <span className="topic-name">{TASK_CONTENT[t]?.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        {d.antiPatterns.length > 0 && (
                          <>
                            <div className="col-head">Anti-patterns to know</div>
                            <ul className="anti-list">
                              {d.antiPatterns.map((ap, i) => (
                                <li key={i}><span className="anti-x">✕</span>{ap}</li>
                              ))}
                            </ul>
                          </>
                        )}
                        <button
                          className="link-btn"
                          style={{ marginTop: 12, display: 'block' }}
                          onClick={() => navigate(`/domain/${d.id}`)}
                        >
                          Open domain deep dive →
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      </section>

      {/* Item types + scoring */}
      <section className="sec">
        <div className="lr-two">
          <Card className="lr-card">
            <h3>Item types</h3>
            <p className="muted-sm">{CERT.itemTypes}.</p>
            <div className="lr-itemtypes">
              <div className="lr-itemtype">
                <div className="lr-itemtype-h">Single answer</div>
                <div className="lr-itemtype-b">Four options, one correct. Most items look like this.</div>
              </div>
              <div className="lr-itemtype">
                <div className="lr-itemtype-h">Multiple response</div>
                <div className="lr-itemtype-b">
                  Five options; the item says how many to pick, “Choose two” or “Choose three”.
                </div>
              </div>
            </div>
            <p className="lr-note">
              Treat multiple-response items as all-or-nothing: our practice papers give the mark only when every
              pick is right, so one wrong or missing choice scores zero for that item.
            </p>
          </Card>

          <Card className="lr-card">
            <h3>How scoring works</h3>
            <p className="muted-sm">
              Results come as a scaled score. This app estimates it by letting each domain contribute
              {' '}<code>weight × 1000 × share correct</code> and adding the {partsWord} parts. {CERT.passScaled} passes.
            </p>
            <table className="ref-tab lr-score-tab">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Weight</th>
                  <th>Max points</th>
                  <th>≈ per item</th>
                </tr>
              </thead>
              <tbody>
                {DOMAINS.map((d) => (
                  <tr key={d.id}>
                    <td><DomainTag domain={d} /> {d.short}</td>
                    <td>{d.weight}%</td>
                    <td>{d.weight * 10}</td>
                    <td>{pointsPerItem(d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="lr-note">
              Because points follow weight, a miss in D{first.num} costs about {pointsPerItem(first)} points while a
              miss in D{last.num} costs about {pointsPerItem(last)}. Getting 72% right in every domain lands exactly
              on {CERT.passScaled}.
            </p>
          </Card>
        </div>
      </section>

      {/* Scenario archetypes (only for exams whose guide publishes them) */}
      {SCENARIO_ARCHETYPES.length > 0 && (
      <section className="sec">
        <header className="sec-head">
          <div>
            <h2 className="sec-title">The {NUM_WORD[SCENARIO_ARCHETYPES.length] ?? SCENARIO_ARCHETYPES.length} scenario types</h2>
            <p className="sec-desc">
              Each sitting draws four of these, with several questions on each, so read the setup and its constraints
              before the first question.
            </p>
          </div>
        </header>
        <div className="lr-scen-grid">
          {SCENARIO_ARCHETYPES.map((s, i) => (
            <Card key={s.id} className="lr-scen">
              <div className="lr-scen-head">
                <span className="ref-num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
              </div>
              <p className="lr-scen-desc">{s.desc}</p>
              <div className="lr-scen-doms">
                {s.domains.map((id) => DOMAIN_MAP[id] && <DomainTag key={id} domain={DOMAIN_MAP[id]} />)}
              </div>
            </Card>
          ))}
        </div>
      </section>
      )}

      {/* Docs drift */}
      {DOCS_DRIFT.length > 0 && (
      <section className="sec">
        <header className="sec-head">
          <div>
            <h2 className="sec-title">Where current docs differ from the guide</h2>
            <p className="sec-desc">
              Anthropic's docs have moved on in {DOCS_DRIFT.length} places since the guide was written. On the exam,
              answer the guide's way.
            </p>
          </div>
        </header>
        <Card className="lr-drift">
          <ul className="lr-drift-list">
            {drift.map((x) => (
              <li key={x.topic} className="lr-drift-row">
                <div className="lr-drift-topic">{x.topic}</div>
                <div className="lr-drift-line"><span className="pill pill-accent">Exam guide</span> {x.guide}</div>
                <div className="lr-drift-line is-docs"><span className="pill pill-dim">Current docs</span> {x.docs}</div>
              </li>
            ))}
          </ul>
          {DOCS_DRIFT.length > DRIFT_PREVIEW && (
            <button className="link-btn lr-more" onClick={() => setShowAllDrift((v) => !v)}>
              {showAllDrift ? 'Show fewer' : `Show all ${DOCS_DRIFT.length} →`}
            </button>
          )}
        </Card>
      </section>
      )}
    </div>
  )
}
