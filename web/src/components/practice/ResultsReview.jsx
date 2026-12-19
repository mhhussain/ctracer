import { useMemo, useState } from 'react';
import { isV2, reviewRows, examIdOf } from '../../lib/attemptModel';
import { examValue } from '../../exams/ExamContext';
import ScoreRing from './ScoreRing';
import DomainBars from './DomainBars';
import DomainChip from './DomainChip';

const LETTERS = ["A", "B", "C", "D", "E"];

export default function ResultsReview({ attempt, posted, onPost, onRetake, onHome, onLeaderboard }) {
  const [filter, setFilter] = useState("all");
  const [domain, setDomain] = useState("all");
  // Read domains, weights and task titles from the attempt's own exam (attempts without examId are CCAR-F).
  const { blueprint, content } = examValue(examIdOf(attempt));
  const DOMAINS = content.DOMAINS;
  const maxScaled = blueprint.scale[1];
  const score = attempt.score;
  const v2 = isV2(attempt);
  const isTimed = attempt.mode === "timed";
  const canPost = isTimed && v2 && !attempt.localOnly;

  // Timed attempts reopened from History keep only their score summary.
  const rows = useMemo(() => reviewRows(attempt), [attempt]);
  const hasDetail = rows.length > 0;
  const scenarios = attempt.scenarios ?? [];
  const scenTitle = (id) => scenarios.find((s) => s.id === id)?.title;

  const shown = rows.filter((row) => {
    if (domain !== "all" && row.inst.domain !== domain) return false;
    if (filter === "incorrect") return !row.isCorrect;
    if (filter === "skipped") return row.skipped;
    if (filter === "flagged") return row.flagged;
    return true;
  });

  const weakest = DOMAINS.map((d) => {
    const r = score.perDomain?.[d.id];
    return { d, pct: r?.total ? r.correct / r.total : null };
  }).filter((x) => x.pct != null).sort((a, b) => a.pct - b.pct)[0];

  return (
    <div className="pe-results">
      <div className={`pe-res-hero ${score.pass ? "is-pass" : "is-fail"}`}>
        <div className="pe-res-hero-l">
          <div className="pe-res-eyebrow">
            {isTimed ? "Timed exam" : "Practice"}{attempt.paperTitle ? ` · ${attempt.paperTitle}` : ""} · {score.total} questions
            {attempt.legacy ? " · old question bank" : ""}
          </div>
          <h2 className="pe-res-title">{score.pass ? "You passed" : "Not yet, keep going"}</h2>
          <p className="pe-res-sub">
            {score.correct} of {score.total} correct
            {v2 ? `, a scaled score of ${score.scaled} out of ${maxScaled}. The pass mark is ${blueprint.pass}.` : ` (${score.pct}%).`}
            {weakest ? ` Your weakest domain was D${weakest.d.num} ${weakest.d.short}.` : ""}
          </p>
          <div className="pe-res-actions">
            {!attempt.legacy && onRetake ? <button className="ghost-btn" onClick={onRetake}>Retake</button> : null}
            <button className="ghost-btn" onClick={onHome}>Back to hub</button>
            {canPost && !posted ? (
              <button className="primary-btn" onClick={onPost}>Post to leaderboard →</button>
            ) : canPost && posted ? (
              <button className="ghost-btn is-done" onClick={onLeaderboard}>✓ Posted · view board</button>
            ) : null}
          </div>
          {!isTimed ? <div className="pe-res-note">Practice runs aren't eligible for the leaderboard. Run a timed exam to compete.</div> : null}
          {attempt.localOnly ? <div className="pe-res-note">This preview run was scored in your browser and isn't eligible for the leaderboard.</div> : null}
        </div>
        <div className="pe-res-hero-r">
          {v2 ? (
            <ScoreRing pct={(score.scaled / maxScaled) * 100} pass={score.pass} size={150} display={String(score.scaled)} sub={`/ ${maxScaled}`} />
          ) : (
            <ScoreRing pct={score.pct} pass={score.pass} size={150} />
          )}
        </div>
      </div>

      <div className="pe-res-grid">
        <div className="card pe-res-dom">
          <div className="card-head"><h3>Per-domain breakdown</h3></div>
          <DomainBars perDomain={score.perDomain} domains={DOMAINS} />
        </div>
        <div className="card pe-res-summary">
          <div className="card-head"><h3>{v2 ? "Score by domain" : "At a glance"}</h3></div>
          {v2 && score.points ? (
            <table className="pe-points">
              <thead><tr><th>Domain</th><th>Weight</th><th>Points</th></tr></thead>
              <tbody>
                {blueprint.domains.map((d) => (
                  <tr key={d.id}>
                    <td>D{d.num}</td>
                    <td>{d.weight}%</td>
                    <td>{score.points[d.id] ?? 0} / {Math.round((d.weight / 100) * maxScaled)}</td>
                  </tr>
                ))}
                <tr className="pe-points-total"><td>Total</td><td>100%</td><td>{score.scaled} / {maxScaled}</td></tr>
              </tbody>
            </table>
          ) : (
            <div className="pe-res-stats">
              <div><div className="pe-res-stat-v">{score.correct}</div><div className="pe-res-stat-l">correct</div></div>
              <div><div className="pe-res-stat-v">{score.total - score.correct}</div><div className="pe-res-stat-l">wrong / skipped</div></div>
            </div>
          )}
          {v2 && score.perScenario && scenarios.length ? (
            <ul className="pe-res-scens">
              {scenarios.map((s, i) => {
                const r = score.perScenario[s.id];
                return r ? <li key={s.id}><span>Scenario {i + 1}: {s.title}</span><span>{r.correct}/{r.total}</span></li> : null;
              })}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="card pe-review">
        <div className="card-head">
          <h3>Question-by-question review</h3>
          <div className="filter-row">
            <button className={`chip ${filter === "all" ? "is-active" : ""}`} onClick={() => setFilter("all")}>All {rows.length || score.total}</button>
            <button className={`chip ${filter === "incorrect" ? "is-active" : ""}`} onClick={() => setFilter("incorrect")}>Incorrect</button>
            <button className={`chip ${filter === "skipped" ? "is-active" : ""}`} onClick={() => setFilter("skipped")}>Skipped</button>
            <button className={`chip ${filter === "flagged" ? "is-active" : ""}`} onClick={() => setFilter("flagged")}>Flagged</button>
            <select className="pe-dom-select" value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Filter by domain">
              <option value="all">All domains</option>
              {DOMAINS.map((d) => <option key={d.id} value={d.id}>D{d.num} {d.short}</option>)}
            </select>
          </div>
        </div>
        <div className="pe-review-list">
          {!hasDetail ? (
            <div className="pe-empty pe-empty-sm"><div className="pe-empty-title">Question breakdown unavailable</div><div className="pe-empty-sub">Per-question review is available right after you submit. This past timed attempt kept only its score summary.</div></div>
          ) : shown.length === 0 ? (
            <div className="pe-empty pe-empty-sm"><div className="pe-empty-title">Nothing here</div><div className="pe-empty-sub">No questions match this filter.</div></div>
          ) : shown.map((row) => (
            <div key={row.i} className={`pe-rev-item ${row.isCorrect ? "is-correct" : "is-wrong"}`}>
              <div className="pe-rev-top">
                <span className="pe-rev-num">Q{row.i + 1}</span>
                <DomainChip domainId={row.inst.domain} domains={DOMAINS} />
                {row.inst.task ? <span className="pe-q-task">Task {row.inst.task}{blueprint.taskStatements[row.inst.task] ? ` · ${blueprint.taskStatements[row.inst.task]}` : ""}</span> : null}
                <span className={`pe-rev-badge ${row.isCorrect ? "ok" : row.skipped ? "skip" : "bad"}`}>
                  {row.isCorrect ? "✓ Correct" : row.skipped ? "— Skipped" : "✕ Incorrect"}
                </span>
              </div>
              {row.inst.scenarioId && scenTitle(row.inst.scenarioId) ? (
                <div className="pe-rev-scen">Scenario: {scenTitle(row.inst.scenarioId)}</div>
              ) : null}
              {row.situation ? <p className="pe-rev-situation">{row.situation}</p> : null}
              <div className="pe-rev-stem">{row.prompt}</div>
              <div className="pe-rev-opts">
                {row.inst.opts.map((o, pos) => {
                  const isKey = row.correct.includes(pos);
                  const isSel = row.selected.includes(pos);
                  const cls = isKey ? "correct" : isSel ? "chosen-wrong" : "idle";
                  return (
                    <div key={pos} className={`pe-rev-opt ${cls}`}>
                      <span className="pe-rev-letter">{LETTERS[pos]}</span>
                      <span className="pe-rev-opt-body">
                        <span>{o.text}</span>
                        {row.why?.[pos] ? <span className="pe-rev-why">{row.why[pos]}</span> : null}
                      </span>
                      {isKey ? <span className="pe-rev-tag ok">correct</span> : null}
                      {isSel && !isKey ? <span className="pe-rev-tag bad">your answer</span> : null}
                      {isSel && isKey ? <span className="pe-rev-tag ok">your answer</span> : null}
                    </div>
                  );
                })}
              </div>
              {row.explanation ? <div className="pe-rev-exp">{row.explanation}</div> : null}
              {row.docsNote ? <div className="pe-docs-note"><strong>Current docs:</strong> {row.docsNote}</div> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
