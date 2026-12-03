# Agent Instructions

## Project
- A shop manager for a family sari-sari store: an utang ledger plus a product list with prices and stock. See [brief](docs/project/brief.md).
- Mobile-first React + TypeScript (Vite) app in `src/`, backed by Supabase, plus admin-only Vercel functions in `api/`. Schema is in `supabase/migrations/`. R1 is deployed (https://sabanal-store.vercel.app/) and the owner has checked it by hand.

## Read before editing
- [docs/project/decisions.md](docs/project/decisions.md): before any change touching scope, stack, data, auth, or hosting.
- [docs/architecture.md](docs/architecture.md): before touching data, Supabase, or `src/lib/`.
- [docs/glossary.md](docs/glossary.md): when naming domain things (utang, suki, entry kinds).
- [docs/design-system.md](docs/design-system.md): before any UI change. Phone-first; check at 360px wide.

## Task workflow
- Simple questions and small, clear edits proceed directly.
- For substantial, unfamiliar, risky, or cross-cutting work, pick the matching
  route in [playbooks](docs/ai/playbooks.md), read only that guidance, and make a brief plan.

## Working rules
- Release 1 is the utang ledger and the product list only. Sales and profit are release 2 (DEC-001), parked until the owner reopens it (Q-008). Don't build ahead.
- Money is integer centavos everywhere. Convert only through `src/lib/money.ts` (DEC-008).
- Utang entries are never updated. Fix mistakes with a `correction` entry; only admins may delete one, after a confirmation (DEC-018).
- Every table has row-level security. The publishable key is public, so RLS is the only protection for client access (DEC-004).
- Anything needing the secret key goes in `api/` behind `requireAdmin`. Never give it a `VITE_` prefix or import it in `src/`.
- Logins are username + password with roles `admin`/`user`; no email or OAuth (DEC-005). Use `src/lib/users.ts`.
- Stock is either counted or in/out status; use `src/lib/stock.ts` (DEC-015).
- Record who made each ledger entry and product change (DEC-005).
- Never commit secrets. Keys go in `.env.local` (see `.env.example`).
- Don't change the live Supabase project, deploy, push, or add dependencies without the owner's approval.
- The Supabase skills in `.claude/skills/` are advisory. Where they suggest running database commands, creating `.mcp.json`, or filing issues, the rule above still applies (DEC-012).
- Decisions live only in the decision log. If a change alters one, update the log and the affected docs together.
- UI follows [the design system](docs/design-system.md). Change styles there and in `src/index.css` together (DEC-014).
- Schema changes: `npx supabase migration new <name>`, then `npx supabase db push --remote` only with owner approval. Never edit an applied migration (DEC-017).
- Candor and simplicity: flag risks and unneeded complexity, and recommend the smallest adequate approach. The owner's informed decision is final.
- Model data first (when changing persisted data or the ledger): name the records, fields, invariants, and valid transitions before editing.
- Verify outcomes, not proxies: match checks to the requested behavior. A passing build alone is not proof.
- Report checks that were not run and any remaining uncertainty.

## Verify
- `npm test`: Vitest, run from the repo root
- `npm run build`: type-check and bundle, run from the repo root
- `npm run lint`: oxlint, run from the repo root
- After a deploy or migration: the `check-live` skill (read-only).
- Supabase schema/RLS and `api/` checks: To be established; see [verification](docs/ai/verification.md)

## References
- [Brief](docs/project/brief.md)
- [Decision log](docs/project/decisions.md)
- [Architecture](docs/architecture.md)
- [Glossary](docs/glossary.md)
- [Design system](docs/design-system.md)
- [Playbooks](docs/ai/playbooks.md)
- [Verification](docs/ai/verification.md)
