# Task-first AI skill directory — design

Date: 2026-12-03
Status: approved (restore dark UI with left rail; full pass)
Owner: Akshat Naruka

## Problem

The previous direction framed Aidentity as a tool for **checking one skill**.
That is a feature, not a product. A visitor who is confused and needs, say,
research skills has no path: the homepage offered `check` and a verification
demo, while the actual catalog (580 skills, 686 resources, 21 roles, 6
collections, 8 bundles, 6 agent hubs) was buried behind a left rail.

The visual layer had also been replaced by a stark Swiss-grid monochrome
experiment. The approved UI is the **dark product-site with the persistent left
rail** — restored verbatim from commit `3a45be84`.

## Position

> **Find the right AI skill for your task.**

Aidentity is an **online directory for AI agent skills**. Discovery comes
first. Verification is a property of each listing, not the headline. We do not
compete on catalog size against 1.5M–4M-skill indexes, and we do not rank by
install counts.

## Research basis

Market research (Dec 2026, full citations in
[docs/research/2026-12-03-skills-directory-market.md](../research/2026-12-03-skills-directory-market.md)):

- skills.sh claims 1.5M skills; SkillsMP claims 4M. Counts contradict across
  sources and are self-reported.
- ~47% of public `SKILL.md` files are byte-identical duplicates.
- 13.7% (78/600) of top skills.sh listings no longer install.
- 36.8% of 3,984 audited skills had at least one security flaw.
- Install counts are anonymous and gameable: seven repos named `superpowers`
  took ~1 in 5 weekly installs.
- Users ask for "picks by task"; big directories offer a search box.
- Gaps a small directory can own: canonical identity + provenance, verified
  working install, trust beyond installs, vertical/role coverage, task-first
  curation, agent-native endpoints, outcome feedback.

AI-search guidance applied (ai-seo skill): comparison tables, 40–60 word
answer blocks, FAQPage/ItemList/BreadcrumbList schema, dated freshness,
`llms.txt`, no keyword stuffing, no invented social proof, no gating.
Google's own guidance (write for people, normal headings) is satisfied too.

## Design

### 1. Visual layer

Restored `site/lib/shell.js`, `site/lib/discovery.js`, `site/lib/quality.js`,
`site/lib/product.js`, `site/build.js`, `site/assets/workbench.css`,
`cli/lib/badge.js`, `scripts/build-check-demo.js` and
`docs/assets/check-demo.svg` from the pre-Swiss commit. Deleted
`site/assets/minimal.css`, `site/assets/motion.js`,
`tests/minimal-design.test.js`. The dark theme, coral accent, Outfit type,
serif-italic hero emphasis and persistent left rail are back.

Kept from later work: `tests/helpers/ensure-site.js`, the `node site/build.js`
step in `npm test` and `scripts/check-all.sh`, and the notices gate.

### 2. Positioning

`POSITIONING.md`, `site/lib/positioning.js`, `package.json`, `CITATION.cff`,
`README.md`, GitHub repo description, default title/meta, `llms.txt`,
`llms-full.txt`, `agent.json`, feeds, `.well-known` descriptors,
`site/lib/schema.js`, `site/lib/product.js`, both launch kits and the CLI help
all carry the new line and subline. `tests/positioning.test.js` enforces it.

Proof points now lead with **Find**, then Grade, Scan, Install. All five
"what we don't claim" caveats survive.

### 3. Directory homepage

`site/lib/discovery.js home()` rebuilt:

- Search-led hero: "What do you need to do?" → library search.
- "Confused? Pick a job." aside with six task quick links.
- Ten task cards with live counts.
- Generated catalog strip (580 indexed, 531 hosted, 39 sources, 79 A-grade).
- A-grade shelf (cheapest context first), curated collections, role/agent/
  format hubs, guided workflows.
- Secondary "Every listing shows the receipts" section with the 23.2% licence
  number, scan/grade caveats and the State of Agent Skills report.
- One-command install in the connect band.

### 4. Task pages

`site/lib/tasks.js` defines ten tasks in measured demand order (research,
debug, design, frontend, video, browser, data, security, writing, devops).
Each has a BM25 query and **curated seed ids** verified against the registry.
`matches()` puts curated picks first, then BM25 results filtered to hosted,
graded skills sorted by grade and lowest token cost. Index-only entries can
never appear in a comparison table.

`site/lib/task-pages.js` generates:

- `/tasks/` — all ten categories.
- `/tasks/<slug>/` — Quick Answer (40–60 words), comparison table (grade,
  tokens, licence, install), How to choose, FAQ, install command, dated
  freshness, and a JSON-LD graph with WebPage, BreadcrumbList, ItemList and
  FAQPage.
- `/tasks.json` — machine-readable task index with answers, picks and FAQs.

Wired into sitemap, `llms.txt` (`## Quick Answer`, `## Task Paths`, ten links),
`agent.json` endpoints and `.well-known/aidentity.json` endpoints.
`robots.txt` already allows GPTBot, Claude-SearchBot, PerplexityBot,
Googlebot and friends.

