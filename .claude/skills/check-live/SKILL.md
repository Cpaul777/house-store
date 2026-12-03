---
name: check-live
description: Read-only health and security check of the live store (Supabase and Vercel). Use after a push or deploy, after a database migration is applied, after changing Supabase auth settings, or when something fails only on the live site.
---

Run from the repo root:

```sh
bash .claude/skills/check-live/check.sh
```

It needs `.env.local` and a linked Supabase CLI. It changes nothing.

- Report every `FAIL` line. Don't fix the live project without the owner's approval.
- "no pending migrations" fails while a new migration waits for approval; say which one.
- It does not cover signed-in behaviour: non-admin access, blocked utang updates, or the screens. Report those as unchecked.
