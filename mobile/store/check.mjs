// Checks the store listing text against each store's limits: node mobile/store/check.mjs
import { readFileSync } from 'node:fs'

let bad = 0
for (const file of ['listing-apple.md', 'listing-google.md']) {
  const text = readFileSync(new URL(file, import.meta.url), 'utf8')
  for (const [, name, max, body] of text.matchAll(/```text name=(\S+) max=(\d+)\n([\s\S]*?)\n```/g)) {
    // Apple counts keywords in bytes. Bytes are never fewer than characters, so use them there only.
    const n = name === 'apple-keywords' ? Buffer.byteLength(body) : [...body].length
    const ok = n <= Number(max)
    if (!ok) bad++
    console.log(`${ok ? 'ok  ' : 'LONG'} ${name}: ${n} of ${max}`)
  }
}
process.exit(bad ? 1 : 0)