### 5. Catalog alignment

Eight index-only pointer entries for high-demand gaps:
`mvanhorn/last30days-skill` (research, MIT, 1 entry) and `garrytan/gstack`
(MIT, 7 entries: office-hours, review, qa, ship, browse, benchmark,
design-review). Both are MIT but are **not mirrored by choice** — the upstream
skill ships 217 files and the repo is large. Pointer entries carry
`distributable: false`, `path: null`, an upstream URL, no grade, no context
cost and no install command. Counts: 580 skills, 531 hosted, 49 index-only,
686 resources, 39 sources.

### 6. Growth assets

- [Market research report](../research/2026-12-03-skills-directory-market.md) with cited sources and caveats.
- Directory-framed [launch kit](../launch-kit.md): Show HN, X, Reddit, Product Hunt, Dev.to, awesome lists, distribution loops, 30-day cadence. No invented testimonials or growth numbers.
- Product marketing context v3 in `.agents/product-marketing.md`.

## Non-goals

- Reverting the CLI, registry, lockfile, CI, benchmark or MCP work.
- Competing on catalog size or adding a hosted service.
- Accounts, dashboards, paid tiers, telemetry.
- Rewriting all 1,417 page templates; deep pages inherit the restored theme.

## Testing

- `tests/homepage-conversion.test.js` — rewritten for directory framing: hero, ten task paths, generated counts, section order, secondary trust, install, nav, all ten task pages with valid FAQPage/ItemList/BreadcrumbList, `tasks.json` integrity (every pick is hosted and graded), crawler discoverability.
- `tests/positioning.test.js` — new line, proof points, README directory structure.
- `tests/helpers/ensure-site.js` — now watches all site generator files so no test reads a stale `site/dist`.
- `./scripts/check-all.sh` — 153 `node --test` tests and 41 `scripts/test.js` checks green.
- `node site/build.js` — 1,417 pages.
- Manual QuickLook renders of `/`, `/tasks/`, `/tasks/research/`.

## Roles used

- Market research agent (background) — competitive landscape and citation formats.
- Frontend/UX reviewer agent (background) — critique pass on the built pages.
- Growth / AI-SEO reviewer agent (background) — critique pass on task pages, `llms.txt`, launch kit.
- Skills loaded: `frontend-design`, `apify-market-research` (unusable: no `APIFY_TOKEN`/`mcpc`, replaced by live web research), `ai-seo`, plus the repo's own `caveman` voice rules for terse copy.

## Risks

| Risk | Mitigation |
| --- | --- |
| Task picks drift or become irrelevant | Curated seeds verified against registry ids; BM25 fallback filtered to hosted+graded; tests assert every pick exists and is graded |
| Pointer entries presented as installable | `distributable: false`, `install: null`, no grade/context; task tables filter them out; tests enforce |
| AI-search pages read as thin/duplicated | Each has a distinct Quick Answer, comparison table, FAQ and dated freshness; ten distinct query clusters |
| Copy overclaims | All five caveats retained; launch kit forbids invented numbers and safety claims |
| Stale `site/dist` breaks CI again | Build step in `npm test` and `check-all.sh`, plus `ensureSite()` watching all generator files |
| Restoring the old UI reintroduces old bugs | Restored from a known-good commit; full gate and visual renders re-verified |

## Review pass (frontend/UX + growth/AI-SEO reviewers)

Two background reviewer roles audited the built pages. Fixes applied:

- **Dead links**: task pages are at depth 2; comparison rows and hero CTAs
  needed `../../` prefixes. Added a test that walks every link on every task
  page and asserts it resolves.
- **Citable answer named the wrong picks**: curated seeds are now sorted by
  grade, `answer()` and FAQ Q1 name the A-grade picks, and "How to choose"
  describes the real ordering. Removed the unsupported claim that the table
  shows SHA-256 and token splits.
- **Accessibility**: `scope="col"`, `data-label` on every `<td>`, `<caption>`,
  visible breadcrumb, 36px tap targets, dark-mode `theme-color` meta.
- **Tablet layout**: removed the dead blockquote grid rule, gave
  `.task-quick-links` the full grid width at the 1023px breakpoint.
- **Navigation**: "Browse by task" moved into the top Workspace rail group;
  "Browse by format" renamed "Browse by type"; header/footer copy updated.
- **Head term**: new `/best-agent-skills/` page with a Quick Answer, ten
  cheapest A-grade skills, a self-reported-counts comparison table, FAQ and
  FAQPage/ItemList schema. In sitemap and `llms.txt`.
- **AI-search structure**: ItemList entries now carry grade, tokens, licence
  and description; `llms.txt` has a trimmed Quick Answer and inline task
  answers; `llms-full.txt` has full Task Answers with FAQ; task FAQ gained a
  fifth "for Claude Code" question; removed "7-gate" from agent-facing files
  to satisfy the repo's honesty guardrail.
- **Honesty**: market numbers in the launch kit are now labelled as
  self-reported/claimed with a link to the caveated research; "0 critical
  findings" now also states 7 advisories and 49 unscanned entries.
