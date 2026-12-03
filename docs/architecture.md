# Architecture (planned)

**Status: Planned.** What exists so far:
- the Vite/React app shell and the Supabase client
- the money, ledger, stock and user helpers, with tests
- a schema migration that has not been applied yet
- admin server functions that have not been deployed yet

None of it has been checked against the live Supabase project. Decisions live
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
- `src/App.tsx`: placeholder screen. R1 screens are not built yet.

## Data model (R1)
Defined in [the init migration](../supabase/migrations/20261203000000_init.sql).
- **profiles**: one per auth user, holding the username and role (`admin` | `user`). Rows are created by a trigger when an auth user is created. Only the server changes them.
- **customers**: name and note, plus who created it and when.
- **products**: name, cost and selling price in centavos, and either `stock_count` (when `tracks_count`) or `in_stock`. A trigger stamps `updated_by` and `updated_at`.
- **utang_entries**: customer, kind (`charge` | `payment` | `correction`), amount in centavos, note, and who created it and when. Insert-only.
- **customer_balances** (view, `security_invoker`): the computed balance per customer.

## Auth and security boundaries
- Login is a username plus password. The app signs in with `usernameToEmail(username)`. No real email is ever sent (DEC-005).
- Public sign-up must be **off** in Supabase Auth settings. Otherwise anyone holding the publishable key could become a member.
- The publishable key is public. RLS on every table allows only members (users with a profile). Deleting customers and products is admin-only.
- Clients can't set the `created_by`/`updated_by`/`created_at` columns. Column grants and triggers fill them.
- `utang_entries`: no update, delete or truncate grants (DEC-007).
- `SUPABASE_SECRET_KEY` exists only in the Vercel env and `.env.local`. It must never get a `VITE_` prefix.
- The first admin is bootstrapped by hand. The steps are at the end of the migration file.

## Operations
- Internet is required; the app shows an offline message (DEC-006).
- Backup: an admin calls `GET /api/backup` with their session token (DEC-010). Who does it, and how often, is still open (Q-003).
- Logging, monitoring and error reporting are To be established.
