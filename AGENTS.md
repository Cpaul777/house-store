# Agent Instructions

## Project
- A shop manager for a family sari-sari store: an utang ledger plus a product list with prices and stock. See [brief](docs/project/brief.md).
- Mobile-first React + TypeScript (Vite) app in `src/`, backed by Supabase, plus admin-only Vercel functions in `api/`. Schema is in `supabase/migrations/`. R1 is deployed (https://sabanal-store.vercel.app/) and the owner has checked it by hand.

## Read before editing
The code is the source of truth. Docs hold the why, the vocabulary and the decisions, so read one only when its trigger below applies. When a doc and the code disagree, trust the code and fix the doc in the same change. Don't copy into docs what the code, a config or `package.json` already says.
- [docs/project/decisions.md](docs/project/decisions.md): before any change touching scope, stack, data, auth, or hosting.
- [docs/architecture.md](docs/architecture.md): before touching data, Supabase, `src/utils/` or a feature model.
- [docs/glossary.md](docs/glossary.md): when naming domain things (utang, suki, entry kinds).
- [docs/design-system.md](docs/design-system.md): before any UI change. Phone-first; check at 360px wide.
- [docs/feature-map/](docs/feature-map/README.md): before checking a user-facing change. Check every journey listed for the feature you touched.

## Task workflow
- Simple questions and small, clear edits proceed directly. They still end with a check that the result works.
- For substantial, unfamiliar, risky, or cross-cutting work, pick the matching
  route in [playbooks](docs/ai/playbooks.md), read only that guidance, and make a brief plan.
- **When to ask, when to proceed (DEC-020).**
  - Ask the owner first when the goal, scope, stored data, or a recorded decision is unclear or would change. Ask short, specific questions, give options, and say which one you recommend.
  - Proceed without asking on reversible code and doc changes inside the agreed scope. Show the result and let the owner correct it.
  - Always stop and get approval before touching the live Supabase project, deploying, or pushing.
- **The loop: plan → execute → test → verify → repeat or finish.**
  - Split work into small units that each end in a check. Check each unit before starting the next.
  - When a check fails, find where things first went wrong and fix it there, not where the symptom shows.
  - If two fixes in a row fail the same check, stop fixing. Write down the assumption both fixes shared and test that assumption directly. If it still fails, report what you tried and ask.
- **Every plan contains these three parts:**
  1. **Acceptance criteria:** a short list of results that can be checked. Each one says what will be true when the task is done and how it will be checked: a command (`npm test`, `npm run build`), a test case, or a manual step at 360px. Write "the owner can record a payment and the balance drops by that amount", not "payment works". These criteria are the agent's verification step. The task isn't done until each one is checked. The report says pass, fail, inconclusive, or not run for each, and shows the command or step and what it printed or showed. Inconclusive is not a pass, and neither is a check on the wrong surface (a passing build doesn't prove a screen works).
  2. **Model:** which model should do the work, and why.
     - Haiku: read-only lookups and mechanical edits (renames, moves, doc fixes).
     - Sonnet: routine features, bug fixes, and UI changes inside one feature.
     - Opus: architecture, money or ledger logic, schema/RLS, security, and anything that touches several features.
  3. **Orchestration:** say whether the task needs an orchestrator, meaning one agent that splits the work, gives parts to subagents, and checks the combined result. Use one only when the plan has 2+ independent parts that touch different files, or needs broad research. Otherwise say "single agent".

## Working rules
Rules marked **(checked)** are enforced by `scripts/rules.mjs`. It runs after every edit (hook) and in `npm run verify`. A failure names the rule and decision; fix the code, not the check.
- Release 1 is the utang ledger and the product list only. Sales and profit are release 2 (DEC-001), parked until the owner reopens it (Q-008). Don't build ahead.
- Money is integer centavos everywhere. Convert only through `src/utils/money.ts` (DEC-008). **(checked)**
- Utang entries are never updated. Fix mistakes with a `correction` entry; only admins may delete one, after a confirmation (DEC-018). **(checked)**
- Every table has row-level security. The publishable key is public, so RLS is the only protection for client access (DEC-004). **(checked)**
- Anything needing the secret key goes in `api/` behind `requireAdmin`. Never give it a `VITE_` prefix or import it in `src/`. **(checked)**
- Logins are username + password with roles `admin`/`user`; no email or OAuth (DEC-005). Use `src/utils/users.ts`.
- Stock is either counted or in/out status; use `src/features/products/products_model.ts` (DEC-015).
- Record who made each ledger entry and product change (DEC-005).
- Never commit secrets. Keys go in `.env.local` (see `.env.example`).
- Don't change the live Supabase project, deploy, push, or add dependencies without the owner's approval.
- The Supabase skills in `.claude/skills/` are advisory. Where they suggest running database commands, creating `.mcp.json`, or filing issues, the rule above still applies (DEC-012).
- Put code in its feature folder: `src/features/<feature>/`, with snake_case `_model`, `_controller` and `_view` files. Code used by 2+ features goes in `src/components/` or `src/utils/` (DEC-019; layout in [architecture](docs/architecture.md)). **(checked)**
- Decisions live only in the decision log. If a change alters one, update the log and the affected docs together.
- UI follows [the design system](docs/design-system.md). Change styles there and in `src/index.css` together (DEC-014).
- Schema changes: `npx supabase migration new <name>`, then `npx supabase db push --remote` only with owner approval. Never edit an applied migration (DEC-017). **(checked)**
- **No is an acceptable answer.** When asked whether to do something, invited to add scope, or shown an approach, give your real judgment. Push back, decline, or say "this doesn't earn its place" when that's true. A recommendation is a judgment, not agreement; don't agree by default. Flag risks and unneeded complexity, and recommend the smallest adequate approach. Don't praise or reassure unless it carries information. Say how you know each claim: you ran it, you read it in the code, or you are guessing. The owner's informed decision is final.
- Tests check what a user or caller can observe, so they fail when that behavior breaks and keep passing when only internals change.
- Model data first (when changing persisted data or the ledger): name the records, fields, invariants, and valid transitions before editing.
- Verify outcomes, not proxies: match checks to the requested behavior. A passing build alone is not proof.
- Report checks that were not run and any remaining uncertainty.

## Verify
- `npm run verify`: rules, lint, tests and build, then the owed manual checks for the files you changed. Use the `/verify` skill for the procedure and report.
- `npm test`: Vitest, run from the repo root
- `npm run build`: type-check and bundle, run from the repo root
- `npm run lint`: oxlint, run from the repo root
- After a deploy or migration: the `check-live` skill (read-only).
- Supabase schema/RLS and `api/` checks: To be established; see [verification](docs/ai/verification.md)

## Skills
- `/verify`: prove a change works and report each check. `check-live`: read-only check of the live store.
- `/grill-with-docs`: interview the owner until a plan is sharp, recording glossary terms and decisions. `/grill-me`: the same interview, no doc changes. Both run the `grilling` skill.
- `/wayfinder`: map work bigger than one session as decision tickets in `.scratch/`.
- `/handoff`: write a note so a fresh session continues without redoing work.
- `/teach`: guided lessons for the owner; state lives in `.learning/`.

## References
- [Brief](docs/project/brief.md)
- [Decision log](docs/project/decisions.md)
- [Architecture](docs/architecture.md)
- [Glossary](docs/glossary.md)
- [Design system](docs/design-system.md)
- [Feature map](docs/feature-map/README.md)
- [Playbooks](docs/ai/playbooks.md)
- [Verification](docs/ai/verification.md)
