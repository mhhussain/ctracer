import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useExam } from "../exams/ExamContext";
import Card from '../components/Card';
import DomainTag from '../components/DomainTag';

// Glossary sorted by domain (guide order), keeping the authored order inside each domain.
function sortGlossary(GLOSSARY, DOMAINS) {
  const order = Object.fromEntries(DOMAINS.map((d, i) => [d.id, i]));
  return GLOSSARY
    .map((g, i) => ({ ...g, i }))
    .sort((a, b) => (order[a.domain] - order[b.domain]) || (a.i - b.i));
}

const pad2 = (n) => String(n).padStart(2, "0");

function PatternIcon({ name }) {
  if (name === "Parallelization") {
    return (
      <svg viewBox="0 0 80 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="10" cy="18" r="5" fill="currentColor" opacity="0.7" />
        <circle cx="70" cy="8" r="5" fill="currentColor" opacity="0.7" />
        <circle cx="70" cy="18" r="5" fill="currentColor" opacity="0.7" />
        <circle cx="70" cy="28" r="5" fill="currentColor" opacity="0.7" />
        <line x1="15" y1="18" x2="65" y2="8" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
        <line x1="15" y1="18" x2="65" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
        <line x1="15" y1="18" x2="65" y2="28" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      </svg>
    );
  }
  if (name === "Chaining") {
    return (
      <svg viewBox="0 0 80 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="2" y="12" width="18" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <rect x="31" y="12" width="18" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <rect x="60" y="12" width="18" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <line x1="20" y1="18" x2="31" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.5" markerEnd="url(#arrow1)" />
        <line x1="49" y1="18" x2="60" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.5" markerEnd="url(#arrow2)" />
        <defs>
          <marker id="arrow1" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="currentColor" opacity="0.7" />
          </marker>
          <marker id="arrow2" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="currentColor" opacity="0.7" />
          </marker>
        </defs>
      </svg>
    );
  }
  if (name === "Routing") {
    return (
      <svg viewBox="0 0 80 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="2" y="12" width="18" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <circle cx="65" cy="8" r="5" fill="currentColor" opacity="0.7" />
        <circle cx="65" cy="18" r="5" fill="currentColor" opacity="0.7" />
        <circle cx="65" cy="28" r="5" fill="currentColor" opacity="0.7" />
        <line x1="20" y1="18" x2="60" y2="8" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
        <line x1="20" y1="18" x2="60" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
        <line x1="20" y1="18" x2="60" y2="28" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      </svg>
    );
  }
  if (name === "Orchestrator / Subagent") {
    return (
      <svg viewBox="0 0 80 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="27" y="2" width="26" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <rect x="8" y="22" width="26" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <rect x="46" y="22" width="26" height="12" rx="2" fill="currentColor" opacity="0.7" />
        <line x1="40" y1="14" x2="21" y2="22" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
        <line x1="40" y1="14" x2="59" y2="22" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      </svg>
    );
  }
  return null;
}

export default function KeyConcepts() {
  const { content } = useExam();
  const { REFERENCE, ANTI_PATTERNS_ALL, DOMAINS, GLOSSARY, DECISION_RULES, EXAM_TRAPS } = content;
  const DOMAIN_MAP = useMemo(() => Object.fromEntries(DOMAINS.map((d) => [d.id, d])), [DOMAINS]);
  const GLOSSARY_SORTED = useMemo(() => sortGlossary(GLOSSARY, DOMAINS), [GLOSSARY, DOMAINS]);
  const [params, setParams] = useSearchParams();
  const domainParam = params.get("domain");
  const filter = DOMAIN_MAP[domainParam] ? domainParam : "all";
  const query = params.get("q") ?? "";

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const terms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_SORTED.filter(
      (g) =>
        (filter === "all" || g.domain === filter) &&
        (!q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q)),
    );
  }, [filter, query, GLOSSARY_SORTED]);

  const ruleDomains = filter === "all" ? DOMAINS : [DOMAIN_MAP[filter]];
  const hasRules = DOMAINS.some((d) => (DECISION_RULES[d.id] ?? []).length || (EXAM_TRAPS[d.id] ?? []).length);

  return (
    <div className="screen ref-screen">
      <div className="ref-toolrow">
        <span className="pill pill-warn">No docs allowed during exam</span>
        <span className="pill pill-dim">Print to PDF · ⌘P</span>
      </div>

      {/* Glossary */}
      <Card className="lr-gloss">
        <div className="card-head lr-gloss-head">
          <h3>Glossary <span className="pill pill-dim">{terms.length} of {GLOSSARY.length} terms</span></h3>
          <input
            type="search"
            className="input lr-search"
            placeholder="Search terms and definitions"
            aria-label="Search glossary"
            value={query}
            onChange={(e) => setParam("q", e.target.value)}
          />
        </div>
        <div className="filter-row lr-filter-row" role="group" aria-label="Filter by domain">
          <button
            className={`chip${filter === "all" ? " is-active" : ""}`}
            aria-pressed={filter === "all"}
            onClick={() => setParam("domain", null)}
          >
            All
          </button>
          {DOMAINS.map((d) => (
            <button
              key={d.id}
              className={`chip${filter === d.id ? " is-active" : ""}`}
              aria-pressed={filter === d.id}
              onClick={() => setParam("domain", d.id)}
            >
              D{d.num} {d.short}
            </button>
          ))}
        </div>
        {GLOSSARY.length === 0 ? (
          <p className="muted-sm">The glossary for this exam is being written.</p>
        ) : terms.length === 0 ? (
          <p className="muted-sm">No terms match “{query}”.</p>
        ) : (
          <dl className="lr-gloss-grid">
            {terms.map((g) => (
              <div key={g.term} className="lr-gloss-item">
                <dt>
                  <span className="lr-gloss-term">{g.term}</span>
                  <DomainTag domain={DOMAIN_MAP[g.domain]} />
                </dt>
                <dd>{g.def}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>

      {/* Decision rules + traps, following the same domain filter */}
      {hasRules && (
      <div className="lr-two lr-gap-b">
        <Card className="lr-card">
          <h3>Decision rules</h3>
          <p className="muted-sm">If the scenario says this, the answer is usually that.</p>
          {ruleDomains.map((d) => (
            <div key={d.id} className="lr-group">
              {filter === "all" && (
                <div className="col-head lr-group-head"><DomainTag domain={d} /> {d.short}</div>
              )}
              <table className="ref-tab lr-rules-tab">
                <tbody>
                  {(DECISION_RULES[d.id] ?? []).map((r) => (
                    <tr key={r.when}>
                      <td>{r.when}</td>
                      <td className="ref-use">{r.then}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </Card>
        <Card className="lr-card">
          <h3>Exam traps</h3>
          <p className="muted-sm">Tempting answers that are wrong, and what to pick instead.</p>
          {ruleDomains.map((d) => (
            <div key={d.id} className="lr-group">
              {filter === "all" && (
                <div className="col-head lr-group-head"><DomainTag domain={d} /> {d.short}</div>
              )}
              <ul className="lr-trap-list">
                {(EXAM_TRAPS[d.id] ?? []).map((t) => (
                  <li key={t.trap}>
                    <div className="lr-trap"><span className="anti-x">✕</span>{t.trap}</div>
                    <div className="lr-instead"><span className="lr-ok">✓</span>{t.instead}</div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>
      </div>
      )}

      <div className="ref-grid">
        {/* Exams without the CCAR-F reference cards list generic sections. */}
        {(REFERENCE.sections ?? []).map((sec, si) => (
          <Card key={sec.title} className="ref-card ref-generic">
            <div className="ref-card-head">
              <span className="ref-num">{pad2(si + 1)}</span>
              <h3>{sec.title}</h3>
            </div>
            <dl className="ref-dl">
              {sec.rows.map(({ k, v }) => (
                <div key={k} className="ref-dl-row">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        ))}

        {/* Card 01 — API essentials */}
        {REFERENCE.api && (
        <Card className="ref-card ref-api">
          <div className="ref-card-head">
            <span className="ref-num">01</span>
            <h3>API essentials</h3>
          </div>
          <dl className="ref-dl">
            {REFERENCE.api.map(({ k, v }) => (
              <div key={k} className="ref-dl-row">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        )}

        {/* Card 02 — Model comparison */}
        {REFERENCE.models && (
        <Card className="ref-card ref-models">
          <div className="ref-card-head">
            <span className="ref-num">02</span>
            <h3>Model tiers</h3>
          </div>
          <table className="ref-tab">
            <thead>
              <tr>
                <th>Model</th>
                <th>Cost</th>
                <th>Speed</th>
                <th>Best for</th>
              </tr>
            </thead>
            <tbody>
              {REFERENCE.models.map(({ name, cost, speed, use }) => (
                <tr key={name}>
                  <td><strong>{name}</strong></td>
                  <td>{cost}</td>
                  <td>{speed}</td>
                  <td className="ref-use">{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        )}

        {/* Card 03 — MCP primitives */}
        {REFERENCE.mcp && (
        <Card className="ref-card ref-mcp">
          <div className="ref-card-head">
            <span className="ref-num">03</span>
            <h3>MCP primitives</h3>
          </div>
          <div className="mcp-row">
            {REFERENCE.mcp.map(({ name, controller, use }) => (
              <div key={name} className="mcp-cell">
                <div className="mcp-title">{name}</div>
                <div className="mcp-ctrl">{controller}</div>
                <div className="mcp-use">{use}</div>
              </div>
            ))}
          </div>
        </Card>
        )}

        {/* Card 04 — Claude Code hierarchy */}
        {REFERENCE.claudeCode && (
        <Card className="ref-card ref-cc">
          <div className="ref-card-head">
            <span className="ref-num">04</span>
            <h3>Claude Code configuration</h3>
          </div>
          <div className="cc-grid">
            <div>
              <div className="col-head">CLAUDE.md levels (all concatenate)</div>
              <ul className="cc-list">
                {REFERENCE.claudeCode.claudeMd.map(({ level, path, desc }) => (
                  <li key={level}>
                    <div className="cc-l1"><strong>{level}</strong> <code>{path}</code></div>
                    <div className="cc-l2">{desc}</div>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="col-head">Config files</div>
              <ul className="cc-list">
                {REFERENCE.claudeCode.settings.map(({ k, v }) => (
                  <li key={k}>
                    <div className="cc-l1"><code>{k}</code></div>
                    <div className="cc-l2">{v}</div>
                  </li>
                ))}
              </ul>
              <div className="col-head mt-12">Hook events</div>
              <div className="kbd-row">
                {REFERENCE.claudeCode.hooks.map((hookName) => (
                  <kbd key={hookName} className="kbd">{hookName}</kbd>
                ))}
              </div>
            </div>
          </div>
        </Card>
        )}

        {/* Card 05 — Agentic patterns */}
        {REFERENCE.patterns && (
        <Card className="ref-card ref-patt">
          <div className="ref-card-head">
            <span className="ref-num">05</span>
            <h3>Agentic patterns</h3>
          </div>
          <div className="patt-grid">
            {REFERENCE.patterns.map(({ name, desc }) => (
              <div key={name} className="patt-cell">
                <div className="patt-title">{name}</div>
                <div className="patt-desc">{desc}</div>
                <PatternIcon name={name} />
              </div>
            ))}
          </div>
        </Card>
        )}

        {/* Card 06 — Anti-patterns */}
        {ANTI_PATTERNS_ALL.length > 0 && (
        <Card className="ref-card ref-anti">
          <div className="ref-card-head">
            <span className="ref-num">06</span>
            <h3>Anti-patterns</h3>
          </div>
          <ul className="anti-list anti-list-compact">
            {ANTI_PATTERNS_ALL.map((ap) => (
              <li key={ap}><span className="ref-x">✕</span>{ap}</li>
            ))}
          </ul>
        </Card>
        )}
      </div>
    </div>
  );
}
