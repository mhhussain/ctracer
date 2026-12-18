import { useState } from 'react';
import { PASS_SCALED, DURATION_MIN, ARCHETYPES } from '../../lib/examEngine';
import DomainBars from './DomainBars';

export default function PracticeHub({ stats, papers, bestByPaper = {}, signedIn, timedNeedsSignIn = true, preview = false, onStart, onSignIn, onGoto }) {
  const [mode, setMode] = useState("practice");
  const hasHistory = stats.attempts > 0;
  const locked = mode === "timed" && timedNeedsSignIn && !signedIn;

  return (
    <div className="pe-hub">
      {preview ? (
        <div className="pe-preview-note">
          Preview build: questions are bundled into the page and timed runs are scored in your browser. Leaderboard posting is off.
        </div>
      ) : null}

      <div className="pe-modes" role="radiogroup" aria-label="Exam mode">
        <button
          className={`pe-mode pe-mode-timed ${mode === "timed" ? "is-selected" : ""}`}
          role="radio" aria-checked={mode === "timed"}
          onClick={() => setMode("timed")}
        >
          <div className="pe-mode-head">
            <div className="pe-mode-eyebrow">Mode 01</div>
            <h3 className="pe-mode-title">Timed Exam</h3>
            {timedNeedsSignIn && !signedIn ? <span className="pe-lock">🔒 Sign-in required</span> : <span className="pe-mode-badge">{preview ? "Scored in browser" : "Leaderboard eligible"}</span>}
          </div>
          <p className="pe-mode-desc">
            One full paper: four scenarios, 60 questions and a {DURATION_MIN}-minute countdown, with no feedback until you submit. Closest to the real exam.
          </p>
          <ul className="pe-mode-facts">
            <li><span>60</span> questions</li>
            <li><span>{DURATION_MIN}</span> minutes</li>
            <li><span>{PASS_SCALED}</span> / 1000 to pass</li>
          </ul>
        </button>

        <button
          className={`pe-mode pe-mode-practice ${mode === "practice" ? "is-selected" : ""}`}
          role="radio" aria-checked={mode === "practice"}
          onClick={() => setMode("practice")}
        >
          <div className="pe-mode-head">
            <div className="pe-mode-eyebrow">Mode 02</div>
            <h3 className="pe-mode-title">Practice</h3>
            <span className="pe-mode-badge ghost">No sign-in needed</span>
          </div>
          <p className="pe-mode-desc">
            The same papers, untimed. After each answer you see why every option is right or wrong, plus notes where current docs differ from the exam guide.
          </p>
          <ul className="pe-mode-facts">
            <li><span>60</span> questions</li>
            <li><span>∞</span> untimed</li>
            <li><span>★</span> instant feedback</li>
          </ul>
        </button>
      </div>

      <div className="pe-papers">
        <div className="card-head">
          <h3>Choose a paper</h3>
          <span className="muted-xs">Each paper has 4 scenarios and follows the official domain weights</span>
        </div>
        <div className="pe-paper-grid">
          {papers.map((p) => {
            const best = bestByPaper[p.id];
            return (
              <div key={p.id} className="pe-paper">
                <div className="pe-paper-top">
                  <h4 className="pe-paper-title">{p.title}</h4>
                  {best != null ? (
                    <span className={`pe-pill ${best >= PASS_SCALED ? "pass" : "fail"}`}>Best {best}</span>
                  ) : null}
                </div>
                <p className="pe-paper-blurb">{p.blurb}</p>
                <ul className="pe-paper-scens">
                  {p.scenarios.map((s) => (
                    <li key={s.id} title={ARCHETYPES[s.archetype]}>{s.title}</li>
                  ))}
                </ul>
                {locked ? (
                  <button className="ghost-btn-sm pe-paper-cta" onClick={onSignIn}>Sign in to start →</button>
                ) : (
                  <button className="primary-btn-sm pe-paper-cta" onClick={() => onStart(mode, p.id)}>
                    {mode === "timed" ? "Start timed exam →" : "Start practice →"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="pe-snap">
        <div className="card-head">
          <h3>Your stats</h3>
          <div className="pe-snap-actions">
            <button className="ghost-btn-sm" onClick={() => onGoto("history")}>History →</button>
            <button className="ghost-btn-sm" onClick={() => onGoto("leaderboard")}>Leaderboard →</button>
          </div>
        </div>

        {hasHistory ? (
          <>
            <div className="pe-snap-stats">
              <div className="pe-snap-stat">
                <div className="pe-snap-v" style={{ color: stats.bestPass ? "var(--ok)" : "var(--text)" }}>{stats.best ?? "—"}</div>
                <div className="pe-snap-l">Best score / 1000</div>
              </div>
              <div className="pe-snap-stat">
                <div className="pe-snap-v">{stats.attempts}</div>
                <div className="pe-snap-l">Attempts</div>
              </div>
              <div className="pe-snap-stat">
                <div className="pe-snap-v">{stats.last ?? "—"}</div>
                <div className="pe-snap-l">Last result</div>
              </div>
            </div>
            {stats.perDomain ? (
              <div className="pe-snap-strength">
                <div className="col-head">Per-domain strengths (best attempt)</div>
                <DomainBars perDomain={stats.perDomain} compact />
              </div>
            ) : null}
          </>
        ) : (
          <div className="pe-empty">
            <div className="pe-empty-glyph">◎</div>
            <div className="pe-empty-title">No attempts yet</div>
            <div className="pe-empty-sub">Take a practice run or a timed exam to start tracking your scores and per-domain strengths.</div>
          </div>
        )}
      </div>
    </div>
  );
}
