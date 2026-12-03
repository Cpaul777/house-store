# Sari-sari Store Manager Application

An utang ledger and product list for a family sari-sari store. Start with the [project brief](docs/project/brief.md).
Agents should read [AGENTS.md](AGENTS.md).

## Setup

```sh
npm install
cp .env.example .env.local   # fill in Supabase URL, publishable key, secret key
npm run dev
```

`npm test` runs the Vitest suite. `npm run build` type-checks and bundles the app.
