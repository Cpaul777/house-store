// Shows a wayfinder map's frontier. Usage: node scripts/wayfinder.mjs <effort>
// Tickets are .scratch/<effort>/NN-<slug>.md with Type:, Status: and Blocked by: lines (see the wayfinder skill).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { ROOT } from './rules.mjs'

const effort = process.argv[2]
const dir = effort && path.join(ROOT, '.scratch', effort)
if (!dir || !existsSync(dir)) {
  const all = existsSync(path.join(ROOT, '.scratch')) ? readdirSync(path.join(ROOT, '.scratch')).filter((d) => d !== 'handoffs') : []
  console.log(`Usage: node scripts/wayfinder.mjs <effort>\nEfforts: ${all.join(', ') || 'none'}`)
  process.exit(effort ? 1 : 0)
}

const problems = []
if (!existsSync(path.join(dir, 'map.md'))) problems.push('map.md is missing')
const tickets = readdirSync(dir)
  .filter((f) => /^\d+-.+\.md$/.test(f))
  .map((f) => {
    const text = readFileSync(path.join(dir, f), 'utf8')
    const field = (name) => text.match(new RegExp(`^${name}:\\s*(.+)$`, 'mi'))?.[1].trim()
    const t = { id: f.match(/^(\d+)/)[1], file: f, title: text.match(/^#\s*(.+)$/m)?.[1] ?? f, type: field('Type'), status: field('Status')?.toLowerCase(), blockedBy: (field('Blocked by') ?? 'none').replace(/\(.*\)/, '').split(/[,\s]+/).filter((x) => /^\d+$/.test(x)) }
    if (!['research', 'prototype', 'grill', 'task'].includes(t.type)) problems.push(`${f}: Type must be research, prototype, grill or task`)
    if (!['open', 'claimed', 'resolved'].includes(t.status)) problems.push(`${f}: Status must be open, claimed or resolved`)
    if (t.status === 'resolved' && !/^## Answer/m.test(text)) problems.push(`${f}: resolved without a "## Answer" section`)
    return t
  })

const byId = new Map(tickets.map((t) => [t.id, t]))
for (const t of tickets) for (const b of t.blockedBy) if (!byId.has(b)) problems.push(`${t.file}: blocked by unknown ticket ${b}`)
const unblocked = (t) => t.blockedBy.every((b) => byId.get(b)?.status === 'resolved')
const show = (list) => (list.length ? list.map((t) => `  ${t.id} [${t.type}] ${t.title}`).join('\n') : '  none')

console.log(`Frontier (open, unblocked):\n${show(tickets.filter((t) => t.status === 'open' && unblocked(t)))}`)
console.log(`Claimed:\n${show(tickets.filter((t) => t.status === 'claimed'))}`)
console.log(`Blocked:\n${show(tickets.filter((t) => t.status === 'open' && !unblocked(t)))}`)
console.log(`Resolved: ${tickets.filter((t) => t.status === 'resolved').length} of ${tickets.length}`)
if (problems.length) {
  console.log(`\nProblems:\n${problems.map((p) => `  ${p}`).join('\n')}`)
  process.exit(1)
}
