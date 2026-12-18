// data/exams/validate.mjs — structural validator for every exam's question bank.
// The paper rules come from each exam's blueprint (data/exams/<examId>/blueprint.mjs).
// Run: node data/exams/validate.mjs                    (every exam, every paper)
//      node data/exams/validate.mjs ccar-p             (one exam)
//      node data/exams/validate.mjs ccar-p ccar-p-p1   (one paper, even before it is added to bank.mjs)
//      node data/exams/validate.mjs ccar-f p3
import { readdirSync, existsSync } from 'node:fs'
import { EXAMS, getBlueprint } from './registry.mjs'
import { BANKS } from './banks.mjs'

const nonEmpty = (s) => typeof s === 'string' && s.trim().length > 0
const words = (s) => (s || '').trim().split(/\s+/).length

// Structural checks on a blueprint. Returns a list of error strings.
export function checkBlueprint(b) {
  const out = []
  const fail = (m) => out.push(`[${b?.examId ?? 'blueprint'}] ${m}`)
  for (const k of ['examId', 'code', 'name', 'short', 'audience']) if (!nonEmpty(b?.[k])) fail(`${k} required`)
  if (!Number.isInteger(b.items) || b.items < 1) fail('items must be a positive integer')
  if (!Number.isInteger(b.minutes) || b.minutes < 1) fail('minutes must be a positive integer')
  if (!Array.isArray(b.scale) || b.scale.length !== 2) fail('scale must be [min, max]')
  else if (!(b.pass > b.scale[0] && b.pass <= b.scale[1])) fail('pass must lie inside the scale')
  if (typeof b.paperPrefix !== 'string') fail('paperPrefix must be a string')
  const ds = b.domains ?? []
  if (!ds.length) fail('domains required')
  ds.forEach((d, i) => {
    if (d.id !== `d${i + 1}` || d.num !== i + 1) fail(`domain ${i + 1} must be { id: 'd${i + 1}', num: ${i + 1} }`)
    if (!nonEmpty(d.name)) fail(`${d.id}: name required`)
  })
  const weight = ds.reduce((s, d) => s + d.weight, 0)
  if (weight !== 100) fail(`domain weights sum to ${weight}, not 100`)
  const per = ds.reduce((s, d) => s + d.perPaper, 0)
  if (per !== b.items) fail(`perPaper sums to ${per}, not ${b.items} items`)
  const tasks = Object.keys(b.taskStatements ?? {})
  if (!tasks.length) fail('taskStatements required')
  for (const t of tasks) {
    if (!/^\d+\.\d+$/.test(t)) fail(`task id ${t} must look like 1.1`)
    else if (!ds.some((d) => d.num === Number(t.split('.')[0]))) fail(`task ${t} has no domain ${t.split('.')[0]}`)
    if (!nonEmpty(b.taskStatements[t])) fail(`task ${t} needs a title`)
  }
  for (const d of ds) if (!tasks.some((t) => Number(t.split('.')[0]) === d.num)) fail(`${d.id} has no task statements`)
  if (b.archetypes !== null && (typeof b.archetypes !== 'object' || !Object.keys(b.archetypes ?? {}).length)) {
    fail('archetypes must be an object or null')
  }
  if (b.scenariosPerPaper !== null && !(Number.isInteger(b.scenariosPerPaper) && b.scenariosPerPaper > 0)) {
    fail('scenariosPerPaper must be a positive integer or null')
  }
  if (!b.multiSelect || !(b.multiSelect.min <= b.multiSelect.max)) fail('multiSelect must be { min, max }')
  return out
}

