---
name: wayfinder
description: Plan work too big for one session as a map of decision tickets in .scratch/, then resolve one ticket per session until the way is clear.
disable-model-invocation: true
argument-hint: "chart <destination>, or work <effort>"
---

Adapted from mattpocock/skills (wayfinder), using local files instead of an issue tracker. **Plan, don't build**: the output is decisions. Building starts once the map is clear, as normal tasks.

## Files
`.scratch/<effort>/map.md`, with these sections:
- `## Destination`: what is true when done, in the owner's words.
- `## Notes`: glossary terms, decisions and playbook routes that apply.
- `## Decisions so far`: one line per resolved ticket, linking it.
- `## Not yet specified`: in-scope questions not yet sharp enough to ticket. A question graduates when you can state it precisely, even if you can't answer it yet.
- `## Out of scope`: never graduates.

`.scratch/<effort>/NN-<slug>.md`, one per ticket. First lines:
```
# NN: <question as a title>
Type: research | prototype | grill | task
Status: open | claimed | resolved
Blocked by: 01, 03        (or: none)
```
Then `## Question`, and once resolved, `## Answer`. A decision lives in exactly one ticket; the map links to it.

`node scripts/wayfinder.mjs <effort>` lists the frontier (open, unblocked tickets) and flags broken links. Use it instead of reading every ticket.

## Chart (`/wayfinder chart <destination>`)
1. Name the destination with the owner: call the Skill tool with "grilling", one round.
2. Map the decisions breadth-first. If nothing is uncertain, say so and stop: it's a normal task.
3. Write `map.md` and the tickets, then fill in `Blocked by`.
4. Run the script. Stop. Charting resolves nothing.

## Work (`/wayfinder work <effort>`)
1. Run the script. Take the first frontier ticket, or the one the owner names. Set `Status: claimed`.
2. Resolve it by type: **research**: read code and primary docs, cite them. **prototype**: a throwaway on a `prototype/<name>` branch, never merged. **grill**: call the Skill tool with "grilling", and record settled terms and decisions as `/grill-with-docs` describes. **task**: manual work that unblocks a decision.
3. Write `## Answer`, set `Status: resolved`, add a line under Decisions so far, graduate or rule on fog.
4. One ticket per session (research tickets may batch). Finish with `/handoff`.

When the frontier is empty and nothing is unspecified, the map is clear: propose the build tasks with acceptance criteria. Record lasting decisions in the decision log; delete `.scratch/<effort>/` once they are built.
