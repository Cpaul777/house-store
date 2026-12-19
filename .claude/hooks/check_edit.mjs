// PostToolUse hook for Edit/Write: runs the codebase rules on the file just changed.
// Exit 2 sends the failures back to the model so it fixes them before moving on.
import { readFileSync } from 'node:fs'
import { checkFile, format, rel } from '../../scripts/rules.mjs'

const input = JSON.parse(readFileSync(0, 'utf8'))
const file = input.tool_input?.file_path
if (!file) process.exit(0)
const r = rel(file)
if (!/^(src|api)\/.+\.(ts|tsx|css)$/.test(r)) process.exit(0)

const fails = checkFile(r).filter((f) => f.rule !== 'warn')
if (!fails.length) process.exit(0)
process.stderr.write(`Codebase rules failed (scripts/rules.mjs):\n${fails.map(format).join('\n')}\nFix these before continuing.\n`)
process.exit(2)
