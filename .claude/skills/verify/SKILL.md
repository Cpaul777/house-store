---
name: verify
description: Prove a change works before calling it done. Use after any code, schema, UI or harness change, before reporting a task finished, or when asked to check, test or verify work.
---

Prove it on the real thing. Proxies (it compiles, a "Saved" toast, a self-report, a cached run) do not count. When a check fails, suspect how you observed it before you suspect the system.

1. From the repo root run `npm run verify`. It runs the rule checks, lint, tests and build, then prints **Owed checks** for the files you changed. In this Windows app, run npm inside WSL: `wsl -d ubuntu-24.04 -- bash -ic "cd ~/workspace/shop-management-app && npm run verify"`.
2. A rule failure names the decision it enforces. Fix the code, not the rule. Change a rule in `scripts/rules.mjs` only with the owner's agreement, and add a case to `scripts/rules.test.mjs`.
3. Do every owed check you can:
   - UI: `preview_start` with name `dev`, resize to 360px wide, check light and dark, and walk the journeys in `docs/feature-map/<feature>.md`. Proof is the state after the action, seen a second way (reopen the customer, reload the list).
   - Checks that add data never run against the live store. If the only database is live, report the write journeys as not run.
   - Migration, deploy, `api/` on Vercel: owner only. Report them as not run.
4. Check each acceptance criterion from the plan.

Report one line per criterion and per owed check: **pass**, **fail**, **inconclusive** or **not run**, with the command or step and what it showed. Inconclusive is not a pass. Say how you know each thing: you ran it, you read it in code, or you are guessing.
