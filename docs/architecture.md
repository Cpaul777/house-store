# Architecture

**Status:** The R1 screens, helpers, schema and admin functions are all written. All migrations are applied to the live project, and the owner has checked the screens by hand. Decisions live
in the [decision log](project/decisions.md).

## Shape
- Single-page React + TypeScript app built with Vite, mobile-first (DEC-002, DEC-004).
- The browser talks directly to Supabase (Postgres + Auth) through `@supabase/supabase-js`, using the publishable key.
- Admin-only operations run as Vercel functions in `api/`, which use the Supabase secret key (DEC-004).
- Deployed to Vercel: static app plus functions (DEC-010).

## Code layout
- `src/lib/money.ts`: converts between peso input/display and integer centavos (DEC-008).
- `src/lib/ledger.ts`: utang entry rules and balance (DEC-007). The `customer_balances` view mirrors it.
- `src/lib/stock.ts`: counted vs status-only stock, and the low-stock threshold (DEC-015).
- `src/lib/users.ts`: username rules and the placeholder login email (DEC-005). The app and `api/` share it.
- `src/lib/supabase.ts`: the one browser Supabase client.
- `api/_admin.ts`: server helpers: the secret-key client and `requireAdmin` (checks the caller's Bearer token, then their role).
- `api/users.ts`: `POST` creates a user `{username, password, role?}`; `PATCH` sets the password and/or role `{userId, password?, role?}`.
- `api/backup.ts`: `GET` downloads all tables as JSON.
- `supabase/migrations/`: SQL schema, grants and RLS.
- `src/App.tsx`: session, profile lookup, offline banner, and tabs (no router).
- `src/Login.tsx`, `src/Utang.tsx`, `src/Products.tsx`, `src/Users.tsx` (admin only, includes the backup download).
- `src/lib/api.ts`: calls `api/` with the user's Bearer token.
- `src/lib/useLoad.ts`: loads a screen's data, and reloads it when the app comes back on screen.
- `src/index.css`: styles and tokens described in [design-system.md](design-system.md) (DEC-014).
- `supabase/config.jsonc`: Supabase CLI config (DEC-017).

## Data model (R1)
Defined in [the init migration](../supabase/migrations/20261203000000_init.sql).
- **profiles**: one per auth user, holding the username and role (`admin` | `user`). Rows are created by a trigger when an auth user is created. Only the server changes them.
- **customers**: name and note, plus who created it and when.
- **products**: name, cost and selling price in centavos, and either `stock_count` (when `tracks_count`) or `in_stock`. A trigger stamps `updated_by` and `updated_at`.
- **utang_entries**: customer, kind (`charge` | `payment` | `correction`), amount in centavos, note, and who created it and when. Never updated; admins may delete.
- **customer_balances** (view, `security_invoker`): the computed balance per customer.

## Auth and security boundaries
- Login is a username plus password. The app signs in with `usernameToEmail(username)`. No real email is ever sent (DEC-005).
- Public sign-up must be **off** in Supabase Auth settings. Otherwise anyone holding the publishable key could become a member.
- The publishable key is public. RLS on every table allows only members (users with a profile). Deleting customers, products and utang entries is admin-only.
- Clients can't set the `created_by`/`updated_by`/`created_at` columns. Column grants and triggers fill them.
- `utang_entries`: no update or truncate grants; delete is admin-only through RLS (DEC-018).
- `SUPABASE_SECRET_KEY` exists only in the Vercel env and `.env.local`. It must never get a `VITE_` prefix.
- The first admin is bootstrapped by hand. The steps are at the end of the migration file.

## Operations
- Internet is required; the app shows an offline message (DEC-006).
- Backup: an admin calls `GET /api/backup` with their session token (DEC-010). An admin does it weekly (Q-003).
- Logging, monitoring and error reporting are To be established.
