// data/v2/blueprint.mjs
// Official CCA-F (exam code CCAR-F) structure, Exam Guide v1.0 (July 2026; v1.1 Nov 2026 changed admin details only).
// Shared by the bank validator, the functions and the web app.

export const BANK_VERSION = 2
export const PASS_SCALED = 720
export const DURATION_MIN = 120

export const DOMAINS_V2 = [
  { id: 'd1', num: 1, name: 'Agentic Architecture & Orchestration', weight: 27, perPaper: 14 },
  { id: 'd2', num: 2, name: 'Tool Design & MCP Integration', weight: 18, perPaper: 11 },
  { id: 'd3', num: 3, name: 'Claude Code Configuration & Workflows', weight: 20, perPaper: 12 },
  { id: 'd4', num: 4, name: 'Prompt Engineering & Structured Output', weight: 20, perPaper: 12 },
  { id: 'd5', num: 5, name: 'Context Management & Reliability', weight: 15, perPaper: 11 },
]

export const TASK_STATEMENTS = {
  '1.1': 'Agentic Loops',
  '1.2': 'Multi-Agent Orchestration',
  '1.3': 'Subagent Invocation and Context Passing',
  '1.4': 'Workflow Enforcement and Handoff',
  '1.5': 'Agent SDK Hooks',
  '1.6': 'Task Decomposition Strategies',
  '1.7': 'Session State and Resumption',
  '2.1': 'Tool Interface Design',
  '2.2': 'Structured Error Responses',
  '2.3': 'Tool Distribution and Tool Choice',
  '2.4': 'MCP Server Integration',
  '2.5': 'Built-in Tools',
  '3.1': 'CLAUDE.md Hierarchy, Scoping, and Modular Organisation',
  '3.2': 'Custom Slash Commands and Skills',
  '3.3': 'Path-Specific Rules for Conditional Convention Loading',
  '3.4': 'Plan Mode vs Direct Execution',
  '3.5': 'Iterative Refinement Techniques',
  '3.6': 'CI/CD Integration',
  '4.1': 'System Prompts with Explicit Criteria',
  '4.2': 'Few-Shot Prompting',
  '4.3': 'Structured Output with Tool Use',
  '4.4': 'Validation, Retry, and Feedback Loops',
  '4.5': 'Batch Processing Strategies',
  '4.6': 'Multi-Instance and Multi-Pass Review',
  '5.1': 'Context Window Management',
  '5.2': 'Escalation and Ambiguity Resolution',
  '5.3': 'Error Propagation in Multi-Agent Systems',
  '5.4': 'Codebase Exploration and Context Degradation',
  '5.5': 'Human Review and Confidence Calibration',
  '5.6': 'Information Provenance and Multi-Source Synthesis',
}

// The six scenario archetypes the exam draws from (4 per sitting). Titles are the guide's archetype names.
export const ARCHETYPES = {
  support: 'Customer Support Resolution Agent',
  codegen: 'Code Generation with Claude Code',
  research: 'Multi-Agent Research System',
  devprod: 'Developer Productivity with Claude',
  ci: 'Claude Code for Continuous Integration',
  extraction: 'Structured Data Extraction',
}

export const PAPER_SIZE = 60
export const SCENARIOS_PER_PAPER = 4

// Scaled score: each domain contributes weight% of 1000, scaled by the share of its items answered correctly.
export function scaledScore(perDomain) {
  let total = 0
  for (const d of DOMAINS_V2) {
    const pd = perDomain[d.id]
    if (!pd || !pd.total) continue
    total += (d.weight / 100) * 1000 * (pd.correct / pd.total)
  }
  return Math.round(total)
}

export function domainPoints(perDomain) {
  const out = {}
  for (const d of DOMAINS_V2) {
    const pd = perDomain[d.id] || { correct: 0, total: 0 }
    out[d.id] = pd.total ? Math.round((d.weight / 100) * 1000 * (pd.correct / pd.total)) : 0
  }
  return out
}

// A multi-select item is correct only when the chosen set equals the key exactly.
export function isAnswerCorrect(selected, correct) {
  if (selected === undefined || selected === null) return false
  const sel = Array.isArray(selected) ? selected : [selected]
  if (sel.length !== correct.length) return false
  const s = new Set(sel.map(Number))
  return correct.every((c) => s.has(c))
}
