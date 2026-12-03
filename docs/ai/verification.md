# Verification

Match each check to the behavior that changed. A passing build alone is not
proof. Report what you ran and what you could not run.

Run all commands from the repo root.

| Change type | Check | Notes |
| --- | --- | --- |
| Money, ledger, pricing logic (`src/lib/`) | `npm test` | Add or update a Vitest case for the new behavior. |
| TypeScript / any code | `npm run build` | Type-checks (`tsc -b`) and bundles. |
| Lint | `npm run lint` | oxlint. |
| UI screens | `npm run dev`, then check in a phone-sized viewport | No UI tests yet (DEC-011); report what you checked by hand. |
| Supabase schema / RLS | To be established | No local Supabase or SQL test runner yet. Review the SQL in `supabase/migrations/`. Never apply it to the live project without owner approval. After applying, check that a signed-in user can't update or delete an `utang_entries` row. |
| `api/` functions | `npm run build` type-checks them | No local runner (Vercel CLI not installed). After deploying, check that a non-admin gets 403 and an admin succeeds. |
| Deployment | To be established | Vercel (DEC-010); not deployed yet. |

If a check needs Supabase credentials that aren't available, say so. Don't fake data or skip the check silently.
