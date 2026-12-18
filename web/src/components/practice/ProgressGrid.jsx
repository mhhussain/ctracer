import { isAnswered } from '../../lib/attemptModel';

// Question map, grouped by scenario when the attempt has scenarios.
export default function ProgressGrid({ attempt, current, onNav }) {
  const groups = [];
  attempt.instances.forEach((inst, i) => {
    const key = inst.scenarioId ?? "all";
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      g = { key, items: [] };
      groups.push(g);
    }
    g.items.push(i);
  });
  const scenTitle = (id) => attempt.scenarios?.find((s) => s.id === id)?.title;

  return (
    <div className="pe-grid-groups">
      {groups.map((g, gi) => (
        <div key={g.key + gi} className="pe-grid-group">
          {g.key !== "all" ? (
            <div className="pe-grid-label" title={scenTitle(g.key)}>
              Scenario {gi + 1}{scenTitle(g.key) ? `: ${scenTitle(g.key)}` : ""}
            </div>
          ) : null}
          <div className="pe-grid">
            {g.items.map((i) => {
              const answered = isAnswered(attempt.instances[i], attempt.answers[i]);
              const flagged = attempt.flags[i];
              const isCur = i === current;
              return (
                <button
                  key={i}
                  className={`pe-grid-cell ${answered ? "is-answered" : ""} ${flagged ? "is-flagged" : ""} ${isCur ? "is-current" : ""}`}
                  onClick={() => onNav(i)}
                  title={`Question ${i + 1}${flagged ? " (flagged)" : ""}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
