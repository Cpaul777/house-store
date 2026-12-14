# Feature map

What family members do in the store app, written from their side, not the code's.
Agents use it to know which journeys to check after a change, and what on screen proves each one works.
Format borrowed from pstack's verification feature map (DEC-020).

## How a feature file is written

Each file starts with an H1 title and one paragraph on what the user gets. Then exactly four H2 sections, in this order:

1. `Sub-features`: short IDs, one line each.
2. `How to get to it (user POV)`: every way a user reaches it, as steps from opening the app.
3. `Driving it`: starts with `Preconditions:`, then bullets that pair each user action with the exact screen element and the visible result.
4. `Gotchas`: traps that waste or fake a check.

Rules:
- Name screen elements by what a user (and a screen reader) sees: button text, labels, headings. Not CSS classes or code names.
- Proof is the state after the action, seen a second way. A "Saved" message alone is not proof.
- No code details. If a step needs code knowledge to follow, it belongs in [architecture](../architecture.md), not here.

## Where checks run

Not settled yet. Checks that add data must never run against the live store. The plan is a local copy of the database (`npx supabase start`) with test accounts, used by a future `verify-store` skill.

## Features

- [Utang](./utang.md): look up, charge, and pay down a customer's utang.
- Products: _not written yet_ (`product-lookup`).
