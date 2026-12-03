# Aidentity conversion redesign — design

Date: 2026-12-03
Status: approved (positioning, scope, demo asset)
Owner: Akshat Naruka

## Problem

Aidentity has more verifiable evidence than any other project in the agent-skills
market, and the weakest pitch in it. The repo has 2 stars and 0 forks; npm
`1.0.0` is live. The blocker is not capability, it is that a cold visitor cannot
tell what the product does or why it matters in ten seconds.

### Evidence already in the product

| Asset | Value |
| --- | ---: |
| Indexed skills | 572 (531 hosted & scored, 41 index-only) |
| Attributed upstream sources | 37 |
| Static scan | 531/531 pass, 2,607 files, **0 critical findings**, 7 advisories |
| Quality grades | 79 A · 162 B · 175 C · 70 D · 45 F |
| Median total context cost | 2,173 tokens |
| Deterministic integrity | SHA-256 per skill, `skills.lock`, `aidentity ci`, composite GitHub Action |
| Benchmarks | 3 in-repo 12-task suites, pass-rate delta vs no-skill baseline |
| Owned research | [State of Agent Skills](../../state-of-agent-skills.md), generated from the scan |

The most quotable number we own: **only 23.2% of hosted skills declare a
license**; **49.2%** do not tell the agent how to verify the result. Market
context: ~1.9M public skills (SkillsMP), 9.5M weekly installs across the top
600, mean quality 6.2/12 (SkillsBench, 47,150 skills), 36.8% with at least one
security flaw (Snyk ToxicSkills, 3,984 skills). Install counts are gamed: seven
repositories named `superpowers` captured roughly one in five weekly installs.

### The seven one-liners

The same question — "what is this?" — currently has seven different answers:

| Surface | Current |
| --- | --- |
| GitHub repo description | "A verified index of AI agent skills — licenses, sources, one-command install…" |
| `package.json` | "Find skills, agents, instructions, scripts, and tools in one agent resource library." |
| `CITATION.cff` | "A verified index of AI agent skills. Each entry records its upstream…" |
| `README.md:4` | "A resource library for your AI agents." |
| `site/lib/discovery.js:54` | "Useful resources. Better agent work." |
| `site/build.js:260-261` | "A resource library for your AI agents" / "Find skills, instructions, agents…" |
| `site/build.js:1982, 2598` | "A free, open-source resource library of 678 AI agent resources…" |

Plus per-page variants in `site/lib/product.js:116`, `site/lib/schema.js:35`,
`site/lib/discovery.js:58-59`, and two stale launch kits that still say
"394 AI agent skills".

All seven are accurate. None is a reason to care. "Useful resources. Better
agent work." could describe any of the tens of thousands of skills repos.

### Structural problem

The README and homepage are built as documentation, not as a conversion page:

- Three competing entry points before the reader knows what the product does
  ("Start with a task", "Try a setup", "Search the whole library").
- A 14-row resource-type table on the first screen.
- Caveats scattered through the intro. They are honest and correct, but they
  occupy the space where the pitch belongs.
- No claim, no number, no proof, no single zero-commitment first command, no
  visual artifact from a real run, no named human.
- The homepage hero is a search box and a starter prompt — a *library* frame.

**Aidentity is a measurement lab describing itself as a library.**

## What the reference repos do

