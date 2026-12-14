# Verification

Match each check to the behavior that changed. A passing build alone is not
proof. Report what you ran and what you could not run.

Run all commands from the repo root.

| Change type | Check | Notes |
| --- | --- | --- |
| Money, ledger, pricing logic (feature models, `src/utils/`) | `npm test` | Add or update a Vitest case for the new behavior. |
| TypeScript / any code | `npm run build` | Type-checks (`tsc -b`) and bundles. |
| Lint | `npm run lint` | oxlint. |
| UI screens | `npm run dev`, then check at 360px wide, light and dark | No UI tests yet (DEC-011); report what you checked by hand. |
| Supabase schema / RLS | `npx supabase db push --remote --dry-run` (after linking) | Shows which migrations would run. Applying needs owner approval. After applying, check that nobody can update an `utang_entries` row and a non-admin can't delete one. |
| `api/` functions | `npm run build` type-checks them | No local runner (Vercel CLI not installed). After deploying, check that a non-admin gets 403 and an admin succeeds. |
| Deployment | Check the live site after a push | Vercel deploys from the repo (DEC-010). Also confirm sign-up is still off. |

For the live project, run the `check-live` skill (read-only).

If a check needs Supabase credentials that aren't available, say so. Don't fake data or skip the check silently.
