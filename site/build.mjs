// Builds the public pages (privacy, terms, support) for GitHub Pages into site/dist.
//   node site/build.mjs            preview: missing details show as marked gaps
//   node site/build.mjs --release  refuses to build while site/details.json has gaps
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dist = join(here, 'dist')
const read = (p) => readFileSync(join(here, p), 'utf8')
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const APP = 'Claude Certification Tracer'
const GAPS = {
  legalName: 'YOUR LEGAL NAME',
  contactEmail: 'CONTACT EMAIL',
  governingLaw: 'STATE AND COUNTRY WHOSE LAW APPLIES',
  effectiveDate: 'DATE PUBLISHED',
}
const PAGES = [
  { file: 'index', out: '', title: APP },
  { file: 'privacy', out: 'privacy', title: 'Privacy policy' },
  { file: 'terms', out: 'terms', title: 'Terms of use' },
  { file: 'support', out: 'support', title: 'Support' },
]

const details = JSON.parse(read('details.json'))
const missing = Object.keys(GAPS).filter((k) => !String(details[k] ?? '').trim())
if (process.argv.includes('--release') && missing.length) {
  console.error(`Not ready to publish. Fill in site/details.json: ${missing.join(', ')}`)
  process.exit(1)
}

const value = (key) => {
  if (!(key in GAPS)) throw new Error(`Unknown detail {{${key}}}`)
  if (missing.includes(key)) return `<mark>[${GAPS[key]}]</mark>`
  const v = escape(details[key].trim())
  return key === 'contactEmail' ? `<a href="mailto:${v}">${v}</a>` : v
}

rmSync(dist, { recursive: true, force: true })
const layout = read('layout.html')
for (const { file, out, title } of PAGES) {
  const root = out ? '../' : './'
  const html = layout
    .replace('{{content}}', () => read(`pages/${file}.html`))
    .replaceAll('{{title}}', title === APP ? title : `${title} · ${APP}`)
    .replaceAll('{{root}}', root)
    .replaceAll('{{draft}}', missing.length ? '<p class="draft">Draft. The marked details are still to be filled in.</p>' : '')
    .replace(/\{\{(\w+)\}\}/g, (_, key) => value(key))
  mkdirSync(join(dist, out), { recursive: true })
  writeFileSync(join(dist, out, 'index.html'), html)
}
cpSync(join(here, 'static'), dist, { recursive: true })
console.log(`Built ${PAGES.length} pages in site/dist${missing.length ? ` (draft, missing: ${missing.join(', ')})` : ''}`)
