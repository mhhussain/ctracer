// data/exams/ccar-f/blueprint.mjs
// Official CCA-F (exam code CCAR-F) structure, Exam Guide v1.0 (July 2026; v1.1 Nov 2026 changed admin details only).
// Plain data, no imports: shared by the bank validator, the exam engine, the Cloud Functions
// (copied to functions/exams/ by data/exams/export.mjs) and the web app.

export default {
  examId: 'ccar-f',
  code: 'CCAR-F',
  name: 'Claude Certified Architect – Foundations',
  short: 'CCA-F',
  audience: 'Solution architects and engineers building production applications with Claude',
  items: 60,
  minutes: 120,
  pass: 720,
  scale: [100, 1000],
  // CCAR-F papers predate the multi-exam layout and keep their ids (p1..p5) so saved attempts stay valid.
  paperPrefix: '',
  domains: [
    { id: 'd1', num: 1, name: 'Agentic Architecture & Orchestration', weight: 27, perPaper: 14 },
    { id: 'd2', num: 2, name: 'Tool Design & MCP Integration', weight: 18, perPaper: 11 },
    { id: 'd3', num: 3, name: 'Claude Code Configuration & Workflows', weight: 20, perPaper: 12 },
    { id: 'd4', num: 4, name: 'Prompt Engineering & Structured Output', weight: 20, perPaper: 12 },
    { id: 'd5', num: 5, name: 'Context Management & Reliability', weight: 15, perPaper: 11 },
  ],
  taskStatements: {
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
  },
  // The six scenario archetypes the exam draws from (4 per sitting). Titles are the guide's archetype names.
  archetypes: {
    support: 'Customer Support Resolution Agent',
    codegen: 'Code Generation with Claude Code',
    research: 'Multi-Agent Research System',
    devprod: 'Developer Productivity with Claude',
    ci: 'Claude Code for Continuous Integration',
    extraction: 'Structured Data Extraction',
  },
  scenariosPerPaper: 4,
  // Questions per scenario (the validator warns outside this range).
  scenarioItems: { min: 8, max: 22 },
  // Multiple-response items per paper (the validator errors outside this range).
  multiSelect: { min: 5, max: 7 },
}
