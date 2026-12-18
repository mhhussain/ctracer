import { useNavigate } from 'react-router-dom'
import { useExam } from '../exams/ExamContext'
import Checkbox from '../components/Checkbox'
import Card from '../components/Card'
import { useProgress } from '../hooks/useProgress'
import { useExamStats } from '../hooks/useExamStats'

// x1 and x2 are tracked from mock exam attempts; the rest are ticked by hand.
const AUTO_ITEMS = ['x1', 'x2']

export default function ExamDayChecklist() {
  const navigate = useNavigate()
  const { progress, toggleExamDay } = useProgress()
  const exam = useExamStats()
  const { content, blueprint } = useExam()
  const { CERT, EXAM_DAY_CHECKLIST, EXAM_FACTS, SCENARIO_ARCHETYPES } = content

  const x1 = exam.allPapersSat
  const x2 = exam.passedTimed

  const checked = (item) => {
    if (item.id === 'x1') return x1
    if (item.id === 'x2') return x2
    return !!progress.exam_day?.[item.id]
  }

  const doneCount = EXAM_DAY_CHECKLIST.filter((c) => checked(c)).length
  const allDone = doneCount === EXAM_DAY_CHECKLIST.length

  return (
    <div className="screen-container">
      <section className="sec">
        <header className="sec-head">
          <div>
            <h2 className="sec-title">Exam day</h2>
            <p className="sec-desc">One last gut-check before you sit the exam.</p>
          </div>
        </header>
      </section>

      <Card className={`exam-hero${allDone ? ' is-ready' : ''}`}>
        <div className="exam-hero-l">
          <div className="exam-hero-eyebrow">Exam logistics</div>
          <div className="exam-meta">
            <div className="exam-meta-cell">
              <div className="emc-l">Duration</div>
              <div className="emc-v">{EXAM_FACTS.minutes} min</div>
            </div>
            <div className="exam-meta-cell">
              <div className="emc-l">Questions</div>
              <div className="emc-v">{EXAM_FACTS.items}</div>
            </div>
            <div className="exam-meta-cell">
              <div className="emc-l">Passing</div>
              <div className="emc-v">{EXAM_FACTS.pass} / {blueprint.scale[1]}</div>
            </div>
            <div className="exam-meta-cell">
              <div className="emc-l">Reference</div>
              <div className="emc-v">None allowed</div>
            </div>
          </div>
        </div>
        <div className="exam-hero-r">
          <div className="exam-ready">
            <div className="exam-ready-pct">
              {Math.round((doneCount / EXAM_DAY_CHECKLIST.length) * 100)}%
            </div>
            <div className="exam-ready-l">{doneCount} / {EXAM_DAY_CHECKLIST.length} ready</div>
          </div>
        </div>
      </Card>

      <div className="exam-cols">
        <Card className="exam-list">
          <h3>Pre-exam readiness</h3>
          <div className="exam-list-body">
            {EXAM_DAY_CHECKLIST.map((item) => {
              const isAuto = AUTO_ITEMS.includes(item.id)
              const isChecked = checked(item)
              return (
                <div key={item.id} className={`exam-row${item.critical ? ' is-critical' : ''}`}>
                  <Checkbox
                    checked={isChecked}
                    onChange={isAuto ? undefined : () => toggleExamDay(item.id)}
                    disabled={isAuto}
                    label={item.label}
                    sub={isAuto ? 'auto-tracked from your mock exam results' : null}
                  />
                  <div className="exam-row-r">
                    <span className={`pill ${item.critical ? 'pill-warn' : 'pill-dim'}`}>
                      {item.critical ? 'Required' : 'Recommended'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="exam-expect">
          <h3>What to expect</h3>
          <ul className="expect-list">
            {SCENARIO_ARCHETYPES.length > 0 && (
              <li>
                Questions are scenario-based: each sitting uses {blueprint.scenariosPerPaper} of the{' '}
                {SCENARIO_ARCHETYPES.length} scenario types, with several questions on each
              </li>
            )}
            <li>
              Two item types: single answer, and multiple response where the item states how many options
              to pick
            </li>
            <li>{EXAM_FACTS.items} items in {EXAM_FACTS.minutes} minutes</li>
            <li>
              Scaled score from {blueprint.scale[0]} to {blueprint.scale[1].toLocaleString('en-US')}; you need{' '}
              {EXAM_FACTS.pass} to pass, and results show percent correct per domain
            </li>
            <li>No reference materials allowed — review Key Concepts beforehand</li>
          </ul>
          <div className="expect-foot">
            {CERT.registerUrl && (
              <a
                className="primary-btn"
                href={CERT.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Register at Skilljar ↗
              </a>
            )}
            <button className="ghost-btn" onClick={() => navigate('/concepts')}>
              Open quick reference →
            </button>
          </div>
        </Card>
      </div>
    </div>
  )
}
