# Architecture

**Status:** The R1 screens, helpers, schema and admin functions are all written. All migrations are applied to the live project, and the owner has checked the screens by hand. Decisions live
in the [decision log](project/decisions.md).

## Shape
- Single-page React + TypeScript app built with Vite, mobile-first (DEC-002, DEC-004).
- The browser talks directly to Supabase (Postgres + Auth) through `@supabase/supabase-js`, using the publishable key.
- Admin-only operations run as Vercel functions in `api/`, which use the Supabase secret key (DEC-004).
- Deployed to Vercel: static app plus functions (DEC-010).

## Code layout (DEC-019)
Code is grouped by feature. Each feature folder holds a model, a controller and a view, with snake_case file names.

```
src/
  main.tsx, App.tsx, index.css   app shell: session, profile list, offline banner, tabs (no router)
  features/
    <feature>/                   utang, products, users, login, settings
      <feature>_model.ts         types, rules, Supabase or api/ reads and writes
      <feature>_model.test.ts    Vitest for the rules
      <feature>_controller.ts    React hooks: state, loading, actions
      <feature>_view.tsx         the page; uses the controller, renders components
      <feature>_components/      pieces of this page only (only when there are any)
  components/                    UI used by 2+ features (none yet)
  utils/                         functions used by 2+ features, tested in utils.test.ts
```

Rules:
- Views and components get data and actions only from their feature's controller. Only models and `utils/` talk to Supabase or `api/`.
- Controllers hold data, loading and save state. State that only changes what's on screen (search text, which form is open) stays in the view.
- A feature doesn't import another feature. Anything they both need goes in `components/` or `utils/`. The app shell (`App.tsx`) may import from any feature.
- Model tests mock `utils/supabase`, so `npm test` needs no `.env.local`.

What is where:
- `src/utils/money.ts`: converts between peso input/display and integer centavos (DEC-008).
- `src/utils/users.ts`: username rules, roles and the placeholder login email (DEC-005). The app and `api/` share it.
- `src/utils/supabase.ts`: the one browser Supabase client.
- `src/utils/api.ts`: calls `api/` with the user's Bearer token.
- `src/utils/preferences.ts`: this phone's settings in `localStorage`, and putting the theme and text size on the page (DEC-023).
- `src/utils/use_load.ts`: loads a screen's data, and reloads it when the app comes back on screen.
- `src/features/utang/`: customers and the ledger. `utang_model.ts` holds the entry rules and balance (DEC-007); the `customer_balances` view mirrors it. `utang_components/customer_ledger.tsx` is one customer's page.
- `src/features/products/`: the product list. `products_model.ts` holds counted vs status-only stock and the low-stock threshold (DEC-015). It also shrinks, uploads and removes photos (DEC-022). Components: `product_form.tsx`, `photo_viewer.tsx`, `stock_badge.tsx`.
- `src/features/products/products_barcode_model.ts` and `products_barcode_controller.ts`: checking barcodes, the camera, finding a product and adding stock, and the Open Food Facts name lookup (DEC-024). Components: `scan_page.tsx`, `barcode_camera.tsx`.
- `src/features/settings/`: the Settings tab. `App.tsx` passes it the admin part (`UsersView`), because features don't import each other.
- `src/features/users/`: admin-only account management and the backup download (through `api/`). `users_model.ts` also loads the profile list the app shell uses.
- `src/features/login/`: sign-in, sign-out, and the session hook the app shell uses.
- `api/_admin.ts`: server helpers: the secret-key client and `requireAdmin` (checks the caller's Bearer token, then their role).
- `api/users.ts`: `POST` creates a user `{username, password, role?}`; `PATCH` sets the password and/or role `{userId, password?, role?}`.
- `api/backup.ts`: `GET` downloads all tables as JSON.
- `supabase/migrations/`: SQL schema, grants and RLS.
- `src/index.css`: styles and tokens described in [design-system.md](design-system.md) (DEC-014).
- `supabase/config.jsonc`: Supabase CLI config (DEC-017).

## Data model (R1)
Defined in [the init migration](../supabase/migrations/20261203000000_init.sql).
- **profiles**: one per auth user, holding the username and role (`admin` | `user`). Rows are created by a trigger when an auth user is created. Only the server changes them.
- **customers**: name and note, plus who created it and when.
- **products**: name, selling price and optional cost in centavos (null = not known), either `stock_count` (when `tracks_count`) or `in_stock`, and an optional `photo_path`: a file in the public `product-photos` Storage bucket (DEC-022). `barcode` is optional and unique, stored as 8 or 13 digits only (DEC-024). A trigger stamps `updated_by` and `updated_at`.
- **utang_entries**: customer, kind (`charge` | `payment` | `correction`), amount in centavos, note, and who created it and when. Never updated; admins may delete.
- **customer_balances** (view, `security_invoker`): the computed balance per customer.

## Auth and security boundaries
- Login is a username plus password. The app signs in with `usernameToEmail(username)`. No real email is ever sent (DEC-005).
- Public sign-up must be **off** in Supabase Auth settings. Otherwise anyone holding the publishable key could become a member.
- The publishable key is public. RLS on every table allows only members (users with a profile). Deleting customers, products and utang entries is admin-only.
- Clients can't set the `created_by`/`updated_by`/`created_at` columns. Column grants and triggers fill them.
- `product-photos` files: anyone with the full URL can open one; only members can add, list or remove them. Files are never overwritten: a new photo gets a new name, and the old file is removed after the product saves.
- `utang_entries`: no update or truncate grants; delete is admin-only through RLS (DEC-018).
- `SUPABASE_SECRET_KEY` exists only in the Vercel env and `.env.local`. It must never get a `VITE_` prefix.
- The first admin is bootstrapped by hand. The steps are at the end of the migration file.

## Operations
- Internet is required; the app shows an offline message (DEC-006).
- Backup: an admin calls `GET /api/backup` with their session token (DEC-010). Product photos aren't in it. An admin does it weekly (Q-003).
- Logging, monitoring and error reporting are To be established.
