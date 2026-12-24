# Sari-sari Store Manager Application

An utang ledger and product list for a family sari-sari store. Start with the [project brief](docs/project/brief.md).
Agents should read [AGENTS.md](AGENTS.md).

## Setup

```sh
npm install
cp .env.example .env.local   # fill in Supabase URL, publishable key, secret key
npm run dev                  # uses the database in .env.local or .env, normally the LIVE store
```

## Test locally

Needs Docker. This runs the app at http://localhost:5174 on a local Supabase with test data, and never touches the live store.

```sh
npm run dev:local            # log in as admin / localtest or member / localtest
npm run dev:local -- reset   # wipe the local data and reapply migrations and supabase/seed.sql
npm run dev:local -- stop    # stop the database, keeping its data
```

Creating accounts and downloading a backup don't work locally: they use `api/`, which runs only on Vercel.

`npm test` runs the Vitest suite. `npm run build` type-checks and bundles the app.
