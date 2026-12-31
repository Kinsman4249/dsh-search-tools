// Report pinned upstreams and optional GitHub drift. Never updates pins.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const check = process.argv.includes('--check')
const data = JSON.parse(readFileSync(new URL('../docs/upstream-tools.json', import.meta.url), 'utf8'))
const rows = data.tools ?? []
console.log('Upstream tool pins:')
for (const row of rows) {
  console.log(`- ${row.id}: ${row.repo || '(no repo)'} @ ${row.ref || '(unpinned)'} [${row.status}]`)
}
if (check) {
  for (const row of rows) {
    if (!row.repo || row.ref === 'api-docs' || row.ref === 'api' || row.ref.startsWith('api-') || row.ref.startsWith('hub-') || row.ref === 'unverified' || row.ref === 'catalog' || row.ref === 'installed-cli') continue
    try {
      const output = execFileSync('gh', ['api', `repos/${row.repo}/commits?per_page=1`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      const latest = JSON.parse(output)?.[0]?.sha?.slice(0, 7)
      if (latest && row.ref.length >= 7 && latest !== row.ref.slice(0, 7)) console.log(`  drift: ${row.id} pinned ${row.ref}, latest ${latest}`)
    } catch {
      console.log(`  check skipped: ${row.id} (GitHub unavailable or repo not found)`)
    }
  }
}
