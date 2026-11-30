# Programmatic SEO & Growth Blueprint — Aidentity

Date: 2026-11-30. Scope: read-only research. No code changes.

## 1. Product context

Aidentity is a static, catalog-driven library of 640 resources (534 skills, 34 agents, 28 prompts, 12 tools, 8 bundles, 5 rules, 5 commands, 4 hooks, 3 templates, 3 powers, 1 memory) across 44 sources, 96 roles, 3 powers. Surfaces: web app, CLI, stdio MCP server. Discovery already automated: sitemap.xml, robots.txt, feed.xml, ai.txt, llms.txt, IndexNow. Base URL: `https://akshatnaruka.github.io/aidentity/`. Custom domain candidate `aidentity.dev` (see docs/indexing.md). Conversion goal: install via `npx aidentity` / MCP / web, plus GitHub stars and npm installs.

## 2. Opportunity & keyword patterns

Three overlapping programmatic patterns exist, each with real search demand and a defensible data source (the catalog):

1. **Agent-client hubs** — "skills for Claude Code", "MCP servers for Cursor", "rules for Codex". 6 clients × resource types.
2. **Resource-format hubs** — "AI agent skills", "agent instructions", "agent hooks", "system prompts". 12 types.
3. **Topic/category hubs** — "debugging skills for agents", "code review agent", "security hardening skills". 50+ categories, but only those with ≥5 entries and a clear buyer intent qualify (no thin content).

Secondary patterns: comparison (`/compare/aidentity-vs-...`), alternatives (`/alternatives/[competitor]`), role hubs (`/for/[role]`), source hubs (`/sources/[source-key]`), and "best of" listicles.

## 3. Hub architecture (hub-and-spoke)

Three tiers, each a static page generated at build time from catalog.json:

- **Tier 0 — Home** `/` (already exists): category navigation + featured + search.
- **Tier 1 — Dimension hubs** (the pSEO core): `/agents/[client]`, `/formats/[type]`, `/topics/[slug]`, `/sources/[source]`, `/roles/[slug]`, `/bundles/[slug]`, `/powers/[slug]`. Each hub links down to Tier 2 and across to sibling hubs.
- **Tier 2 — Resource pages** `/resources/[id]` (already exists as `/skills/<id>/SKILL.md` raw + web detail). Becomes the canonical spoke with full metadata, install command, related entries, and JSON-LD.

Hub-and-spoke rules (from programmatic-seo + content-strategy): hub first, then spokes; every spoke reachable from ≥2 hubs; no orphan pages; separate sitemaps by type; XML sitemap regenerated per build (already).

### Qualification gates (anti-thin-content)

A hub page is generated only if ALL of:

- ≥5 catalog entries match the dimension.
- Unique value: at least one data-driven section that differs per hub (counts, top entries by category, source mix, related hubs, install one-liner).
- Genuine search intent: keyword exists in search console / autocomplete / competitor coverage.
- No keyword cannibalization: one primary keyword per page; aliases 301 to canonical.

Estimated qualifying hubs: clients 6, formats 12, topics ~18 (those with ≥5 entries and intent), sources 44 (but only publishable sources with ≥3 entries → ~28), roles 96 (only those with bundles or ≥3 skills → ~24), bundles 8, powers 3. Total ≈ 97 hubs. Plus ~12 comparison/alternative pages. Keep under 200 indexed pages until authority exists; noindex hubs with <5 entries or zero impressions after 90 days.

## 4. Exact URL structures

Base path: `/aidentity/` (GitHub Pages). If custom domain lands, drop the prefix and 301 old URLs.

```
/                                    home
/agents/                             client index
/agents/claude-code/                 client hub
/agents/cursor/ ...
/formats/                            format index
/formats/skills/ ...
/topics/                             topic index
/topics/debugging/ ...
/sources/                            source index
/sources/mattpocock/ ...
/roles/                              role index
/roles/software-engineer/ ...
/bundles/                            bundle index
/bundles/starter-10/ ...
/powers/                             powers index (exists)
/powers/fix-a-bug/ ...
/resources/[id]/                     resource detail (id may contain /)
/compare/[a]-vs-[b]/                 comparison pages
/alternatives/[competitor]/          alternative pages
/best/agent-skills-2026/             self-authored "best of"
/skills/[id]/SKILL.md                raw (keep, canonical link)
/llms.txt /catalog.json /search.json /agent.json   (keep)
```

Rules: lowercase, hyphens, no trailing params, one canonical per resource, source-key segments match registry keys. Client slugs: claude-code, cursor, codex, opencode, gemini-cli, github-copilot.

