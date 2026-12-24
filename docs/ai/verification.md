# Verification

Run `npm run verify` from the repo root. From the Windows app, run it inside WSL, where `node_modules` was installed. It runs `check:rules` (`scripts/rules.mjs`), `lint`, `test` and `build`. Then `scripts/owed_checks.mjs` prints the manual checks the changed files still need. The `/verify` skill gives the procedure and the report format.

A passing build alone is not proof. Report what you ran and what you could not run.

For anything that needs a login or data, use `npm run dev:local` (see the [README](../../README.md#test-locally)), not the live store.

Not automated yet:
- **UI:** no UI tests (DEC-011). Check at 360px wide in light and dark, and walk the feature-map journeys.
- **Schema / RLS:** `npx supabase db push --remote --dry-run` (after linking) shows the pending migrations. Applying needs the owner. After it is applied, run `check-live`. Signed-in checks are still done by hand: nobody can update an `utang_entries` row, and a non-admin can't delete one.
- **`api/`:** no local runner. After a deploy, a non-admin gets 403 and an admin succeeds.
- **Live site:** the `check-live` skill (read-only). Also confirm sign-up is still off.

If a check needs Supabase credentials that aren't available, say so. Don't fake data or skip the check silently.
