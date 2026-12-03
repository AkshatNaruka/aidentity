# Positioning

This file is the single source of truth for what Aidentity says it is. Every
public surface uses the line below. Copy it verbatim; do not paraphrase it.
`tests/positioning.test.js` fails if a live surface drifts.

## The line

> **Find the right AI skill for your task.**

Aidentity is an **online directory for AI agent skills**. A visitor arrives
with a job ("I need research skills", "I need to review a diff", "I need to
make a video") and leaves with a short, comparable list of skills plus a
one-command install. Discovery comes first. Verification is a property of each
listing, not the headline.

## The subline

> Curated by task, graded A-F, one-command install. Free and open.

Shorten only by dropping whole clauses from the end. Never rewrite the first
clause. Counts are generated from `registry/skills.json`; do not hard-code them
in copy.

## Three things we are not

- A verification tool whose main job is grading one file. `aidentity check`
  exists, but it is a feature, not the product.
- A catalog competing on size. Big directories index 1.5M–4M skills; we index
  580 with provenance, licences, hashes and grades.
- A popularity ranking. Install counts are gameable. We rank by grade and
  context cost.

## Why this wins

Market research (Dec 2026, see
[docs/research/2026-12-03-skills-directory-market.md](../research/2026-12-03-skills-directory-market.md)):
~47% of public `SKILL.md` files are byte-identical duplicates; 13.7% of the
top-600 skills.sh listings no longer install; most directories publish no
licence or provenance; and users ask for "picks by task", not a 1.5M-row
search box. A smaller directory can win on canonical identity, curated task
paths, published methodology and honest "what we don't claim" text.

## Proof points

1. **Find** — search by task, role, agent or format. 686 resources.
2. **Grade** — 12 structural signals, A-F, computed from the bytes.
3. **Scan** — static scan, SHA-256 digest, 0 critical findings across 531 skills.
4. **Install** — one command into six coding agents.

## No catch

MIT code · CC0 data · no tracking · no analytics · no account · no runtime
network · 39 attributed upstream sources · maintained by Akshat Naruka.

## Where it must appear

`package.json`, `CITATION.cff`, `README.md`, the GitHub repository description,
`site/build.js` (default title, default meta description, `llms.txt`,
`.well-known/ai-catalog.json`, `.well-known/aidentity.json`),
`site/lib/discovery.js`, `site/lib/product.js`, `site/lib/schema.js`, and both
launch kits. Historical design docs and dated audit reports are excluded.

Site code reads the constants from `site/lib/positioning.js`. Non-JS files copy
the text and are checked by the test.
