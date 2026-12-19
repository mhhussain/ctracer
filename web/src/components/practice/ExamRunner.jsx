import { useState } from 'react';
import Timer from './Timer';
import OptionCard from './OptionCard';
import ProgressGrid from './ProgressGrid';
import DomainChip from './DomainChip';
import ScenarioPanel from './ScenarioPanel';
import { normalizeSelection } from '../../lib/examEngine';
import { isAnswered, examIdOf } from '../../lib/attemptModel';
import { examValue } from '../../exams/ExamContext';

const LETTERS = ["A", "B", "C", "D", "E"];
const COUNT_WORD = { 2: "two", 3: "three" };

export default function ExamRunner({ attempt, current, secondsLeft, onSelect, onCheck, onFlag, onNav, onPrev, onNext, onSubmit, onExit, defaultNavOpen }) {
  const [navOpen, setNavOpen] = useState(!!defaultNavOpen);
  // The attempt's own exam, so task titles and domains always match its questions.
  const { blueprint, content } = examValue(examIdOf(attempt));
  const taskTitles = blueprint.taskStatements;
  const inst = attempt.instances[current];
  const total = attempt.instances.length;
  const scenarios = attempt.scenarios ?? [];
  const scenIdx = inst.scenarioId ? scenarios.findIndex((s) => s.id === inst.scenarioId) : -1;
  const scenario = scenIdx >= 0 ? scenarios[scenIdx] : null;
  const firstOfScenario = current === 0 || attempt.instances[current - 1].scenarioId !== inst.scenarioId;

  const selected = normalizeSelection(attempt.answers[current]);
  const multi = (inst.select || 1) > 1;
  const isPractice = attempt.mode === "practice";
  const checked = !!attempt.checked?.[current];
  const showFeedback = isPractice && checked;
  const flagged = !!attempt.flags[current];
  const answeredCount = attempt.instances.filter((q, i) => isAnswered(q, attempt.answers[i])).length;
  const isLast = current === total - 1;

  const correctSet = inst.opts.map((o, k) => (o.correct ? k : -1)).filter((k) => k >= 0);
  const chosenCorrect = showFeedback && selected.length === correctSet.length && correctSet.every((c) => selected.includes(c));
  const readyToCheck = isPractice && multi && !checked && selected.length === inst.select;

  function optState(pos) {
    const isSel = selected.includes(pos);
    if (!showFeedback) return isSel ? "selected" : "idle";
    const isKey = correctSet.includes(pos);
    if (isKey && isSel) return "correct";
    if (isKey) return chosenCorrect ? "correct" : "missed";
    if (isSel) return "incorrect";
    return "idle";
  }

  return (
    <div className="pe-runner">
      <div className="pe-run-head">
        <button className="pe-run-exit" onClick={onExit}>← Exit</button>
        <div className="pe-run-progress">
          <span className="pe-run-q">Q{current + 1}</span>
          <span className="pe-run-of">of {total}</span>
          <div className="pe-run-bar">
            <div className="pe-run-bar-fill" style={{ width: `${((current + 1) / total) * 100}%` }} />
          </div>
          <span className="pe-run-answered">{answeredCount} answered</span>
        </div>
        {attempt.mode === "timed" ? (
          <Timer secondsLeft={secondsLeft} />
        ) : (
          <div className="pe-untimed">Practice · untimed</div>
        )}
      </div>

      <div className="pe-run-body">
        <div className="pe-run-main">
          {attempt.paperTitle ? <div className="pe-run-paper">{attempt.paperTitle}</div> : null}
          <ScenarioPanel
            key={scenario?.id ?? "none"}
            scenario={scenario}
            index={scenIdx}
            count={scenarios.length}
            archetypes={blueprint.archetypes}
            defaultOpen={firstOfScenario}
          />

          <div className="pe-qcard">
            <div className="pe-q-meta">
              <div className="pe-q-tags">
                <DomainChip domainId={inst.domain} domains={content.DOMAINS} />
                {inst.task ? (
                  <span className="pe-q-task">Task {inst.task}{taskTitles[inst.task] ? ` · ${taskTitles[inst.task]}` : ""}</span>
                ) : null}
              </div>
              <button className={`pe-flag ${flagged ? "is-on" : ""}`} onClick={onFlag}>
                {flagged ? "⚑ Flagged" : "⚐ Flag"}
              </button>
            </div>
            {inst.situation ? <p className="pe-q-situation">{inst.situation}</p> : null}
            <h2 className="pe-q-stem">{inst.prompt ?? inst.stem}</h2>
            {multi ? (
              <div className="pe-q-multi">
                Choose {COUNT_WORD[inst.select] ?? inst.select} · {selected.length} of {inst.select} selected
              </div>
            ) : null}
            <div className="pe-opts" role={multi ? "group" : "radiogroup"}>
              {inst.opts.map((o, pos) => (
                <OptionCard
                  key={pos}
                  letter={LETTERS[pos]}
                  text={o.text}
                  multi={multi}
                  state={optState(pos)}
                  why={showFeedback ? o.why : null}
                  disabled={showFeedback || (multi && !selected.includes(pos) && selected.length >= inst.select)}
                  onClick={() => onSelect(pos)}
                />
              ))}
            </div>

            {readyToCheck ? (
              <button className="primary-btn-sm pe-check" onClick={onCheck}>Check answer</button>
            ) : null}

            {showFeedback ? (
              <div className={`pe-feedback ${chosenCorrect ? "is-correct" : "is-incorrect"}`}>
                <div className="pe-feedback-head">
                  {chosenCorrect ? "✓ Correct" : multi ? "✕ Not quite: every correct option is needed" : "✕ Not quite"}
                </div>
                <p className="pe-feedback-text">{inst.explanation}</p>
                {inst.docsNote ? (
                  <p className="pe-docs-note"><strong>Current docs:</strong> {inst.docsNote}</p>
                ) : null}
              </div>
            ) : null}

            <div className="pe-run-foot">
              <button className="ghost-btn-sm" onClick={onPrev} disabled={current === 0}>← Prev</button>
              <button className="ghost-btn-sm pe-nav-toggle" onClick={() => setNavOpen((v) => !v)}>
                {navOpen ? "Hide map" : "Question map"} ({answeredCount}/{total})
              </button>
              {isLast ? (
                <button className="primary-btn-sm" onClick={onSubmit}>Submit exam</button>
              ) : showFeedback || !isPractice ? (
                <button className="primary-btn-sm" onClick={onNext}>Next →</button>
              ) : (
                <button className="ghost-btn-sm" onClick={onNext}>Skip →</button>
              )}
            </div>
          </div>
        </div>

        <div className={`pe-nav ${navOpen ? "is-open" : ""}`}>
          <div className="pe-nav-head">
            <span>Question map</span>
            <button className="pe-nav-close" onClick={() => setNavOpen(false)}>×</button>
          </div>
          <ProgressGrid attempt={attempt} current={current} onNav={(i) => { onNav(i); setNavOpen(false); }} />
          <div className="pe-nav-legend">
            <span><i className="lg lg-ans" /> answered</span>
            <span><i className="lg lg-flag" /> flagged</span>
            <span><i className="lg lg-cur" /> current</span>
          </div>
          <button className="primary-btn-sm pe-nav-submit" onClick={onSubmit}>Submit exam</button>
        </div>
      </div>
    </div>
  );
}
