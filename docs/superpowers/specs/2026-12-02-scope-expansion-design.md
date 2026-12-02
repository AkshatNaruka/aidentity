# Aidentity scope expansion — design

Date: 2026-12-02
Status: approved
Owner: Akshat Naruka

## Problem

The agent-skills market solved distribution and created a trust deficit.

| Signal | Value | Source |
| --- | --- | --- |
| Public skills | 1.45M–4M | skills.sh / SkillsMP, Nov 2026 |
| Weekly installs, top 600 | 9.5M | Linkly, week to 2026-11-25 |
| Mean skill quality | 6.2 / 12 | SkillsBench, 47,150 skills |
| Skills with ≥1 security flaw | 36.8% | Snyk ToxicSkills, 3,984 skills |
| Pass-rate lift, curated skills | +16.2 pp | SkillsBench, 7,308 trajectories |

Aidentity has 534 skills against a 1.45M-skill market. It cannot win on catalog
size. It can win on the two things the market lacks: **verification** and
**context economics**.

A second problem is internal: the catalog does not match demand. 32% of entries
are cloud/Azure (`cloud: 110`, `azure: 61`) while the most-installed skills are
design, frontend, video, browser automation and discovery. `find-skills` is the
second most-installed skill in the ecosystem at 4.59M installs — the job
Aidentity does is the most demanded job in the market.

## Position

> Aidentity is the verification and context-economics layer for agent skills.
> It tells you which skill is safe, canonical, and worth its tokens — and proves it.

Four pillars, in order of defensibility:

1. **Trust** — quality grades, lockfile, CI gate, attestation.
2. **Context economics** — per-skill token cost and a budget planner.
3. **Agent-native distribution** — MCP tools agents call before installing.
4. **Catalog alignment** — top-100 demand-first import, then a pointer tier.

## Constraints

- No accounts, no hosted sync, no network dependency at runtime.
- Never redistribute content without a redistributable license (AGENTS.md rule 1).
- Generated files stay generated (`registry/skills.json`, `registry/security.json`,
  `registry/verified.json`, `THIRD_PARTY_NOTICES.md`).
- Zero runtime dependencies. Node >= 18.
- Every change must pass `scripts/check-all.sh`.

## Phase 0 — Catalog alignment and trust surface

### 0.1 Quality grade

New module `scripts/lib/quality.js`, consumed by `scripts/build-registry.js`.

Twelve deterministic signals, one point each, mirroring the SkillsBench scale so
the number is comparable to published research:

| # | Signal | Test |
| --- | --- | --- |
| 1 | name field | frontmatter `name` present |
| 2 | name valid | 1–64 chars, `[a-z0-9-]`, no leading/trailing/consecutive hyphen, matches directory |
| 3 | description present | non-empty |
| 4 | description specific | ≥ 120 characters |
| 5 | trigger language | matches `use when`, `use it when`, `use for`, `trigger`, `when the user`, `when you` |
| 6 | steps | ordered list, `Step N`, or `^## .*(steps\|process\|workflow\|procedure)` |
| 7 | examples | fenced code block or `Example` heading |
| 8 | verification | `verif`, `expected output`, `validate`, `check that`, `test` |
| 9 | edge cases | `edge case`, `error`, `troubleshoot`, `common mistake`, `if .* fails` |
| 10 | context budget | body ≤ 6,000 tokens, or detail pushed to `references/` |
| 11 | progressive disclosure | has `references/`, `scripts/` or `assets/`, or body < 800 tokens |
| 12 | license declared | frontmatter `license` present |

Grade mapping (calibrated against the live 515-skill distribution, which yields
A 15%, B 30%, C 33%, D 13%, F 9%): 11–12 `A`, 10 `B`, 8–9 `C`, 6–7 `D`, 0–5 `F`.
A must stay scarce or the grade stops carrying information.

Registry gains per skill:

```json
"quality": { "score": 9, "grade": "B", "signals": ["name", "name_valid", "..."] },
"context": { "always_tokens": 62, "body_tokens": 2140 }
```

`tokens` stays for backwards compatibility.

### 0.2 Badge

Static SVG per skill at `site/dist/badge/<id>.svg` (id path segments preserved),
rendered by `site/build.js` from the registry. CLI command:

```
aidentity badge <id>              # SVG to stdout
aidentity badge <id> --markdown   # ready-to-paste img tag
```

Badge text: `aidentity | A · 2.1k tok`. Fill colour by grade.
A badge is a backlink that publishers add to their own READMEs — the cheapest
distribution loop available.

### 0.3 Top-100 import

New `scripts/import-skills.js` driven by `registry/imports.json`.

Each manifest entry: `{ id, name, description, category, repo, upstreamPath,
license, source }`. The importer applies the license gate:

