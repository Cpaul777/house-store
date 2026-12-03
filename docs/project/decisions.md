# Decision Log

The canonical record of project decisions. Other documents link here instead
of restating decisions. When a decision changes, update this file and every
affected document together. Never reuse a retired ID.

Statuses: `Approved`, `Provisional`, `Deferred`, `Open`.
All decisions below were made on 2026-12-03 by the project owner during the setup interview.
DEC-001, DEC-015 and the revisions to DEC-004, DEC-005 and DEC-010 are the owner's own; the rest were approved as recommended.

| ID | Decision | Status | Rationale | Alternatives | Consequences | Owner/source |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Release 1 scope: utang ledger (customers, charges, payments) and product list (cost price, selling price, stock count, low-stock alert). Sales recording and profit summary are deferred to release 2. | Approved | Biggest pains are utang tracking and price consistency; keep R1 small. | Include simple sales logging in R1. | "No idea of daily profit" is not solved until R2. | Owner |
| DEC-002 | Mobile-first web app, installable to the home screen, used on each family member's own phone. | Approved | One codebase, no app store, works on any phone. | Native Android app. | Limited device APIs; fine for R1 needs. Expensive to reverse. | Owner (recommended) |
| DEC-003 | One shared cloud database; every device sees the same data. | Approved | "Anyone can answer how much X owes" needs shared data. | Local-only on one counter device. | Requires internet and a hosted DB. Expensive to reverse. | Owner (recommended) |
| DEC-004 | Stack: TypeScript, React, Vite; Supabase (Postgres, auth, row-level security); `@supabase/supabase-js`. Admin-only operations that need the Supabase secret key run as Vercel functions in `api/`. | Approved | Little server code to maintain; the free tier covers a family store. The secret key must never reach browsers. | Next.js + SQLite on a self-managed server; Supabase Edge Functions for admin operations. | Vendor dependency on Supabase. The publishable key is public, so RLS is the only protection for client access. `SUPABASE_SECRET_KEY` lives only in the Vercel env and `.env.local`. Expensive to reverse. | Owner (recommended); revised 2026-12-03 to add `api/` |
| DEC-005 | Username + password login, with no real email address and no OAuth. Supabase Auth gets a placeholder email `<username>@users.sarisari.local`. Two roles: `admin` creates users, sets passwords, and changes roles (through `api/users.ts`); `user` does day-to-day work. Admins can also delete customers and products. Public sign-up is disabled. Every ledger entry and product change records who made it. | Approved | Family members may not have email addresses; the owner wants central control of accounts. | Email magic link (original DEC-005); OAuth. | No self-service password reset; admins reset passwords. Session design (timeouts, shared devices) is deferred (DEC-016). | Owner; revised 2026-12-03 |
| DEC-006 | Online connection required in R1; the app shows a clear message when offline. | Approved | Family members are mostly online; offline sync is the hardest part to build. | Offline-first with sync. | Writes fail while offline; revisit if connectivity proves unreliable. | Owner (recommended) |
| DEC-007 | Utang is an append-only ledger: charges, payments and corrections are entries; the balance is computed; mistakes are fixed with a correcting entry, never by editing or deleting. | Approved | Every balance is explainable; no silent edits. | Single editable balance field. | Slightly more rows; correction UX needed. Expensive to reverse. | Owner (recommended) |
| DEC-008 | Money is stored and computed as integer centavos; PHP only. | Approved | Avoids floating-point rounding errors. | Decimal/numeric types. | Convert only at input and display (`src/lib/money.ts`). Expensive to reverse. | Owner (recommended) |
| DEC-009 | English UI that keeps familiar local terms (utang, suki). | Approved | Simple; matches how the family talks about the store. | Full Filipino/Taglish UI. | Localization can be added later. | Owner (recommended) |
| DEC-010 | Hosting: Vercel (static app + functions) and Supabase free tier. Backup is a manual, admin-only endpoint `GET /api/backup` that downloads all tables as one JSON file. | Approved | About ₱0 running cost; one place to deploy. JSON keeps all tables in one restorable file. | Supabase paid tier (~USD 25/month) with managed backups; CSV per table. | Backups happen only when someone runs the endpoint (Q-003). | Owner; revised 2026-12-03 (host chosen, endpoint instead of CSV export) |
| DEC-011 | Testing: Vitest for ledger, money and pricing logic. UI tests later. | Approved | Money logic is the riskiest part. | UI/end-to-end tests from the start. | UI changes are checked manually until UI tests exist. | Owner (recommended) |
| DEC-012 | Coding agents: Claude Code. `AGENTS.md` is canonical; `CLAUDE.md` points to it. Project-local skills: `supabase` and `supabase-postgres-best-practices` from `supabase/agent-skills` (MIT), installed in `.claude/skills/` and pinned to commit `c9be0e9` in `skills-lock.json`. | Approved | Supabase's own guidance for schema, RLS and client work. | No skills; global install. | Skill instructions never override `AGENTS.md`. In particular, they don't permit live database changes, a `.mcp.json`, or filing GitHub issues without owner approval. Update with `npx skills update`, then review the diff. | Owner; revised 2026-12-03 (skills added) |
| DEC-013 | Agent principles: "Candor and simplicity" and "Verify outcomes, not proxies" everywhere; "Model data/state first" for DB and ledger changes; "Characterize before refactoring" is future-facing. No completion receipt. | Approved | Smallest useful set. | Full principle set; receipts. | See `AGENTS.md`. | Owner (recommended) |
| DEC-014 | Visual design direction. | Deferred | Not discussed in setup; R1 is function first. | — | No design-system doc yet; the template `src/index.css` is not an approved design. | Owner |
| DEC-015 | Products track stock in one of two ways: a count (low-stock alert at 2 or fewer, one global threshold) or a simple in-stock/out-of-stock status (e.g. cigarette packs). | Approved | Some items aren't worth counting. | Per-product thresholds; count everything. | Threshold lives in `src/lib/stock.ts`; per-product thresholds can come later. | Owner |
| DEC-016 | Session design (session length, sign-out on shared phones, login UX). | Deferred | Owner will expand on this later. | — | Supabase defaults apply until decided. | Owner |

## Open questions

| ID | Question | Notes |
| --- | --- | --- |
| Q-001 | Supabase project setup. | Project exists. Still needed: the secret key in `.env.local` and Vercel, sign-up disabled, and the migration applied. |
| Q-002 | Database schema and RLS policies for R1. | Written in `supabase/migrations/20261203000000_init.sql`; not yet applied. |
| Q-003 | Who runs `GET /api/backup`, how often, and where is the file kept? | Undecided (DEC-010). |
| Q-004 | Which static host? | Resolved: Vercel (DEC-010). |
| Q-005 | Do family members have email addresses? | Resolved: logins don't need them (DEC-005). |
| Q-006 | What should the low-stock threshold be? | Resolved: 2, plus status-only items (DEC-015). |
