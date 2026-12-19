# Mission

Read by the `/teach` skill. Change it only after the owner agrees.

## Why
Learn agentic coding by building this store app: harnesses, hooks, agent loops, workflows and skills. The owner designs and instructs; Claude explains how and why, and the owner does the hands-on part.

## Constraints
$20 Claude Pro plan: one agent by default, no multi-model panels.

## Lesson order
1. Feature map: finish `docs/feature-map/utang.md`, then write the products one.
2. Hooks: how `.claude/hooks/guard_live.sh` blocks push and deploy; then how `check_edit.mjs` runs `scripts/rules.mjs` after every edit.
3. Guardrails: turn a prose rule into a check in `scripts/rules.mjs`, with a test.
4. Workflow skills: `/grill-me` and `/grill-with-docs` (both built on `grilling`), `/wayfinder`, `/handoff`, `/verify`.
5. In-app assistant: the chatbot lessons, starting with its decision entry.
