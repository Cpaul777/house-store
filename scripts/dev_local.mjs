// Runs the app against a local Supabase in Docker, so testing never touches the live store.
//   npm run dev:local            start the database and the app
//   npm run dev:local -- reset   wipe the local database, reapply migrations and supabase/seed.sql
//   npm run dev:local -- stop    stop the database (its data is kept)
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import { ROOT } from './rules.mjs'

const PORT = 5174 // not 5173, so a tab on the live database is never mistaken for this one
const command = process.argv[2] ?? 'start'
if (!['start', 'reset', 'stop'].includes(command)) {
  console.error(`Unknown command "${command}". Use start, reset or stop.`)
  process.exit(1)
}

// The CLI runs from a copy that is not linked to the live project, so nothing here can reach it.
const source = path.join(ROOT, 'supabase')
const workdir = path.join(ROOT, 'node_modules/.cache/supabase-local')
const copy = path.join(workdir, 'supabase')
rmSync(copy, { recursive: true, force: true })
mkdirSync(path.join(copy, '.temp'), { recursive: true })
for (const f of ['config.jsonc', 'migrations', 'seed.sql']) cpSync(path.join(source, f), path.join(copy, f), { recursive: true })
// Match the live versions, except PostgREST: live's v17.1 has no published image, so the CLI's default is used.
for (const f of ['postgres-version', 'gotrue-version', 'storage-version']) {
  const from = path.join(source, '.temp', f)
  if (existsSync(from)) cpSync(from, path.join(copy, '.temp', f))
}

const cli = path.join(ROOT, 'node_modules/.bin/supabase')
const supabase = (args, stdio = 'inherit') => execFileSync(cli, [...args, '--workdir', workdir], { stdio, encoding: 'utf8' })

try {
  if (command === 'stop') {
    supabase(['stop'])
    process.exit(0)
  }
  // Only what the app uses, plus Studio for looking at the data.
  supabase(['start', '-x', 'realtime,imgproxy,mailpit,edge-runtime,logflare,vector,supavisor'], ['ignore', 'ignore', 'inherit'])
  if (command === 'reset') {
    supabase(['db', 'reset', '--local'])
    process.exit(0)
  }
} catch {
  console.error('\nThe local Supabase command failed (see above). Is Docker running?')
  process.exit(1)
}

const status = JSON.parse(supabase(['status', '-o', 'json'], ['ignore', 'pipe', 'ignore']))
if (!['127.0.0.1', 'localhost'].includes(new URL(status.API_URL).hostname)) throw new Error('Refusing to start: the database is not local.')

const proxy = Object.fromEntries(['/auth/v1', '/rest/v1', '/storage/v1'].map((p) => [p, status.API_URL]))
const server = await createServer({
  root: ROOT,
  cacheDir: path.join(ROOT, 'node_modules/.vite-local'), // separate, so `npm run dev` can run at the same time
  // The browser talks to Supabase through this server, so forwarded ports (Codespaces, a phone) work too.
  // These override .env, which may point at the live project.
  define: {
    'import.meta.env.VITE_SUPABASE_URL': 'location.origin',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(status.PUBLISHABLE_KEY ?? status.ANON_KEY),
  },
  server: { port: PORT, strictPort: true, proxy },
  plugins: [{
    name: 'no-local-api',
    configureServer(s) {
      s.middlewares.use('/api', (_req, res) => {
        res.writeHead(501, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ error: 'Not available in local testing: api/ functions run only on Vercel.' }))
      })
    },
  }],
})
await server.listen()
server.printUrls()
console.log('  LOCAL database. Log in as admin / localtest or member / localtest')
console.log(`  Studio (browse the data): ${status.STUDIO_URL}`)
