// Ported from docs/superpowers/specs/data.js — ES module version.
// All CCA-F study content. Never stored in Firestore — hardcoded here.
// Domain ids follow the exam guide's official order (Exam Guide v1.0, July 2026):
// d1 Agentic 27% · d2 Tool Design & MCP 18% · d3 Claude Code 20% · d4 Prompt Engineering 20% · d5 Context 15%.
// Each topic keeps the colour it had before the reorder (Tools & MCP = sky, Claude Code = violet, Prompts = emerald).

import { EXAM_FACTS } from './curriculum.js'

export const CERT = {
  name: "Claude Certified Architect – Foundations",
  short: "CCA-F",
  code: EXAM_FACTS.code,
  cost: "$125",
  costNote: "USD per attempt",
  fee: EXAM_FACTS.fee,
  format: "60 items • single answer + multiple response",
  itemTypes: EXAM_FACTS.itemTypes,
  duration: "120 min",
  durationMin: EXAM_FACTS.minutes,
  passing: "720 / 1000",
  passScaled: EXAM_FACTS.pass,
  scoring: EXAM_FACTS.scoring,
  totalQuestions: EXAM_FACTS.items,
  delivery: EXAM_FACTS.delivery,
  validity: EXAM_FACTS.validity,
  retakes: EXAM_FACTS.retakes,
  renewal: EXAM_FACTS.renewal,
  scenarios: EXAM_FACTS.scenarios,
  guideVersion: "v1.0 (July 2026)",
  guideNote: EXAM_FACTS.guideVersion,
  registration: "Through Anthropic Partner Academy; the exam itself is delivered by Pearson VUE",
  registerUrl: "https://anthropic.skilljar.com/claude-certified-architect-foundations-access-request",
  partnerUrl: "https://anthropic.com/partners",
  academyUrl: "https://anthropic.skilljar.com",
}

