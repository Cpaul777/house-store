---
name: handoff
description: Compact this session into a handoff note that a fresh session picks up without redoing work.
disable-model-invocation: true
argument-hint: What will the next session be used for?
---

Adapted from mattpocock/skills (handoff) and pstack (session-pickup). A fresh session is cheaper than a long one on the Pro plan, and a good note makes it safe.

1. Collect the state: `git status --short`, `git log --oneline -5`, `git diff --stat`. (From Windows Git Bash prefix git with `-c safe.directory=*`.)
2. Write `.scratch/handoffs/<YYYY-MM-DD-HHMM>-<slug>.md` (gitignored) with exactly these sections:
   - `# Handoff: <goal in one line>` then `Written <date time>. Everything below was true then; check git before acting on it.`
   - `## Goal`: what the owner wants, in their words.
   - `## Done`: each item with how it was verified (command and result), or `unverified`.
   - `## Not done`: the resume point first, then the rest in order.
   - `## Decisions this session`: only those not yet in the decision log or code, with the owner's words.
   - `## Traps`: what wasted time and what not to retry.
   - `## Start with`: the first command to run and the skills to use (`/verify`, a playbook route, `/wayfinder`).
3. Point to plans, commits, decisions and files by path. Don't copy their content.
4. No secrets, keys or customer data.

Reply with the path and one line: "Start the next session with: read <path>".

**Picking up a handoff:** read the note, then check its claims against `git log` and `git diff`, not by redoing the work. Rerun only the checks the note marks `unverified`. Then say where the last session stopped and continue from the resume point.
