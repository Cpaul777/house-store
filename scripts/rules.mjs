// Deterministic checks for the rules in AGENTS.md. Each rule names the decision it enforces.
// Used by scripts/check_rules.mjs (whole repo) and .claude/hooks/check_edit.mjs (one edited file).
// No dependencies, so it runs under Windows node, WSL node and in hooks alike.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const posix = (p) => p.split(path.sep).join('/')
export const rel = (abs) => posix(path.relative(ROOT, path.resolve(abs)))

const CODE = /\.(ts|tsx)$/
const TEST = /\.test\.(ts|tsx)$/

function walk(dir) {
  const abs = path.join(ROOT, dir)
  if (!existsSync(abs)) return []
  return readdirSync(abs).flatMap((name) => {
    const r = `${dir}/${name}`
    return statSync(path.join(ROOT, r)).isDirectory() ? walk(r) : [r]
  })
}

function imports(text) {
  const out = []
  const re = /(?:^|\n)\s*(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g
  for (const m of text.matchAll(re)) {
    const line = text.slice(0, m.index).split('\n').length + (m[0].startsWith('\n') ? 1 : 0)
    out.push({ spec: m[2] ?? m[3], typeOnly: Boolean(m[1]), line })
  }
  return out
}

function resolveSpec(file, spec) {
  if (!spec.startsWith('.')) return spec
  return path.posix.normalize(path.posix.join(path.posix.dirname(file), spec))
}

const featureOf = (p) => p.match(/^src\/features\/([^/]+)\//)?.[1]

/** Rules that look at one file. `file` is repo-relative with forward slashes; `text` defaults to its contents. */
export function checkFile(file, text) {
  const fails = []
  const fail = (rule, line, msg) => fails.push({ rule, file, line, msg })
  if (text === undefined) {
    const abs = path.join(ROOT, file)
    if (!existsSync(abs)) return fails
    text = readFileSync(abs, 'utf8')
  }
  const lines = text.split('\n')
  const inSrc = file.startsWith('src/')
  const feature = featureOf(file)

  // DEC-019: snake_case names; feature files carry the feature prefix.
  if (/^src\/(features|utils|components)\//.test(file)) {
    const base = path.posix.basename(file)
    if (!/^[a-z0-9_]+(\.test)?\.(ts|tsx|css)$/.test(base)) fail('snake-case', 1, `"${base}" must be snake_case (DEC-019).`)
  }
  if (feature) {
    const inner = file.slice(`src/features/${feature}/`.length).split('/')
    if (inner.length === 1 && !inner[0].startsWith(`${feature}_`))
      fail('feature-prefix', 1, `Files in src/features/${feature}/ start with "${feature}_" (DEC-019).`)
    if (inner.length > 1 && inner[0] !== `${feature}_components`)
      fail('feature-prefix', 1, `Subfolder must be "${feature}_components/" (DEC-019).`)
  }

  if (CODE.test(file)) {
    const isPresentation = /_view\.tsx$/.test(file) || /_components\//.test(file) || file.startsWith('src/components/')
    for (const { spec, typeOnly, line } of imports(text)) {
      const target = resolveSpec(file, spec)
      const other = featureOf(`${target}/`)
      if (feature && other && other !== feature)
        fail('feature-isolation', line, `features/${feature} imports features/${other}. Move shared code to src/utils/ or src/components/ (DEC-019).`)
      if (inSrc && /^api(\/|$)/.test(target)) fail('no-api-in-src', line, 'src/ must not import from api/ (the secret key lives there, DEC-004).')
      if (isPresentation && !typeOnly && (/src\/utils\/(supabase|api)$/.test(target) || spec === '@supabase/supabase-js'))
        fail('view-no-data', line, 'Views and components get data only through their controller (architecture.md).')
      if (inSrc && spec === '@supabase/supabase-js' && !typeOnly && file !== 'src/utils/supabase.ts')
        fail('one-client', line, 'Only src/utils/supabase.ts creates the Supabase client; use `import type` for types.')
    }

    lines.forEach((raw, i) => {
      const line = raw.trim()
      if (line.startsWith('//') || line.startsWith('*')) return
      const n = i + 1
      if (inSrc && /SUPABASE_SECRET_KEY|service_role|sb_secret_/.test(raw))
        fail('secret-key', n, 'The secret key is server-only: it belongs in api/ behind requireAdmin (DEC-004).')
      if (/VITE_[A-Z0-9_]*SECRET/.test(raw)) fail('secret-key', n, 'A VITE_ variable ships to every browser; never put a secret in one (DEC-004).')
      if (inSrc && !TEST.test(file) && file !== 'src/utils/money.ts' && /[*/]\s*100\b|\.toFixed\(|parseFloat\(/.test(raw))
        fail('money', n, 'Convert money only through src/utils/money.ts (DEC-008).')
    })
    for (const m of text.matchAll(/from\(\s*['"]utang_entries['"]\s*\)[^;]*?\.(update|upsert)\(/g))
      fail('utang-append-only', text.slice(0, m.index).split('\n').length, 'Utang entries are never updated; add a correction entry (DEC-007, DEC-018).')
  }
  return fails
}

function git(args) {
  try {
    return execFileSync('git', ['-c', 'safe.directory=*', '-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    return null
  }
}

/** True when the file is in the last commit, i.e. treat a migration as applied (DEC-017). Null if git is unavailable. */
export function isCommitted(file) {
  const out = git(['ls-tree', '--name-only', 'HEAD', '--', file])
  return out === null ? null : out.trim() === file
}

/** Rules that need the whole repo. */
export function checkRepo() {
  const fails = []
  const migrations = walk('supabase/migrations').filter((f) => f.endsWith('.sql'))
  const sql = migrations.map((f) => readFileSync(path.join(ROOT, f), 'utf8')).join('\n').toLowerCase()

  // DEC-004: every table has row-level security.
  for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?(\w+)"?/g)) {
    const t = m[1]
    if (!new RegExp(`alter\\s+table\\s+(?:only\\s+)?(?:public\\.)?"?${t}"?\\s+enable\\s+row\\s+level\\s+security`).test(sql))
      fails.push({ rule: 'rls-every-table', file: 'supabase/migrations', line: 0, msg: `Table "${t}" has no "enable row level security" (DEC-004).` })
  }

  // DEC-017: never edit an applied (committed) migration.
  const status = git(['status', '--porcelain', '--', 'supabase/migrations'])
  if (status === null) fails.push({ rule: 'warn', file: 'supabase/migrations', line: 0, msg: 'git unavailable: applied-migration check skipped.' })
  else
    for (const l of status.split('\n').filter(Boolean))
      if (!l.startsWith('??') && !l.startsWith('A '))
        fails.push({ rule: 'migration-immutable', file: l.slice(3), line: 0, msg: 'Applied migrations are never edited; create a new one (DEC-017).' })
  return fails
}

export function allSourceFiles() {
  return [...walk('src'), ...walk('api')].filter((f) => CODE.test(f) || f.endsWith('.css'))
}

export const format = (f) => `${f.rule === 'warn' ? 'WARN' : 'FAIL'} [${f.rule}] ${f.file}${f.line ? `:${f.line}` : ''}  ${f.msg}`
