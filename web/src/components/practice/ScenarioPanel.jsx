import { useState } from 'react';

// The case study a group of questions is built on. Collapsible so the
// question stays in view on small screens. Standalone items have no scenario: nothing renders.
// archetypes is the exam blueprint's map (null for exams without published archetypes).
export default function ScenarioPanel({ scenario, index, count, archetypes = null, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  if (!scenario) return null;
  const arche = archetypes?.[scenario.archetype];
  return (
    <section className={`pe-scen ${open ? "is-open" : ""}`} aria-label="Scenario">
      <button className="pe-scen-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="pe-scen-eyebrow">
          Scenario {index + 1} of {count}{arche ? ` · ${arche}` : ""}
        </span>
        <span className="pe-scen-title">{scenario.title}</span>
        <span className="pe-scen-toggle">{open ? "Hide" : "Show"}</span>
      </button>
      {open ? (
        <div className="pe-scen-body">
          {scenario.setup ? <p className="pe-scen-setup">{scenario.setup}</p> : null}
          <div className="pe-scen-cols">
            {scenario.systems?.length ? (
              <div>
                <div className="pe-scen-label">Systems</div>
                <ul>{scenario.systems.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
            ) : null}
            {scenario.constraints?.length ? (
              <div>
                <div className="pe-scen-label">Constraints</div>
                <ul>{scenario.constraints.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
