// data/v2/validate.mjs — structural validator for bank v2.
// Run: node data/v2/validate.mjs            (all papers present in data/v2/papers)
//      node data/v2/validate.mjs p3         (one paper)
import { readdirSync } from 'node:fs'
import { DOMAINS_V2, TASK_STATEMENTS, ARCHETYPES, PAPER_SIZE, SCENARIOS_PER_PAPER } from './blueprint.mjs'

const only = process.argv[2]
const dir = new URL('./papers/', import.meta.url)
const files = readdirSync(dir).filter((f) => /^p\d\.mjs$/.test(f)).filter((f) => !only || f === `${only}.mjs`).sort()

const errors = []
const warnings = []
const err = (where, msg) => errors.push(`[${where}] ${msg}`)
const warn = (where, msg) => warnings.push(`[${where}] ${msg}`)
const nonEmpty = (s) => typeof s === 'string' && s.trim().length > 0
const words = (s) => (s || '').trim().split(/\s+/).length

const allIds = new Set()
const summary = []

for (const f of files) {
  const mod = await import(new URL(f, dir))
  const { paper, scenarios, questions } = mod.default
  const pid = f.replace('.mjs', '')
  if (!paper || paper.id !== pid) err(pid, 'paper.id must match file name')
  if (!nonEmpty(paper?.title)) err(pid, 'paper.title required')

  // scenarios
  if (!Array.isArray(scenarios) || scenarios.length !== SCENARIOS_PER_PAPER) err(pid, `needs exactly ${SCENARIOS_PER_PAPER} scenarios`)
  const scenIds = new Set()
  for (const s of scenarios || []) {
    if (!new RegExp(`^${pid}-s[1-4]$`).test(s.id)) err(s.id, 'scenario id must be <paper>-s1..s4')
    if (scenIds.has(s.id)) err(s.id, 'duplicate scenario id')
    scenIds.add(s.id)
    if (!ARCHETYPES[s.archetype]) err(s.id, `archetype "${s.archetype}" invalid`)
    if (!nonEmpty(s.title)) err(s.id, 'title required')
    if (!nonEmpty(s.setup) || words(s.setup) < 35) err(s.id, 'setup must be a real paragraph (>= 35 words)')
    if (!Array.isArray(s.systems) || !s.systems.length) err(s.id, 'systems[] required')
    if (!Array.isArray(s.constraints) || !s.constraints.length) err(s.id, 'constraints[] required')
  }

  // questions
  if (!Array.isArray(questions) || questions.length !== PAPER_SIZE) err(pid, `needs exactly ${PAPER_SIZE} questions (has ${questions?.length})`)
  const perDomain = Object.fromEntries(DOMAINS_V2.map((d) => [d.id, 0]))
  const perTask = {}
  const perScenario = {}
  let multi = 0
  const seenScenarioOrder = []
  questions?.forEach((q, i) => {
    const id = q.id ?? `${pid}#${i}`
    const expectId = `${pid}-q${String(i + 1).padStart(2, '0')}`
    if (q.id !== expectId) err(id, `id must be ${expectId} (array order)`)
    if (allIds.has(q.id)) err(id, 'duplicate id across bank')
    allIds.add(q.id)
    if (q.paperId !== pid) err(id, 'paperId mismatch')
    if (!scenIds.has(q.scenarioId)) err(id, `unknown scenarioId ${q.scenarioId}`)
    if (seenScenarioOrder[seenScenarioOrder.length - 1] !== q.scenarioId) {
      if (seenScenarioOrder.includes(q.scenarioId)) err(id, 'questions of a scenario must be contiguous')
      seenScenarioOrder.push(q.scenarioId)
    }
    perScenario[q.scenarioId] = (perScenario[q.scenarioId] || 0) + 1
    if (!perDomain.hasOwnProperty(q.domain)) err(id, `domain ${q.domain} invalid`)
    else perDomain[q.domain]++
    if (!TASK_STATEMENTS[q.task]) err(id, `task ${q.task} invalid`)
    else if (`d${q.task[0]}` !== q.domain) err(id, `task ${q.task} does not belong to ${q.domain}`)
    perTask[q.task] = (perTask[q.task] || 0) + 1
    if (!['core', 'scenario', 'hard'].includes(q.difficulty)) err(id, 'difficulty must be core|scenario|hard')
    if (!nonEmpty(q.prompt)) err(id, 'prompt required')
    if (q.situation != null && !nonEmpty(q.situation)) err(id, 'situation must be a non-empty string or omitted')
    if (!nonEmpty(q.explanation)) err(id, 'explanation required')
    const nOpts = q.type === 'multi' ? 5 : 4
    if (q.type === 'single') {
      if (q.select !== 1) err(id, 'single items have select 1')
    } else if (q.type === 'multi') {
      multi++
      if (![2, 3].includes(q.select)) err(id, 'multi items select 2 or 3')
      if (!new RegExp(`choose (two|three|${q.select})`, 'i').test(q.prompt)) warn(id, 'multi prompt should say "Choose two/three"')
    } else err(id, 'type must be single|multi')
    if (!Array.isArray(q.options) || q.options.length !== nOpts) err(id, `needs ${nOpts} options`)
    const texts = new Set()
    q.options?.forEach((o, oi) => {
      if (!nonEmpty(o?.text)) err(id, `option ${oi} text required`)
      if (!nonEmpty(o?.why)) err(id, `option ${oi} why required`)
      const t = (o?.text || '').trim().toLowerCase()
      if (texts.has(t)) err(id, `option ${oi} duplicates another option`)
      texts.add(t)
    })
    if (!Array.isArray(q.correct) || q.correct.length !== q.select) err(id, 'correct[] length must equal select')
    else {
      if (new Set(q.correct).size !== q.correct.length) err(id, 'correct[] has duplicates')
      if (q.correct.some((c) => !Number.isInteger(c) || c < 0 || c >= nOpts)) err(id, 'correct index out of range')
    }
    if (q.docsNote != null && !nonEmpty(q.docsNote)) err(id, 'docsNote must be non-empty or omitted')
  })
  for (const d of DOMAINS_V2) if (perDomain[d.id] !== d.perPaper) err(pid, `domain ${d.id}: ${perDomain[d.id]}/${d.perPaper}`)
  for (const t of Object.keys(TASK_STATEMENTS)) if (!perTask[t]) err(pid, `task ${t} not covered`)
  if (multi < 5 || multi > 7) err(pid, `multi-select count ${multi} (want 5-7)`)
  for (const [s, n] of Object.entries(perScenario)) if (n < 8 || n > 22) warn(s, `${n} questions (want 8-22)`)
  summary.push(`${pid}: ${questions?.length} Qs | ${DOMAINS_V2.map((d) => `${d.id}:${perDomain[d.id]}`).join(' ')} | multi:${multi} | scenarios: ${Object.entries(perScenario).map(([s, n]) => `${s}=${n}`).join(' ')}`)
}

console.log('--- Bank v2 validation ---')
summary.forEach((s) => console.log(s))
if (warnings.length) { console.log('\nWarnings:'); warnings.forEach((w) => console.log('  ! ' + w)) }
if (errors.length) { console.log(`\n${errors.length} ERROR(S):`); errors.forEach((e) => console.log('  x ' + e)); process.exit(1) }
console.log(`\nOK - ${files.length} paper(s) valid.`)
