---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also records glossary terms and decisions in this repo's docs as they settle.
disable-model-invocation: true
argument-hint: What plan or idea should I grill you on?
---

Call the Skill tool with "grilling" and run the interview it describes. Add these rules for this repo (adapted from mattpocock/skills domain-modeling):

- Before asking a fact, read the code and docs that answer it. When code and a doc disagree, the code wins; say so.
- Push back at once when an answer conflicts with the code, `docs/glossary.md` or `docs/project/decisions.md`. Test answers with a made-up edge case: a suki overpays, two phones save at once, the network drops mid-save.
- When a term gets sharpened, update `docs/glossary.md` right away: one canonical word, a one- or two-sentence definition, `_Avoid_:` synonyms, and no implementation details.
- Offer a decision entry only when all three hold: hard to reverse, surprising without context, the result of a real trade-off. It becomes a new `DEC-` row in `docs/project/decisions.md` once the owner agrees. This repo has no ADR folder.

When the owner confirms you share one understanding, name the route in `docs/ai/playbooks.md` that applies, or suggest `/wayfinder` if the work needs more than one session. Don't start building.