## 5. Title / meta templates

Pattern: `{Primary keyword} — {Unique value} | Aidentity`. Keep ≤60 chars title, ≤155 meta.

- Client hub: `AI agent skills for {Client} — {N} resources | Aidentity` / meta: `Browse {N} skills, agents, rules and tools that install into {Client}. Includes install commands, licenses, and source attribution.`
- Format hub: `{Format} for AI agents — {N} entries | Aidentity` (e.g. "Agent skills for AI agents").
- Topic hub: `{Topic} skills for AI agents — {N} resources | Aidentity`.
- Source hub: `{Author} agent skills — {N} resources | Aidentity`.
- Role hub: `Agent setup for {Role} — skills, rules, hooks | Aidentity`.
- Bundle: `{Bundle name} — {N} skills for {use case} | Aidentity`.
- Power: `{Power name} — guided agent workflow | Aidentity`.
- Resource detail: `{Title} — {type} for {client?} | Aidentity`.
- Comparison: `{A} vs {B} for AI agents — Aidentity`.
- Alternative: `{Competitor} alternative — agent skills library | Aidentity`.

OG tags: title, description, image `/assets/og.png` (1200×630), canonical URL. Add `hreflang` only if translations ship.

## 6. Internal linking graph

- Home → all Tier 1 indexes.
- Each Tier 1 index → its hubs (paginated if >50).
- Each hub → top 12 spokes + "view all" link to filtered search.
- Each spoke → parent hubs (client, format, topic, source, role) + 3 related spokes (via existing `getRelated` logic in site/lib/editorial.js) + bundle/power membership.
- Cross-hub links: client hub ↔ format hub ("skills for Claude Code" ↔ "skills format"), topic hub ↔ role hub.
- Breadcrumbs on every page with `BreadcrumbList` JSON-LD.
- Footer "popular hubs" block on every page (top 8 by entry count) for crawl depth.
- RSS `feed.xml` lists newly added/updated resources (already).

Anchor text: use descriptive, branded-ish anchors ("Claude Code skills"), not exact-match stuffed. Let external sites choose their own anchors.

## 7. Schema markup

- Home: `Organization`, `WebSite` with `SearchAction`.
- Hub: `CollectionPage` + `BreadcrumbList`; include `ItemList` of top entries (name, url).
- Resource detail: `SoftwareApplication`/`TechArticle` + `BreadcrumbList`; FAQPage where FAQ exists.
- FAQ on hub pages: 3–5 questions derived from catalog ("How many skills for X?", "How do I install?").
- Comparison/alternative: `Article` + FAQPage.

## 8. Indexation strategy

