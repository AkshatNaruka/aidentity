# Positioning

This file is the single source of truth for what Aidentity says it is. Every
public surface uses the line below. Copy it verbatim; do not paraphrase it.
`tests/positioning.test.js` fails if a live surface drifts.

## The line

> **Check any AI skill before you install it.**

An action, not a claim. We never promise a skill is "safe" — a static scan is
evidence, not a guarantee. The line describes exactly what the product does and
maps to the first command a visitor runs.

## The subline

> A-F grade · 7-gate security scan · exact token cost. 572 skills, one command.
> Free and open.

Shorten only by dropping whole clauses from the end. Never rewrite the first
clause. Counts are generated from the registry; if a number appears here, it
must match `registry/skills.json`.

## Three proof points

1. **Grade** — 12 structural signals, A-F, computed from the file bytes.
2. **Scan** — 7 gates, SHA-256 digest, 0 critical findings across 531 skills.
3. **Cost** — always-loaded vs on-activation tokens; median 2,173.

## No catch

MIT code · CC0 data · no tracking · no analytics · no account · no runtime
network · 37 attributed upstream sources · maintained by Akshat Naruka.

## What we don't claim

These caveats are part of the product, not fine print. Keep all of them.

- A passing static scan is not a runtime safety guarantee, model-compliance
  guarantee, or task-quality guarantee.
- A quality grade is structural. It is not a benchmark of whether a skill
  produces a correct result.
- Index-only entries were never scanned. They carry no grade, no context cost,
  and no install command.
- Generic resource discovery does not install files or execute scripts.
- Rules, subagents, commands, hooks, and MCP configuration have different
  support across clients; do not assume feature parity.
- Guided task workflows do not launch agents or guarantee an outcome.
- Saved web selections are public resource lists, not installed project state.

## Where it must appear

`package.json`, `CITATION.cff`, `README.md`, the GitHub repository description,
`site/build.js` (default title, default meta description, `llms.txt`,
`.well-known/ai-catalog.json`, `.well-known/aidentity.json`),
`site/lib/discovery.js`, `site/lib/product.js`, `site/lib/schema.js`, and both
launch kits. Historical design docs and dated audit reports are excluded.

Site code reads the constants from `site/lib/positioning.js`. Non-JS files copy
the text and are checked by the test.
