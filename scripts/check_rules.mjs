// Checks the codebase rules from AGENTS.md. Exit 1 on any failure.
// Usage: node scripts/check_rules.mjs           whole repo
//        node scripts/check_rules.mjs <file>...  only those files
import { allSourceFiles, checkFile, checkRepo, format, rel } from './rules.mjs'

const args = process.argv.slice(2)
const files = args.length ? args.map(rel) : allSourceFiles()
const fails = [...files.flatMap((f) => checkFile(f)), ...(args.length ? [] : checkRepo())]

for (const f of fails) console.log(format(f))
const errors = fails.filter((f) => f.rule !== 'warn').length
console.log(errors ? `\n${errors} rule failure(s).` : `Rules OK (${files.length} files).`)
process.exit(errors ? 1 : 0)