- Separate sitemaps: `sitemap-hubs.xml`, `sitemap-resources.xml`, `sitemap-compare.xml`, `sitemap.xml` index.
- Prioritize high-volume patterns (client + format hubs first).
- Noindex: hubs with <5 entries, duplicate alias URLs, internal search result pages, print views.
- Manage crawl budget: robots.txt allow all; block `/search?q=` if it creates infinite URLs; keep raw SKILL.md crawlable (it's the content).
- IndexNow ping on every deploy (already wired) for changed URLs only.
- GSC: submit sitemap, request indexing for top 10 hubs manually post-launch.

## 9. Distribution & backlink/brand-mention playbook

### 9.1 Owned foundations (already in place / to verify)
- llms.txt, ai.txt, robots.txt naming AI crawlers, sitemap, RSS, IndexNow.
- GitHub repo social preview image (manual, docs/indexing.md #4).
- Custom domain decision (aidentity.dev) — do before heavy link building so links don't fragment.

### 9.2 Directory submissions (Tier 4 agent/MCP is the moat)
Per directory-submissions skill. Aidentity has an MCP server (`cli/mcp.js`) and a CLI published to npm → Tier 4 is primary. Order:
1. Official MCP Registry (mcp-publisher CLI) — seeds PulseMCP, Glama.
2. Smithery, Glama, MCP.so, MCP Market, mcp.run.
3. GitHub lists / awesome lists: awesome-mcp-servers, awesome-claude-code, awesome-cursor, awesome-copilot, awesome-opencode, awesome-agent-skills — submit PRs (high value, dofollow where allowed).
4. Claude plugin directory, ClawHub, llms.txt directories.
5. General AI directories: TAAFT, Futurepedia, Toolify, Future Tools (AI-first framing).
6. Dev directories: DevHunt, Product Hunt (anchor event), HN Show HN (only if technical angle), BetaList, Fazier.
7. npm package page optimization (README, keywords, homepage) — npm is a high-DR backlink + discovery surface.
8. Crunchbase, LinkedIn company page, Wikidata (GEO fuel).
9. G2/Capterra only if positioning as a product; likely skip or free listing only (no paid year 1).

Positioning variants per tier (don't copy-paste): startup dirs → outcome; SaaS dirs → alternative framing; AI dirs → AI-first architecture; agent/MCP dirs → agent/MCP angle; dev dirs → technical depth.

### 9.3 Link building (authority gap check first)
Per link-building skill: confirm links are the bottleneck (indexation + intent + content parity first). Then:
- Unlinked mention reclamation: monitor "aidentity" brand mentions; ask for links.
- Partner/integration pages: each MCP tool entry (playwright-mcp, etc.) is a potential reciprocal link; contact maintainers.
- "Best agent skills / MCP servers" list inclusion outreach (DR 40+).
- Resource/tools pages in dev communities.
- Guest posts on dev blogs (branded anchors only, editorial sites only).
- Data-led PR: publish an annual "State of agent skills" stat roundup (4.25x backlink multiplier per content-strategy). Keep it fresh.
- Podcast guesting (hand to PR).

Targets: 30 referring domains by day 30, 80 by day 90 (directory-submissions KPI table). DR 20 → 30+.

### 9.4 Community & content (Create Once, Distribute Twice)
- Reddit: r/SideProject, r/SaaS, r/LocalLLaMA, r/webdev, r/artificial — 90/10 rule, real numbers, technical substance.
- Indie Hackers build-in-public thread.
- Dev.to + Hashnode cross-posts with canonical URL.
- LinkedIn 3–5 posts/week (personal stories + data + carousels).
- Twitter/X build-in-public threads on architecture/registry.
- Hacker News: only with technical angle (the catalog/scoring approach, IndexNow wiring, MCP server).

### 9.5 GEO (AI citation)
- Single H1, sequential hierarchy (2.8x citation rate).
- Dense factual content with citable stats.
- FAQ schema on every hub.
- Comparison tables.
- "What it is" paragraph in first 100 words.
- Claim Crunchbase, LinkedIn, Wikidata.
- List in MCP/agent directories (Tier 4) — LLMs pull from these.
- Publish original research stat roundup.

## 10. Measurement

| Metric | Day 0 | Day 30 | Day 90 |
|---|---|---|---|
| Indexed pages | ~398 | 500 | 700 |
| Referring domains | baseline | 30 | 80 |
| DR | baseline | 20 | 30 |
| Organic clicks/day | baseline | 30 | 200 |
| AI citations (manual) | 0 | 3 | 15 |
| Directory listings live | 0 | 50 | 70 |
| GitHub stars | baseline | +100 | +400 |

Track per-hub impressions in GSC; noindex hubs with 0 impressions after 90 days. Report placements by target page, not total link count.

## 11. Execution order (first 4 weeks)

Week 1: verify foundations (social preview, custom domain decision, GSC+Bing+Yandex verification, IndexNow check). Build hub page generator in site/build.js for client + format hubs (18 pages). Week 2: topic + source hubs (~46 pages), role + bundle + power hubs (~35 pages). Week 3: comparison + alternative + best-of pages (12). Week 4: schema (FAQ, BreadcrumbList, ItemList), separate sitemaps, IndexNow re-ping, directory submissions Tier 4+1, Product Hunt prep (3-week timeline). Month 2+: link building outreach, community, stat roundup publication, GEO tracking.

## 12. Risks / what not to do

- Don't generate hubs with <5 entries (thin content penalty).
- Don't copy-paste descriptions across directories.
- Don't buy links; sponsored/nofollow for paid placements.
- Don't submit before destination pages exist.
- Don't over-generate; quality over quantity (100 great > 10,000 thin).
- Don't lie on comparison pages (AI cross-reference).
- Don't amend directory listings weekly.
- Index-only entries (distributable:false, e.g. anthropic-official) must never be presented as installable on any hub page.

## Summary

Build ~97 qualifying hub pages (6 client, 12 format, ~18 topic, ~28 source, ~24 role, 8 bundle, 3 power) plus 12 comparison/alternative pages, all generated from catalog.json at build time, each with unique data-driven sections, FAQ schema, breadcrumbs, and a defined internal-linking graph. Gate generation on ≥5 entries and real search intent. Distribute via the agent/MCP directory tier (official MCP Registry → aggregators → awesome lists → AI directories), npm/GitHub surfaces, IndexNow/GSC/Bing, and a stat-roundup data asset for links; target 30 referring domains and DR 20 by day 30, 80 domains and DR 30 by day 90. No code changes in this research step.
