# Playbooks

Pick the route that matches the task. Plan still unclear: `/grill-with-docs` first. Too big for one session: `/wayfinder`. Checks are listed in [verification](verification.md).
Every plan also lists acceptance criteria, a suggested model, and whether it needs an orchestrator (see "Task workflow" in [AGENTS.md](../../AGENTS.md)). Each route's **Done** line gives the minimum checks; the task's own acceptance criteria add to them.

## Money or utang ledger logic
**Trigger:** any change to how amounts, balances, or ledger entries are calculated or stored.
1. Name the affected records, fields and invariants (entries are never updated, and only admins delete them; amounts are whole centavos).
2. Change the logic in `src/features/utang/utang_model.ts` (ledger) or `src/utils/money.ts`, and reuse them. Don't compute money anywhere else.
3. Add Vitest cases, including edge cases (zero, overpayment, invalid input).

**Approval:** owner approval for any change to DEC-007, DEC-008 or DEC-018.
**Done:** `npm run verify` passes, with new test cases covering the change.

## Database schema or access rules
**Trigger:** new or changed tables, columns, or RLS policies.
1. Model the data first: tables, relationships, who can read and write, and which rows are insert-only.
2. Create the file with `npx supabase migration new <name>`. Never edit one that has already been applied. Show the SQL to the owner. Run `migration new` with `</dev/null` in non-interactive shells, or it waits for input.
3. Confirm RLS is enabled on every table. `utang_entries` allows no update; delete is admin-only (DEC-018).

**Approval:** the owner approves every `npx supabase db push --remote`; it changes the live project.
A new table needs explicit grants for `authenticated` and, if `api/` reads it, `service_role`.

**Done:** after the push, the `check-live` skill passes; the SQL has been reviewed, and the [architecture](../architecture.md) data model has been updated.

## Server function (`api/`)
**Trigger:** anything that needs the Supabase secret key, such as user management or backups.
1. First check whether RLS from the browser can do it instead. Prefer that.
2. Start with `requireAdmin`, validate every input, and return clear errors.

**Approval:** owner approval for any new endpoint.
**Done:** `npm run verify` passes. Report that it was not run on Vercel unless it was deployed.

## UI screen
**Trigger:** a new or changed screen or form.
1. Follow [the design system](../design-system.md): phone-first, reuse its components, 44px tap targets, money through `parsePesos`/`formatPesos`.
2. Show a clear message when offline or when a save fails (DEC-006). Never drop user input silently.

**Done:** checked at 360px wide in light and dark mode with `npm run dev`; design doc updated if a style changed. Report what was exercised.