| Repo | Stars / forks | Mechanism |
| --- | ---: | --- |
| [garrytan/gstack](https://github.com/garrytan/gstack) | 143,302 / 21,156 | "Ship agent-written code you can trust", then a **Measured** section: 78.9% vs 42.2% with 95.2% ranges, `$1.60 vs $0.66` per run, published failed pilots, and a public list of skills deleted because they lost an eval. Honest measurement as the trust signal. |
| [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | 79,722 / 7,306 | Category claim with a mechanism ("scored by upvotes, likes, views, and real money, not editors"), demo GIF above the fold, 2-line install, one worked example with concrete results, real user quotes by handle, 13 README translations. |
| [obra/superpowers](https://github.com/obra/superpowers) | ~326k (Nov 2026) | Won on being first and word of mouth; README is documentation-heavy. Proof that timing beats polish — that advantage is no longer available. |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | 41,759 | "The CLI for the open agent skills ecosystem." Clean, one command, but flat: no claim, no proof, no story. |

The [open-source launch playbook](https://studio1hq.com/blog/how-to-get-github-stars-open-source-launch)
reduces conversion to: one-line pitch, visual demo above the fold, an install
that works on the first try, real examples, license, topics, social preview —
and treating the **repo as the landing page**.

Extracted mechanics, in order:

1. One sentence in the reader's words, not a category description.
2. A real artifact above the fold, built from actual output.
3. One command, time-bounded ("about 30 seconds"), zero config.
4. One worked example showing a result they cannot get elsewhere.
5. Evidence with caveats and methodology — receipts, not adjectives.
6. A low-commitment first step ("Stop there. You'll know if this is for you.").
7. No-catch transparency: license, privacy, no tracking, no account.
8. All depth below the fold.

## Position

> **Check any AI skill before you install it.**

Subline (identical everywhere, shortened per surface only by dropping the last
clause):

> A–F grade · 7-gate security scan · exact token cost. 572 skills, one command.
> Free and open.

Why this line: it is an **action, not a claim**. We never promise a skill is
"safe" — our own docs correctly say static scans do not guarantee safety. An
imperative cannot overclaim, it describes exactly what the product does, and it
maps directly to the hero CTA. Eight words, no jargon.

Rejected: "Every AI skill, graded A–F" (memorable but does not say why),
"The verified index of AI agent skills" (accurate but "index" is librarian
language with no urgency).

**Better than the references:** gstack measures one tool's own evals;
last30days demonstrates one workflow. Aidentity measures an entire ecosystem —
531 skills, 37 sources, 2,607 files — and publishes the failures too. The
credibility move is: *receipts for the whole market, not a demo of one feature.*

## Design

### 1. One source of truth

New `POSITIONING.md` at the repo root: the approved line, the subline, the three
proof points, the canonical counts, and the "what we don't claim" text. Every
surface reads or copies from it.

New `tests/positioning.test.js` asserts that the line appears in the README,
`package.json`, `CITATION.cff`, `site/lib/discovery.js`, `site/lib/product.js`,
`site/lib/schema.js`, `site/build.js` (default title, default meta, llms.txt,
agent.json/.well-known), and the two launch kits — and that no stale count
(`394`, `534`, `526`, `678`) appears in a live (non-historical) surface.
Historical design/audit docs are excluded explicitly.

Update the GitHub repo description and topics via `gh repo edit`. Update
`site/assets/og.png` only if the current one carries old copy.

### 2. README as landing page

The first screen becomes, in order:

1. **Pitch.** `# Aidentity` → the one-liner as an H2, then the subline.
2. **Badges.** npm version · MIT code · CC0 data · static scan passing. Three,
   not seven.
3. **Real terminal capture.** `docs/assets/check-demo.svg` (see §5).
4. **One command.** `npx aidentity check <path-to-SKILL.md>` with a copy button
   and "No install. No account. No network. About 10 seconds."
5. **What you get.** Four cards, one line each:
   - **Grade** — 12 structural signals, A–F, computed from the bytes.
   - **Scan** — 7 gates, SHA-256 digest, 0 critical findings across 531 skills.
   - **Cost** — always-loaded vs on-activation tokens; median 2,173.
   - **Proof** — `skills.lock` and `aidentity ci` fail a PR on drift.
6. **One worked example.** Paste real output for one skill: grade, missing
   signals, `217 always + 591 on use = 808 tokens`, sha256 prefix. Follow it with
   one sentence on what a visitor would otherwise have had to do (read the whole
   file, guess the license, hope it fits the context).
7. **Measured.** A gstack-style section with our own numbers, the generator
   link, and the caveats. Headline: *"Only 23.2% of the skills we scanned declare
   a license."*
8. **Try it.** "Run one command. You'll know if this is for you." plus the
   install path for people who want the full CLI.
9. **No catch.** MIT · CC0 · no tracking · no analytics · no account · no runtime
   network · 37 attributed sources · one named maintainer.
10. `## Reference` divider, then the existing content: capabilities, CLI,
    lockfile/CI, benchmark, MCP, agent setup, develop/contribute, license.

All existing caveats are preserved, consolidated into one "What we don't claim"
block inside Measured: static scans do not guarantee safety; a grade is not a
benchmark; index-only entries were never scanned; generic resource discovery
does not install or execute; client feature parity is not assumed. Honesty is
the proof, not the intro.

### 3. Homepage conversion architecture

Rewrite `home()` in `site/lib/discovery.js`. Keep the existing dark product
design, CSS, nav rail, structured data, and all 1,388 pages. Reorder and
re-copy only.

Hero (depth 0):

```
[eyebrow]  An open, reproducible check on AI agent skills
[h1]       Check any AI skill
           before you install it.
[lead]     A–F grade · 7-gate security scan · exact token cost.
           572 skills, one command. Free and open.
[command]  npx aidentity check <path-to-SKILL.md>     [copy]
[proof]    real terminal capture (right column, replaces the starter prompt)
[strip]    572 graded | 531 verified | 0 critical findings | 2,173 median tokens
```

Below the fold, in order:

1. **The problem.** One number, one paragraph: only 23.2% of scanned skills
   declare a license; 36.8% of audited public skills have a security flaw;
   1.9M public skills and install counts that are gamed. Link to the leaderboard
   and the state report.
2. **What you get.** Four cards (Grade / Scan / Cost / Proof), each linking to
   its real page: leaderboard, security.json, badges, CI action docs.
3. **Measured.** Generated numbers bound to
   [`docs/state-of-agent-skills.md`](../../state-of-agent-skills.md): grade
   distribution, the "what skills miss most often" table, context percentiles,
   methodology link, and the full caveat block. Add a "re-run it yourself"
   line with `node scripts/build-state-report.js`.
4. **Try it in 30 seconds.** The zero-commitment command, repeated with the
   three commands a team would use next (`info`, `add`, `ci`).
5. **Trust.** MIT / CC0, no tracking, no account, no runtime network, 37
   attributed upstream sources, explicit index-only honesty, named maintainer.
6. **Then the library.** Existing collections, task guides, agent hubs, saved
   resources, and CLI/MCP connect sections — unchanged, moved down.

Do not add a new route. Sitemap, canonical, JSON-LD, and `llms.txt` stay intact;
only their copy changes.

### 4. `aidentity check <target>`

New CLI command, implemented in `cli/lib/check.js`, wired into `cli/index.js`.
Zero dependencies, no network, no writes, no account.

- `target` may be a local `SKILL.md` path, a skill directory, or a registry id.
- For a local path: read the bytes, parse frontmatter, run `scoreSkill()` from
  `scripts/lib/quality.js`, compute the same `always_tokens`/`body_tokens`/`total_tokens`.
- For a registry id: reuse the registry record (grade, scan status, sha256,
  license, tokens) — same output shape.
- Output (plain, deterministic, colour only when TTY):
  ```
  name                 my-skill
  grade                B  (10/12)
  missing              verification, edge_cases
  context              217 always + 591 on use = 808 tokens
  license              MIT
  scan                 not scanned (local file)  |  verified (registry)
  badge                npx aidentity badge <id> --markdown
  ```
- `--json` emits one object. `--markdown` emits the badge snippet only.
- Never modifies files, never installs, never fetches. Exit 0 on a valid skill,
  2 on an unreadable target. A local file is explicitly labelled "not scanned":
  grading is structural, not a security verdict.
- Help text and `README` list it as the first command.

Tests in `tests/check.test.js`: local file path, directory path, registry id,
JSON shape, deterministic output across two runs, no network calls, no writes,
missing-file exit code, honesty of the "not scanned" label.

### 5. Real terminal capture

`docs/assets/check-demo.svg`, generated by `scripts/build-check-demo.js` from
**actual `aidentity check` output** on a real registry skill (fixed id, pinned
so the asset is reproducible). A crisp terminal-frame SVG with the real grade,
missing signals, token split and sha256 prefix — no invented numbers, no
stylised mock UI. `--check` mode verifies the asset matches current output.
Wired into `scripts/check-all.sh`.

Rationale: gstack and last30days both use artifacts from real runs. For a trust
product, a screenshot of real output is stronger evidence than a designed mock.
An animated GIF and a designed mockup were considered and rejected (heavier to
maintain, and less credible).

The README and homepage both reference this one file, so it never drifts.

### 6. Distribution loops

Existing loops to surface, not rebuild:

- **Badge** — `aidentity badge` SVG, now reachable from `check`. Publishers
  paste it → permanent backlink.
- **Lockfile + CI** — `skills.lock` in the repo and the composite action in PR
  diffs, where engineers already look.
- **State of Agent Skills** — link the generated report from the Measured
  section, `llms.txt` and the README, led by the 23.2% headline and its
  methodology section. No new route.

New, small:

- A refreshed `docs/launch-kit.md` with channel-specific posts (Show HN,
  r/ClaudeCode, X thread, daily.dev, awesome lists), each leading with the one
  number and the one command. Delete the stale "394 skills" copy.
- A shareable "my verified stack" text card from `aidentity ci --markdown`
  (already implemented) — document it in the launch kit.

No accounts, no hosted service, no telemetry, no new app screens.

## Non-goals

- Rebuilding the site's visual design or navigation.
- Adding accounts, dashboards, hosted sync, or paid tiers.
- Adding new pages or routes beyond what exists.
- Fabricating testimonials, user counts, or social proof. We have 2 stars; the
  pitch must work without them.
- Changing the 12-signal grader, the security scanner, or any generated
  registry field.
- Translating the README into 13 languages before the English pitch converts.

## Constraints

- Zero runtime dependencies, Node >= 18, static site, no network at runtime.
- Generated files stay generated. Never hand-edit `registry/skills.json`,
  `registry/catalog.json`, `registry/security.json`, `site/dist/**`, or
  `docs/state-of-agent-skills.md`.
- Keep every existing caveat. Honesty is the product's differentiator; removing
  caveats to sound punchier would destroy it.
- AGENTS.md writing style: direct, specific, no hype. "Revolutionary",
  "seamless", "supercharge" are banned. Numbers over adjectives.
- One skill per PR rule is unaffected — this work adds no skills.
- Every change must pass `./scripts/check-all.sh` and `node site/build.js`.

## Testing

- `tests/positioning.test.js` — one-liner consistency, no stale counts.
- `tests/check.test.js` — check command behaviour and honesty.
- `scripts/test.js` — add a check-output invariant (always + body = total).
- `scripts/build-check-demo.js --check` wired into `check-all.sh`.
- Manual: build the site, open `/`, confirm the hero in 10 seconds, run
  `npx aidentity check` on a real SKILL.md, verify the badge snippet.
- Manual: show the hero to five developers who have not seen the project and
  ask "what does this do, and why would you use it?" — at least four must answer
  correctly without prompting.

## Success criteria

| Metric | Target |
| --- | --- |
| Cold-reader comprehension | 4/5 can state the value in 10 seconds |
| Time to first value | < 30 seconds, one command, no install |
| Copy consistency | 1 one-liner across every live surface, enforced by test |
| Full gate | `check-all.sh` green, 1,388+ pages still build |
| Compounding loops | badge backlinks, CI-action usage, report citations |

## Phases and commits

1. `POSITIONING.md`, one-liner unification, positioning test, repo metadata.
2. `aidentity check` + tests + README/help.
3. Real terminal capture generator + `check-all.sh` wiring.
4. README rewrite.
5. Homepage conversion architecture.
6. Launch kit refresh + state-report link copy.

Each phase ends with a green `./scripts/check-all.sh`, a built site, and a
commit. Phase 1 alone is shippable if we stop early.

## Risks

| Risk | Mitigation |
| --- | --- |
| "Check" implies a safety guarantee | Output explicitly says "not scanned" for local files; caveats block retained; the line is an action, not a safety claim |
| Punchier copy drifts into hype | AGENTS.md style enforced; every claim paired with a number and a source link |
| Copy changes break SEO / structured data tests | Only descriptions change; routes, canonicals, JSON-LD shape untouched; existing `tests/seo-aeo-geo.test.js` must stay green |
| One-liner drifts again within weeks | Generated from `POSITIONING.md` and asserted by a test that runs in `check-all.sh` |
| `aidentity check` on a malicious local file | Read-only, no execution, no script evaluation, no network; only frontmatter and byte counting |
| Demo asset goes stale | Generated from pinned real output with `--check` in the gate |
| Scope creep into a redesign | No new routes, no CSS overhaul, no new app screens; non-goals list is binding |
