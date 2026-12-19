// PreToolUse hook for Read/Edit/Write: blocks touching secrets and editing applied migrations.
// Exit 2 blocks the call; stderr is shown to the model as the reason.
import { readFileSync } from 'node:fs'
import { isCommitted, rel } from '../../scripts/rules.mjs'

const input = JSON.parse(readFileSync(0, 'utf8'))
const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path
if (!file) process.exit(0)
const r = rel(file)
const block = (msg) => {
  process.stderr.write(`Blocked by .claude/hooks/guard_files.mjs: ${msg}\n`)
  process.exit(2)
}

if (/^\.env(\.|$)/.test(r) && r !== '.env.example')
  block(`${r} holds secrets. Read .env.example for variable names; ask the owner to change real values.`)

if (input.tool_name !== 'Read' && /^supabase\/migrations\/.+\.sql$/.test(r) && isCommitted(r))
  block(`${r} is committed, so treat it as applied. Never edit an applied migration; run \`npx supabase migration new <name> </dev/null\` instead (DEC-017).`)

process.exit(0)
