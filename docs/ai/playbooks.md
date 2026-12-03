# Playbooks

Pick the route that matches the task. Checks are listed in [verification](verification.md).

## Money or utang ledger logic
**Trigger:** any change to how amounts, balances, or ledger entries are calculated or stored.
1. Name the affected records, fields and invariants (entries are append-only; amounts are whole centavos).
2. Change the logic in `src/lib/` and reuse `money.ts` and `ledger.ts`. Don't compute money anywhere else.
3. Add Vitest cases, including edge cases (zero, overpayment, invalid input).

**Approval:** owner approval for any change to DEC-007 or DEC-008.
**Done:** `npm test` and `npm run build` pass, with new test cases covering the change.

## Database schema or access rules
**Trigger:** new or changed tables, columns, or RLS policies.
1. Model the data first: tables, relationships, who can read and write, and which rows are insert-only.
2. Add a new timestamped file in `supabase/migrations/`. Never edit one that has already been applied. Show the SQL to the owner.
3. Confirm RLS is enabled on every table. `utang_entries` allows no update or delete.

**Approval:** the owner applies or approves every change to the live Supabase project.
**Done:** the SQL has been reviewed, and the [architecture](../architecture.md) data model has been updated.

## Server function (`api/`)
**Trigger:** anything that needs the Supabase secret key, such as user management or backups.
1. First check whether RLS from the browser can do it instead. Prefer that.
2. Start with `requireAdmin`, validate every input, and return clear errors.

**Approval:** owner approval for any new endpoint.
**Done:** `npm run build` passes. Report that it was not run on Vercel unless it was deployed.

## UI screen
**Trigger:** a new or changed screen or form.
1. Build mobile-first. Use large tap targets and parse money input with `parsePesos`.
2. Show a clear message when offline or when a save fails (DEC-006). Never drop user input silently.

**Done:** checked in a phone-sized viewport with `npm run dev`. Report what was exercised.