export const DOMAINS = [
  {
    id: "d1",
    num: 1,
    short: "Agentic",
    name: "Agentic Architecture & Orchestration",
    weight: 27,
    questions: 14,
    color: "amber",
    hue: 55,
    difficulty: "Largest",
    blurb:
      "Design agent loops, coordinators and subagents that finish multi-step work reliably, with the rules that must always hold enforced in code rather than in the prompt.",
    tasks: ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7"],
    topics: [
      { name: "Agentic loops", desc: "continue on stop_reason tool_use, stop on end_turn; iteration caps are only a safety net" },
      { name: "Multi-agent orchestration", desc: "hub-and-spoke coordinator that decomposes, delegates, merges and handles errors" },
      { name: "Subagent invocation", desc: "Task tool, AgentDefinition, explicit context passing, parallel Task calls" },
      { name: "Workflow enforcement & handoff", desc: "programmatic gates for money, identity and compliance; self-contained human handoff" },
      { name: "Agent SDK hooks", desc: "PreToolUse blocks or changes a call; PostToolUse normalises or audits results" },
      { name: "Task decomposition", desc: "fixed prompt chains vs dynamic adaptive decomposition; per-item plus integration passes" },
      { name: "Session state & resumption", desc: "resume, fork_session, or a fresh start with an injected summary when context is stale" },
    ],
    build: [
      "Agent loop that branches on stop_reason, with an iteration cap as a safety net",
      "Coordinator that spawns role-scoped subagents in parallel and passes context explicitly",
      "PreToolUse gate that blocks a refund until identity is verified, plus a structured handoff",
    ],
    antiPatterns: [
      "Ending the loop on phrases like 'I'm done' or on the first text block instead of stop_reason",
      "Using an iteration cap as the main stop condition",
      "Fixing a compliance failure with stronger prompt wording instead of a hook or gate",
      "Assuming subagents inherit the coordinator's context or can message each other",
    ],
  },
  {
    id: "d2",
    num: 2,
    short: "Tools & MCP",
    name: "Tool Design & MCP Integration",
    weight: 18,
    questions: 11,
    color: "sky",
    hue: 220,
    difficulty: "Core",
    blurb:
      "Write tool interfaces Claude picks correctly, return errors an agent can act on, scope tools per role and wire MCP servers into a team's setup.",
    tasks: ["2.1", "2.2", "2.3", "2.4", "2.5"],
    topics: [
      { name: "Tool interface design", desc: "descriptions are the main selection signal; sharpen them before adding classifiers" },
      { name: "Structured error responses", desc: "error category, isRetryable, and access failure vs valid empty result" },
      { name: "Tool distribution & tool_choice", desc: "small role-scoped toolsets; auto vs any vs a forced tool" },
      { name: "MCP server integration", desc: "one client per server; .mcp.json with ${VAR} secrets; community servers first" },
      { name: "Built-in tools", desc: "Grep for contents, Glob for paths, Read/Write/Edit, Bash for the rest" },
    ],
    build: [
      "Rewrite two confusable tool descriptions and measure misrouting before and after",
      "Tool errors with a category and isRetryable flag, and empty results returned as success",
      "Project .mcp.json for a community server using ${VAR} references for secrets",
    ],
    antiPatterns: [
      "Adding few-shot examples or a routing classifier before fixing vague tool descriptions",
      "Retrying a lookup that ran and legitimately found nothing",
      "Giving one agent 18 or more tools across different jobs",
      "Hardcoding tokens in .mcp.json or putting team servers in ~/.claude.json",
    ],
  },
  {
    id: "d3",
    num: 3,
    short: "Claude Code",
    name: "Claude Code Configuration & Workflows",
    weight: 20,
    questions: 12,
    color: "violet",
    hue: 290,
    difficulty: "Most missed",
    blurb:
      "Configure Claude Code for a team: where instructions and rules live, when to use skills, commands and plan mode, how to steer output, and how to run it headless in CI.",
    tasks: ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6"],
    topics: [
      { name: "CLAUDE.md hierarchy", desc: "user, project and directory files concatenate; team conventions in the project file" },
      { name: "Slash commands & skills", desc: "commands with $ARGUMENTS; skills with allowed-tools and context: fork" },
      { name: "Path-specific rules", desc: ".claude/rules/ files with paths globs load only for matching files" },
      { name: "Plan mode vs direct execution", desc: "plan for ambiguous multi-file work, direct for clear, scoped changes" },
      { name: "Iterative refinement", desc: "concrete examples, tests first, interviews for unfamiliar domains, batch interacting fixes" },
      { name: "CI/CD integration", desc: "claude -p, JSON output with a schema, separate review session, incremental review" },
    ],
    build: [
      "Project CLAUDE.md plus a .claude/rules/ file scoped to test files with paths globs",
      "Team skill with allowed-tools and context: fork, and a command that takes $ARGUMENTS",
      "CI job that runs claude -p with --output-format json and reviews in a separate session",
    ],
    antiPatterns: [
      "Keeping team conventions in one developer's user-level CLAUDE.md",
      "Expecting a more specific CLAUDE.md to override a broader one (they concatenate)",
      "Reading -p as plan mode; it is non-interactive print mode for CI",
      "Asking the session that generated code to review its own work",
    ],
  },
  {
    id: "d4",
    num: 4,
    short: "Prompts",
    name: "Prompt Engineering & Structured Output",
    weight: 20,
    questions: 12,
    color: "emerald",
    hue: 155,
    difficulty: "Production",
    blurb:
      "Get consistent, machine-usable output: explicit criteria, targeted examples, schema-backed tool calls, validation with useful retries, and the right batch or review setup.",
    tasks: ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6"],
    topics: [
      { name: "System prompts with explicit criteria", desc: "categorical rules and code examples instead of 'be conservative'" },
      { name: "Few-shot prompting", desc: "2-4 targeted examples with reasoning for the ambiguous cases" },
      { name: "Structured output with tool use", desc: "JSON schema via tool_use, nullable fields, tool_choice any or forced" },
      { name: "Validation, retry & feedback", desc: "validate semantics in code; retry with the source, failed output and error" },
      { name: "Batch processing", desc: "Message Batches API: about half the cost, up to 24 hours, latency-tolerant work only" },
      { name: "Multi-instance & multi-pass review", desc: "independent reviewer instance; per-file passes plus an integration pass" },
    ],
    build: [
      "Extraction tool with a JSON schema, nullable optional fields and tool_choice set to force it",
      "Validation step that checks totals and retries with the specific error text",
      "Nightly batch job keyed by custom_id that resubmits only the failed items",
    ],
    antiPatterns: [
      "Adding 'only report high-confidence findings' instead of explicit criteria",
      "Believing a schema removes semantic errors such as totals that do not add up",
      "Making every schema field required, which pushes the model to invent values",
      "Sending blocking or real-time checks to the Batches API to save money",
    ],
  },
  {
    id: "d5",
    num: 5,
    short: "Context",
    name: "Context Management & Reliability",
    weight: 15,
    questions: 11,
    color: "pink",
    hue: 350,
    difficulty: "Core",
    blurb:
      "Keep long-running agents accurate: protect exact facts, escalate on the right triggers, propagate errors with context, and prove reliability segment by segment.",
    tasks: ["5.1", "5.2", "5.3", "5.4", "5.5", "5.6"],
    topics: [
      { name: "Context window management", desc: "persistent case facts block, trimmed tool output, key content at the start" },
      { name: "Escalation & ambiguity", desc: "explicit request, policy gap or no progress; ask for identifiers when records are ambiguous" },
      { name: "Error propagation", desc: "structured error context with partial results; no silent suppression" },
      { name: "Codebase exploration", desc: "scratchpad files and subagent isolation against context degradation" },
      { name: "Human review & calibration", desc: "per-segment accuracy, calibrated thresholds, stratified sampling" },
      { name: "Provenance & synthesis", desc: "claim-source mappings that survive synthesis; dated, attributed conflicts" },
    ],
    build: [
      "Support agent that carries a case facts block verbatim on every turn",
      "Research subagent that returns structured error context and partial results on timeout",
      "Review dashboard that reports accuracy per document type and field before cutting review",
    ],
    antiPatterns: [
      "Trusting progressive summarisation with amounts, dates and IDs",
      "Escalating on customer frustration or the model's self-reported confidence",
      "Reporting a timeout as a successful empty result",
      "Cutting human review because an aggregate accuracy figure looks high",
    ],
  },
]