- license in the permissive allowlist **and** content fetch succeeds → vendor to
  `skills/<source-key>/<name>/` with upstream `LICENSE`.
- otherwise → append a pointer entry to `registry/pointers/<source-key>.json`
  with `distributable: false`, `path: null`, `upstream.url` set.

The allowlist is `MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0,
CC0-1.0, CC-BY-4.0, Unlicense`. Anything else, including unknown, is a pointer.
This makes the safe outcome the default and satisfies the legal gate by
construction.

Target: top 100 by installs, then additional pointer entries toward 2,000.

### 0.4 Leaderboard

New site page `site/dist/leaderboard/index.html`: verified skills ranked by
quality grade and token cost, not install count. Explicit copy explaining why
install counts are not used, citing the seven `superpowers` repos and the
`8 of 15 fastest-growing repos have <50 stars` finding.

## Phase 1 — Lockfile and CI

### 1.1 `skills.lock`

Written next to the install manifest at the project root. Shape:

```json
{
  "version": 1,
  "generated_at": "2026-12-02",
  "skills": {
    "supabase/supabase-postgres-best-practices": {
      "version": "1.0.0",
      "sha256": "…",
      "source": "supabase",
      "license": "MIT",
      "tokens": 2140,
      "grade": "A",
      "installed_at": "2026-12-02T10:00:00.000Z"
    }
  }
}
```

`aidentity add` writes it. `aidentity ci` verifies that every entry in the
lockfile is installed, unmodified, and still verified. Exit 1 on drift.

### 1.2 GitHub Action

`.github/actions/aidentity-ci/action.yml` (composite, no marketplace publish
required) plus a documented workflow snippet. Runs `npx aidentity ci --budget`.

### 1.3 PR comment

Out of scope for v1 — requires a GitHub token and a bot identity. The CI action
prints the same summary to the job log; a workflow can post it with
`gh pr comment` if the repo opts in.

## Phase 2 — Agent-native distribution

### 2.1 MCP tools

Add to `cli/mcp.js`:

- `requires_skill({ task, budget?, agent? })` → minimal verified skill set under
  a token budget, with reasons. This is the tool an agent calls before working.
- `attest({ skill_id?, sha256? })` → proves what was loaded: grade, hash,
  verification status, drift check against the local install.

### 2.2 One-command MCP install

`aidentity mcp --install` writes the server entry into the detected agent config
(`~/.claude.json`, `~/.codex/config.toml`, `~/.cursor/mcp.json`, or
`.opencode/opencode.json`), idempotently.

### 2.3 Discovery

- `site/dist/.well-known/aidentity.json` — registry descriptor.
- `llms.txt` links the MCP install command.
- `agent.json` already exists; extend with the new tools.

## Phase 3 — Benchmark harness

`scripts/bench/` + `aidentity bench <id>`.

- Task suites live in `bench/<category>/<suite>.json`: an array of
  `{ prompt, expect: { contains?: string[], not_contains?: string[], files?: string[] } }`.
- The runner shells out to a configured agent command (default: none — the user
  supplies `--agent-cmd`), feeds each prompt, and asserts on the output.
- Score: `pass_rate`, `delta_vs_baseline`, `tokens`.
- 12 tasks per category is the target; that matches the SkillsBench design and is
  enough to be directionally correct.
- Results are local JSON. A published leaderboard only includes suites that ship
  in-repo and are reproducible.

This is the only pillar that converts the grade from heuristic to evidence, so it
ships after the cheaper trust surface is in place.

## Phase 4 — Scale and report

- Grow the pointer tier toward 10k entries.
- Cluster near-duplicates: description token overlap + name similarity, mark the
  canonical entry, annotate `duplicate_of`.
- Publish a generated *State of Agent Skills* report from our own scan.

## Non-goals

- Accounts, cloud sync, team dashboard.
- Embedding infrastructure for dedupe (token overlap gets most of the value).
- New app screens until Phase 1 ships.
- Paid tiers.

## Testing

- `scripts/test.js` gains: quality signal unit cases, badge SVG validity, importer
  license gate (permissive vendors, unknown becomes pointer), lockfile round-trip,
  `ci` drift detection, `requires_skill` budget invariant.
- `scripts/check-all.sh` gains the quality and badge checks.
- Manual: build the site, open the leaderboard, verify a badge renders.

## Risks

| Risk | Mitigation |
| --- | --- |
| Grade is gamed (publishers stuff trigger words) | Signals are structural, not keyword-only; dedupe and benchmark catch stuffing |
| Grading a pointer we cannot read | Pointers are explicitly `verified: false`, grade null |
| Vendor import breaks the license gate | Unknown license defaults to pointer; gate runs in CI |
| Benchmark suites are unrepresentative | Ship suites in-repo, publish methodology, label results as directional |
| Scope creep | Phases are sequential; each ends in a commit and a green `check-all.sh` |
