// web/src/screens/PracticeExam.jsx
// Practice Exam hub controller. Ported from
// docs/superpowers/specs/practice-exam-design/practice-screen.jsx (ScreenPractice),
// using real auth (useAuth) and real persistence (useExamAttempts).
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useExamAttempts, bestTimed } from '../hooks/useExamAttempts'
import { useExam } from '../exams/ExamContext'
import { PAPERS_BY_EXAM } from '../data/papers.generated'
import { EXAM_SOURCE, getBlueprint } from '../lib/examEngine'
import { isV2, isAnswered, examIdOf } from '../lib/attemptModel'
import PracticeHub from '../components/practice/PracticeHub'
import ExamRunner from '../components/practice/ExamRunner'
import ResultsReview from '../components/practice/ResultsReview'
import HistoryView from '../components/practice/HistoryView'
import LeaderboardView from '../components/practice/LeaderboardView'
import PostModal from '../components/practice/PostModal'

const PREVIEW = EXAM_SOURCE === 'bundled'
const titleOf = (examId, id) => PAPERS_BY_EXAM[examId]?.find((p) => p.id === id)?.title

export default function PracticeExam() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { examId, blueprint, papers, exams, setExamId } = useExam()
  const ex = useExamAttempts()
  const { attempts, leaderboard, posted: localPosted } = ex
  // One attempt can be in progress at a time, for any exam. Run it only under its own exam.
  const active = ex.active && examIdOf(ex.active) === examId ? ex.active : null
  const elsewhere = ex.active && !active ? getBlueprint(examIdOf(ex.active)) : null

  const [sub, setSub] = useState('hub') // hub | runner | results | history | leaderboard
  const [review, setReview] = useState(null)
  const [current, setCurrent] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [postOpen, setPostOpen] = useState(false)

  // route to runner whenever an attempt is active
  useEffect(() => {
    if (active && !active.submitted) {
      setSub('runner')
      setCurrent(0)
    }
  }, [active?.id])

  // the runner's attempt went away (discarded, or the exam was switched): back to the hub
  useEffect(() => {
    if (!active && sub === 'runner') setSub('hub')
  }, [active, sub])

  // timed countdown + auto-submit
  useEffect(() => {
    if (!active || active.mode !== 'timed' || active.submitted) return
    const id = setInterval(() => {
      const left = Math.ceil((active.createdAt + active.durationMs - Date.now()) / 1000)
      setNow(Date.now())
      if (left <= 0) {
        clearInterval(id)
        doSubmit()
      }
    }, 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id])

  const secondsLeft =
    active && active.mode === 'timed'
      ? Math.max(0, Math.ceil((active.createdAt + active.durationMs - now) / 1000))
      : null

  // Headline stats use attempts on the current (v2) bank; older attempts stay in History.
  const stats = useMemo(() => {
    const v2 = attempts.filter(isV2)
    if (!v2.length) return { attempts: 0, best: null, bestPass: false, last: null, perDomain: null }
    const best = v2.reduce((b, a) => (a.score.scaled > b.score.scaled ? a : b))
    const last = v2.slice().sort((a, b) => b.submittedAt - a.submittedAt)[0]
    return {
      attempts: v2.length,
      best: best.score.scaled,
      bestPass: best.score.pass,
      last: last.score.scaled,
      perDomain: best.score.perDomain,
    }
  }, [attempts])

  const bestByPaper = useMemo(() => {
    const out = {}
    attempts.filter(isV2).forEach((a) => {
      if (a.paperId && (out[a.paperId] == null || a.score.scaled > out[a.paperId])) out[a.paperId] = a.score.scaled
    })
    return out
  }, [attempts])

  // The live Firestore leaderboard (from the hook) is the source of truth; your
  // own row is flagged isYou. Fall back to a locally-posted entry so a fresh post
  // surfaces immediately, before the Firestore snapshot lands.
  const board = useMemo(() => {
    if (localPosted && !leaderboard.some((e) => e.isYou)) {
      return [...leaderboard, { ...localPosted, isYou: true }]
        .sort((a, b) => b.score - a.score || new Date(a.date) - new Date(b.date))
    }
    return leaderboard
  }, [leaderboard, localPosted])

  // "Have I posted?" — prefer the live board's own row, fall back to local state.
  const posted = useMemo(() => board.find((e) => e.isYou) || localPosted || null, [board, localPosted])

  const yourBest = useMemo(() => {
    const b = bestTimed(attempts, examId)
    return b ? b.score.pct : null
  }, [attempts, examId])

  // ---- actions ----
  function handleStart(mode, paperId) {
    if (mode === 'timed' && !user && !PREVIEW) {
      navigate('/profile') // timed mode is sign-in gated; send to the real auth screen
      return
    }
    ex.startAttempt(mode, paperId).catch(() => {
      window.alert('The exam could not be loaded. Check your connection and try again.')
    })
  }
  async function doSubmit() {
    let record
    try {
      record = await ex.submit()
    } catch {
      window.alert('Your answers could not be submitted. Check your connection and try again.')
      return
    }
    if (record) {
      setReview(record)
      setSub('results')
    } else {
      setSub('hub')
    }
  }
  function handleSubmit() {
    if (!active) return
    const unanswered = active.instances.filter((q, i) => !isAnswered(q, active.answers[i])).length
    if (unanswered > 0 && active.mode === 'timed') {
      if (!window.confirm(`${unanswered} question(s) are unanswered. Submit anyway?`)) return
    }
    doSubmit()
  }
  function handleExit() {
    if (window.confirm('Exit and discard this attempt? Your progress will be lost.')) {
      ex.discardActive()
      setSub('hub')
    }
  }

  // ---- runner is full-focus ----
  if (sub === 'runner' && active) {
    return (
      <div className="screen pe-screen pe-screen-runner">
        <ExamRunner
          attempt={active}
          current={current}
          secondsLeft={secondsLeft}
          onSelect={(pos) => ex.select(current, pos)}
          onCheck={() => ex.check(current)}
          onFlag={() => ex.flag(current)}
          onNav={(i) => setCurrent(i)}
          onPrev={() => setCurrent((c) => Math.max(0, c - 1))}
          onNext={() => setCurrent((c) => Math.min(active.instances.length - 1, c + 1))}
          onSubmit={handleSubmit}
          onExit={handleExit}
        />
      </div>
    )
  }

  const otherExams = exams.filter((b) => b.examId !== examId && (PAPERS_BY_EXAM[b.examId] ?? []).length)

  return (
    <div className="screen pe-screen">
      {elsewhere ? (
        <div className="card pe-lb-banner pe-elsewhere">
          <div>
            <div className="pe-lb-banner-title">You have an unfinished {elsewhere.code} attempt</div>
            <div className="pe-lb-banner-sub">
              Switch back to {elsewhere.code} to carry on, or discard it to start a {blueprint.code} paper.
            </div>
          </div>
          <div className="pe-lb-banner-actions">
            <button className="primary-btn-sm" onClick={() => setExamId(elsewhere.examId)}>Switch to {elsewhere.code}</button>
            <button className="ghost-btn-sm" onClick={() => { if (window.confirm('Discard the unfinished attempt?')) ex.discardActive() }}>Discard</button>
          </div>
        </div>
      ) : null}
      <div className="pe-subnav">
        <div className="pe-tabs">
          {[
            { id: 'hub', label: 'Overview' },
            { id: 'history', label: 'History' },
            { id: 'leaderboard', label: 'Leaderboard' },
          ].map((tb) => (
            <button
              key={tb.id}
              className={`pe-tab ${sub === tb.id || (sub === 'results' && tb.id === 'hub') ? 'is-active' : ''}`}
              onClick={() => setSub(tb.id)}
            >
              {tb.label}
            </button>
          ))}
        </div>
        <div className="pe-auth">
          {user ? (
            <span className="pe-auth-who">
              <span className="pe-auth-dot" />
              {user.displayName || user.email}
            </span>
          ) : (
            <button className="ghost-btn-sm" onClick={() => navigate('/profile')}>Sign in</button>
          )}
        </div>
      </div>

      {sub === 'hub' && !papers.length ? (
        <div className="card pe-empty pe-empty-lg pe-coming">
          <div className="pe-empty-glyph">◇</div>
          <div className="pe-empty-title">Mock papers for this exam are coming</div>
          <div className="pe-empty-sub">
            The {blueprint.code} mock exams ({blueprint.items} items, {blueprint.minutes} minutes, {blueprint.pass} to
            pass) are being written. The study material for every domain is already in the sidebar.
          </div>
          {otherExams.length ? (
            <div className="pe-coming-actions">
              {otherExams.map((b) => (
                <button key={b.examId} className="ghost-btn-sm" onClick={() => setExamId(b.examId)}>
                  Practise {b.code} instead
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {sub === 'hub' && papers.length ? (
        <PracticeHub
          stats={stats}
          blueprint={blueprint}
          papers={papers}
          bestByPaper={bestByPaper}
          signedIn={!!user}
          timedNeedsSignIn={!PREVIEW}
          preview={PREVIEW}
          onStart={handleStart}
          onSignIn={() => navigate('/profile')}
          onGoto={(v) => setSub(v)}
        />
      ) : null}

      {sub === 'results' && review ? (
        <ResultsReview
          attempt={{ ...review, paperTitle: review.paperTitle || titleOf(examIdOf(review), review.paperId) }}
          posted={posted}
          onPost={() => setPostOpen(true)}
          onRetake={examIdOf(review) === examId ? () => handleStart(review.mode, review.paperId) : null}
          onHome={() => setSub('hub')}
          onLeaderboard={() => setSub('leaderboard')}
        />
      ) : null}

      {sub === 'history' ? (
        <HistoryView
          attempts={attempts}
          passScaled={blueprint.pass}
          onOpen={(a) => { setReview(a); setSub('results') }}
          onStart={() => setSub('hub')}
        />
      ) : null}

      {sub === 'leaderboard' ? (
        <LeaderboardView
          board={board}
          you={posted}
          yourBest={yourBest}
          examCode={blueprint.code}
          onOpenPost={() => setPostOpen(true)}
          onUnpost={() => { if (window.confirm('Remove your score from the leaderboard?')) ex.unpost() }}
        />
      ) : null}

      {postOpen ? (
        <PostModal
          score={yourBest}
          defaultHandle={posted?.handle && posted.handle !== 'Anonymous' ? posted.handle : (user?.displayName || '')}
          defaultAnon={posted?.anon || false}
          onClose={() => setPostOpen(false)}
          onPost={(handle, anon) => { ex.postToLeaderboard(handle, anon); setPostOpen(false); setSub('leaderboard') }}
        />
      ) : null}
    </div>
  )
}
