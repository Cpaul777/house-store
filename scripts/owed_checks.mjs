// Lists the checks that `npm run verify` cannot do for the files you changed.
// Usage: node scripts/owed_checks.mjs [base-ref]   (default: uncommitted + untracked changes)
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { ROOT } from './rules.mjs'

const git = (...a) => execFileSync('git', ['-c', 'safe.directory=*', '-C', ROOT, ...a], { encoding: 'utf8' })
const base = process.argv[2]
let changed
try {
  changed = [...new Set([...git('diff', '--name-only', base ? `${base}...HEAD` : 'HEAD').split('\n'), ...git('diff', '--name-only').split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean))]
} catch {
  console.log('Owed checks: git unavailable, so changed files are unknown. List them yourself.')
  process.exit(0)
}
const has = (re) => changed.some((f) => re.test(f))
const owed = []
const warn = []

const uiFeatures = new Set()
for (const f of changed) {
  const m = f.match(/^src\/features\/([^/]+)\/(.+_view\.tsx|[^/]+_components\/)/)
  if (m) uiFeatures.add(m[1])
}
if (has(/^src\/(App\.tsx|index\.css|components\/)/)) uiFeatures.add('(app shell)')
for (const feat of uiFeatures) {
  const map = `docs/feature-map/${feat}.md`
  owed.push(`UI ${feat}: run the dev server, check at 360px in light and dark. ${existsSync(path.join(ROOT, map)) ? `Walk every journey in ${map}.` : 'No feature-map file yet; say which journeys you walked.'}`)
}
if (has(/^src\/index\.css$/) && !has(/^docs\/design-system\.md$/)) warn.push('src/index.css changed without docs/design-system.md (DEC-014).')

for (const f of changed.filter((f) => /^src\/(features\/[^/]+\/[^/]+_model|utils\/[^/]+)\.ts$/.test(f))) {
  const test = f.startsWith('src/utils/') ? 'src/utils/utils.test.ts' : f.replace(/\.ts$/, '.test.ts')
  if (!changed.includes(test)) warn.push(`${f} changed but ${test} did not. Add a case for the new behavior, or say why none is needed.`)
}
if (has(/^supabase\/migrations\//)) {
  owed.push('Migration: show the SQL to the owner. Only the owner approves `npx supabase db push --remote` (dry-run first). After the push, run the check-live skill.')
  if (!has(/^docs\/architecture\.md$/)) warn.push('Migration changed but docs/architecture.md (data model) did not.')
}
if (has(/^api\//)) owed.push('api/: not run on Vercel. After a deploy, a non-admin must get 403 and an admin must succeed. Report it as not run until then.')
if (has(/^(\.claude\/(hooks|settings)|scripts\/)/)) owed.push('Harness: trigger each changed hook or script once and show it firing (and staying quiet on good input).')

console.log('\nOwed checks (automation does not cover these):')
console.log(owed.length ? owed.map((o) => `- ${o}`).join('\n') : '- none for these files')
if (warn.length) console.log(`\nWarnings:\n${warn.map((w) => `- ${w}`).join('\n')}`)