// Checks one paper module ({ paper, scenarios, questions }) against its blueprint.
// seenIds collects question ids so duplicates across a bank are caught.
// Returns { errors, warnings, summary }.
export function checkPaper(b, mod, pid, seenIds = new Set()) {
  const errors = []
  const warnings = []
  const err = (where, msg) => errors.push(`[${where}] ${msg}`)
  const warn = (where, msg) => warnings.push(`[${where}] ${msg}`)
  const { paper, scenarios = [], questions } = mod ?? {}
  const perDomain = Object.fromEntries(b.domains.map((d) => [d.id, 0]))
  const domainNum = Object.fromEntries(b.domains.map((d) => [d.id, d.num]))
  const tasks = Object.keys(b.taskStatements)
  if (!paper || paper.id !== pid) err(pid, `paper.id must be ${pid}`)
  if (!nonEmpty(paper?.title)) err(pid, 'paper.title required')

  // scenarios: exactly scenariosPerPaper of them, or none at all for exams whose items are
  // standalone (scenariosPerPaper null, e.g. CCAR-P)
  if (!Array.isArray(scenarios)) err(pid, 'scenarios must be an array (empty for standalone exams)')
  const scenList = Array.isArray(scenarios) ? scenarios : []
  if (b.scenariosPerPaper != null && scenList.length !== b.scenariosPerPaper) {
    err(pid, `needs exactly ${b.scenariosPerPaper} scenarios (has ${scenList.length})`)
  }
  if (b.scenariosPerPaper == null && scenList.length) {
    err(pid, `${b.code} items are standalone: scenarios must be [] (has ${scenList.length})`)
  }
  const scenIds = new Set()
  scenList.forEach((s, si) => {
    const expect = `${pid}-s${si + 1}`
    const where = s?.id ?? `${pid}#s${si}`
    if (s?.id !== expect) err(where, `scenario id must be ${expect} (array order)`)
    scenIds.add(s?.id)
    if (b.archetypes) {
      if (!b.archetypes[s?.archetype]) err(where, `archetype "${s?.archetype}" invalid`)
    } else if (s?.archetype != null && !nonEmpty(s.archetype)) err(where, 'archetype must be a non-empty string or omitted')
    if (!nonEmpty(s?.title)) err(where, 'title required')
    if (!nonEmpty(s?.setup) || words(s.setup) < 35) err(where, 'setup must be a real paragraph (>= 35 words)')
    if (!Array.isArray(s?.systems) || !s.systems.length) err(where, 'systems[] required')
    if (!Array.isArray(s?.constraints) || !s.constraints.length) err(where, 'constraints[] required')
  })

  // questions
  if (!Array.isArray(questions) || questions.length !== b.items) {
    err(pid, `needs exactly ${b.items} questions (has ${questions?.length})`)
  }
  const perTask = {}
  const perScenario = {}
  let multi = 0
  const runs = [] // scenario id of each contiguous run of items (null for standalone items)
  ;(Array.isArray(questions) ? questions : []).forEach((q, i) => {
    const id = q.id ?? `${pid}#${i}`
    const expectQ = `${pid}-q${String(i + 1).padStart(2, '0')}`
    if (q.id !== expectQ) err(id, `id must be ${expectQ} (array order)`)
    if (seenIds.has(q.id)) err(id, 'duplicate id across bank')
    seenIds.add(q.id)
    if (q.paperId !== pid) err(id, 'paperId mismatch')
    const sid = q.scenarioId ?? null
    if (sid !== null && b.scenariosPerPaper == null) {
      err(id, `${b.code} items are standalone: remove scenarioId`)
    } else if (sid !== null) {
      if (!scenIds.has(sid)) err(id, `unknown scenarioId ${sid}`)
      perScenario[sid] = (perScenario[sid] || 0) + 1
    } else if (b.scenariosPerPaper != null) {
      err(id, 'scenarioId required: every item of this exam belongs to a scenario')
    }
    if (runs[runs.length - 1] !== sid) {
      if (sid !== null && runs.includes(sid)) err(id, 'questions of a scenario must be contiguous')
      runs.push(sid)
    }
    if (!Object.hasOwn(perDomain, q.domain)) err(id, `domain ${q.domain} invalid`)
    else perDomain[q.domain]++
    if (!b.taskStatements[q.task]) err(id, `task ${q.task} invalid`)
    else if (Number(String(q.task).split('.')[0]) !== domainNum[q.domain]) err(id, `task ${q.task} does not belong to ${q.domain}`)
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
  for (const s of scenIds) if (s && !perScenario[s]) err(s, 'scenario has no questions')
  for (const d of b.domains) if (perDomain[d.id] !== d.perPaper) err(pid, `domain ${d.id} has ${perDomain[d.id]} items; the blueprint wants ${d.perPaper}`)
  if (b.items >= tasks.length) for (const t of tasks) if (!perTask[t]) err(pid, `task ${t} not covered`)
  if (multi < b.multiSelect.min || multi > b.multiSelect.max) {
    err(pid, `multi-select count ${multi} (want ${b.multiSelect.min}-${b.multiSelect.max})`)
  }
  if (b.scenarioItems) {
    for (const [s, n] of Object.entries(perScenario)) {
      if (n < b.scenarioItems.min || n > b.scenarioItems.max) warn(s, `${n} questions (want ${b.scenarioItems.min}-${b.scenarioItems.max})`)
    }
  }
  const summary = `${pid}: ${questions?.length} Qs | ${b.domains.map((d) => `${d.id}:${perDomain[d.id]}`).join(' ')} | multi:${multi}` +
    (scenIds.size ? ` | scenarios: ${Object.entries(perScenario).map(([s, n]) => `${s}=${n}`).join(' ')}` : '')
  return { errors, warnings, summary }
}

// Paper files present on disk: data/exams/<examId>/papers/p<N>.mjs, in numeric order.
export function paperFiles(examId) {
  const dir = new URL(`./${examId}/papers/`, import.meta.url)
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^p\d+\.mjs$/.test(f))
    .sort((a, c) => Number(a.slice(1, -4)) - Number(c.slice(1, -4)))
}

// Validates one exam: every paper in its bank.mjs (ids p1..pN with the exam's prefix, in
// order), and every paper file must be listed there. With onlyPaper, checks that one file only.
export async function validateExam(b, onlyPaper) {
  const errors = [...checkBlueprint(b)]
  const warnings = []
  const lines = []
  if (errors.length) return { errors, warnings, lines }
  const bank = BANKS[b.examId]
  if (!Array.isArray(bank)) {
    errors.push(`[${b.examId}] no bank: add it to data/exams/banks.mjs`)
    return { errors, warnings, lines }
  }
  const files = paperFiles(b.examId)
  const seen = new Set()
  const add = (r) => { errors.push(...r.errors); warnings.push(...r.warnings); lines.push(r.summary) }
  if (onlyPaper) {
    // Read straight from the file so a draft can be checked before it joins bank.mjs.
    const f = files.find((x) => `${b.paperPrefix}${x.slice(0, -4)}` === onlyPaper)
    if (!f) errors.push(`[${b.examId}] no file for paper ${onlyPaper} in data/exams/${b.examId}/papers/`)
    else add(checkPaper(b, (await import(new URL(`./${b.examId}/papers/${f}`, import.meta.url))).default, onlyPaper, seen))
    return { errors, warnings, lines }
  }
  bank.forEach((mod, i) => add(checkPaper(b, mod, `${b.paperPrefix}p${i + 1}`, seen)))
  const listed = new Set(bank.map((m) => m?.paper?.id))
  for (const f of files) {
    if (!listed.has(`${b.paperPrefix}${f.slice(0, -4)}`)) errors.push(`[${b.examId}] papers/${f} is not listed in data/exams/${b.examId}/bank.mjs`)
  }
  if (!bank.length) lines.push('no papers yet')
  return { errors, warnings, lines }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [onlyExam, onlyPaper] = process.argv.slice(2)
  let exams = EXAMS
  if (onlyExam) {
    try { exams = [getBlueprint(onlyExam)] } catch (e) { console.error(e.message); process.exit(1) }
  }
  const errors = []
  const warnings = []
  for (const id of Object.keys(BANKS)) if (!EXAMS.some((b) => b.examId === id)) errors.push(`[${id}] bank has no blueprint in registry.mjs`)
  for (const b of EXAMS) if (!BANKS[b.examId]) errors.push(`[${b.examId}] no bank: add it to data/exams/banks.mjs`)
  console.log('--- Question bank validation ---')
  for (const b of exams) {
    const r = await validateExam(b, onlyPaper)
    errors.push(...r.errors)
    warnings.push(...r.warnings)
    console.log(`${b.code}: ${b.items} items, ${b.domains.length} domains, ${Object.keys(b.taskStatements ?? {}).length} task statements`)
    r.lines.forEach((s) => console.log('  ' + s))
  }
  if (warnings.length) { console.log('\nWarnings:'); warnings.forEach((w) => console.log('  ! ' + w)) }
  if (errors.length) { console.log(`\n${errors.length} ERROR(S):`); errors.forEach((e) => console.log('  x ' + e)); process.exit(1) }
  console.log(`\nOK - ${exams.length} exam(s) valid.`)
}