export const REFERENCE = {
  api: [
    { k: "Messages API", v: "stateless: send the system prompt, full history and prior tool results on every call" },
    { k: "stop_reason", v: "tool_use = run the tools and call again; end_turn = finished. The exam tests these two" },
    { k: "Tool use flow", v: "assistant tool_use block → your code runs it → user tool_result block → continue" },
    { k: "tool_choice", v: "auto = may answer in text; any = must call some tool; {type: tool, name} = that tool" },
    { k: "strict: true", v: "API-side guarantee that tool inputs match the schema; semantics still need validation" },
    { k: "Message Batches", v: "about half the cost, results within 24 hours, no latency guarantee; match with custom_id" },
    { k: "Prompt caching", v: "reuse a stable prefix: static content first, dynamic content after the breakpoint" },
  ],
  models: [
    { name: "Haiku", cost: "$", speed: "Fastest", use: "Classification, routing, simple extraction at volume" },
    { name: "Sonnet", cost: "$$", speed: "Fast", use: "Most production workloads — balanced" },
    { name: "Opus", cost: "$$$", speed: "Slower", use: "Complex reasoning, coordination of agentic work" },
  ],
  mcp: [
    { name: "Tools", controller: "Model-controlled", use: "Actions Claude can take" },
    { name: "Resources", controller: "App-controlled", use: "Read-only, URI-addressed data that informs" },
    { name: "Prompts", controller: "User-controlled", use: "Reusable templates with arguments" },
  ],
  claudeCode: {
    claudeMd: [
      { level: "User", path: "~/.claude/CLAUDE.md", desc: "Personal preferences across all projects" },
      { level: "Project", path: "CLAUDE.md or .claude/CLAUDE.md", desc: "Team conventions, committed to the repo" },
      { level: "Directory", path: "<subdir>/CLAUDE.md", desc: "Extra guidance for one part of the tree" },
      { level: "Local", path: "CLAUDE.local.md", desc: "Personal per-repo notes, usually gitignored" },
    ],
    settings: [
      { k: "settings.json", v: "user or project level — permissions, hooks, MCP servers, model" },
      { k: "settings.local.json", v: "personal project overrides; gitignored" },
      { k: ".mcp.json", v: "project MCP servers shared with the team; secrets via ${VAR}" },
      { k: ".claude/rules/", v: "rule files whose paths globs load them only for matching files" },
    ],
    hooks: ["PreToolUse", "PostToolUse", "PreCompact", "Stop"],
  },
  patterns: [
    { name: "Parallelization", desc: "Independent subtasks run at once — several Task calls in one response." },
    { name: "Chaining", desc: "Known steps in a fixed order; each consumes the previous output." },
    { name: "Routing", desc: "Classify the input and send it to the right handler or model." },
    { name: "Orchestrator / Subagent", desc: "Hub-and-spoke: the coordinator decomposes, delegates and merges." },
  ],
}

export const EXAM_DAY_CHECKLIST = [
  { id: "x1", label: "Sat all 5 mock exams", critical: true },
  { id: "x2", label: "Scored 720 or more on a timed mock", critical: true },
  { id: "x3", label: "Reviewed every missed question in your mock results", critical: true },
  { id: "x4", label: "Decision rules and exam traps reviewed for all 5 domains", critical: true },
  { id: "x5", label: "Anthropic Partner Academy access confirmed (registration goes through it)", critical: true },
  { id: "x6", label: "Exam booked with Pearson VUE — online proctored or test centre ($125 per attempt)", critical: true },
  { id: "x7", label: "Quiet, distraction-free environment lined up", critical: false },
  { id: "x8", label: "Government ID ready for proctor check", critical: false },
  { id: "x9", label: "Reliable internet + power; backup if remote", critical: false },
]

export const ANTI_PATTERNS_ALL = [
  "Ending an agent loop on the model's wording or an iteration cap instead of stop_reason",
  "Enforcing refunds, identity or compliance with prompt wording instead of a hook or gate",
  "Assuming subagents inherit the coordinator's context or can message each other",
  "Fixing tool misselection with few-shot examples or a classifier before rewriting descriptions",
  "Retrying a lookup that legitimately returned no results",
  "Keeping team conventions in a user-level CLAUDE.md, or expecting one file to override another",
  "Reviewing code in the same session that generated it",
  "Trusting a schema to catch semantic errors, or making every field required",
  "Summarising away exact amounts, dates and IDs over a long conversation",
  "Reporting a timeout or access failure as a successful empty result",
]
