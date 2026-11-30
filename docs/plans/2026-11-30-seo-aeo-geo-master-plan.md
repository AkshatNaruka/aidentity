# Master SEO, AEO, GEO & AI Visibility Plan — Aidentity

**Date:** 2026-11-30  
**Target Site:** `https://akshatnaruka.github.io/aidentity/`  
**Repository:** `/Users/akshatnaruka/Desktop/aidentity`  
**Research Inputs:**
- [Technical SEO Audit](../research/2026-11-30-seo-technical-audit.md)
- [AEO / GEO / Schema Audit](../research/2026-11-30-aeo-geo-schema-audit.md)
- [Programmatic SEO & Growth Blueprint](../research/2026-11-30-pseo-growth-research.md)

---

## OpenCode Free Backup & Continuation Protocol

If the primary session runs out of context or tokens at any point, resume seamlessly using **OpenCode Go Free** (`providerInstanceId: "opencode"`, `model: "opencode-go/beam-free"`, `options: { variant: "high", agent: "build" }`):

1. Read this plan file and check the Status Checklist below.
2. Run `git status --short` and `git diff --stat` to see what is already complete.
3. Continue from the first unchecked `[ ]` item.
4. Before claiming done, run the full verification gate:
   - `node site/build.js`
   - `bash scripts/check-all.sh`
   - `node --test tests/seo-aeo-geo.test.js`
   - `node scripts/test-product-browser.js` (if Playwright/Chromium is available)
5. Commit, push to `main`, wait for GitHub Pages deploy, and verify live URLs + IndexNow (`node scripts/indexnow.js`).

---

## Honesty & Contract Guardrails (Mandatory)

All changes MUST preserve `AGENTS.md` and `tests/site-product.test.js`:
- Never claim `100% Safe`, `7-Gate Static AST`, `immutable lockfile`, `cryptographic SHA-256 lockfile`, `CLI verifies SHA-256`, or `code never leaves`.
- Never claim `FAQPage`, `HowTo`, or `SearchAction` produce Google rich results (retired by Google).
- Never present index-only resources (`distributable: false`) as hosted or installable.
- Static scan reports and SHA-256 digests are evidence, not runtime safety guarantees.
- Keep existing route compatibility (`library/index.html`, `skills/<id>/index.html`, `library/<id>/index.html`, `powers/<id>/index.html`, `collections/<id>/index.html`, `playbooks/<slug>/index.html`).

---

## Architecture & Module Contracts

### 1. `site/lib/schema.js` (New Module)
Exports `{ createSchemaBuilder }`:
```js
const schema = createSchemaBuilder({ SITE, REPO, GENERATED, packageVersion, catalog, registry, sourceList });
```
Methods returning JSON strings (safe-escaped for `<script type="application/ld+json">` or raw JSON stringified via helper):
- `home()` -> `@graph`: `Organization` (`#organization`, `sameAs`: GitHub + npm, founder `Person`), `WebSite` (`#website`, no `SearchAction`), `SoftwareApplication` (free `$0` CLI & MCP), `Dataset` (CC0 Open Registry & Catalog for Google Dataset Search).
- `webPage({ title, description, url, breadcrumbs, type = "WebPage" })` -> `@graph`: `BreadcrumbList` (if breadcrumbs provided) + `WebPage` / `AboutPage` referencing `#website` and `#organization`.
- `collectionPage({ name, description, url, breadcrumbs, items })` -> `@graph`: `BreadcrumbList` + `CollectionPage` with `mainEntity: ItemList` (top 30 items with `position`, `name`, `url`).
- `resourceDetail({ entry, url, breadcrumbs, scan })` -> `@graph`: `BreadcrumbList` + `TechArticle` (and `SoftwareSourceCode` when `entry.distributable` and code/skill/script/hook/rule/template) with `author`, `license`, `dateModified`, `keywords`, `isPartOf: #website`, `publisher: #organization`.
- `techArticle({ headline, description, url, breadcrumbs, authorName, keywords, dateModified, about })` -> `@graph`: `BreadcrumbList` + `TechArticle` (no retired `HowTo` / `FAQPage` Google rich-result claims).
- `downloadApp({ url, breadcrumbs, releaseUrl })` -> `@graph`: `BreadcrumbList` + `SoftwareApplication` (free `$0`, macOS + local web manager).

### 2. `site/lib/hubs.js` (New Module)
Exports `function createHubs(ctx)` where `ctx = { ROOT, SITE, REPO, GENERATED, catalog, registry, rolesData, bundlesData, sources, verified, security, layout, write, esc, schema }`:
- `buildClientHubs()` -> `/agents/index.html` + 6 client pages: `claude-code`, `cursor`, `codex`, `opencode`, `gemini-cli`, `github-copilot` + markdown mirror `agents/<slug>/agent.md`.
- `buildFormatHubs()` -> `/formats/index.html` + dedicated hubs for every format with `>= 3` entries (`skill`, `agent`, `prompt`, `tool`, `bundle`, `rule`, `command`, `hook`, `template`, `power`, `script`) + markdown mirror `formats/<slug>/format.md`. Formats with `< 3` entries (e.g. `memory`) link directly to their canonical resource page (no thin page).
- `buildTopicHubs()` -> `/topics/index.html` + dedicated hubs for every category with `>= 5` entries (`cloud`, `azure`, `corporate`, `agent`, `design`, `setup`, `mobile`, `project-management`, `engineering`, `growth`, `ads`, `planning`, `finance`, `quant`, `copywriting`, `music`, `film`, `docs`, `security`, `context`, etc.).
- `buildSourceHubs()` -> dedicated attribution hubs `/sources/<key>/index.html` for every source with `>= 5` resources, linked from `/sources/`.
- `getSitemapEntries()` -> returns array of `{ loc, priority, changefreq, lastmod }` for all generated indexable hub URLs.
- `getHubSummary()` -> returns `{ clients, formats, topics, sources }` metadata for `llms.txt`, homepage hub links, and `agent.json`.

### 3. Core Technical SEO & AEO/GEO Updates (`site/build.js`, `site/lib/discovery.js`, `site/lib/product.js`, `site/lib/shell.js`)
- Content-hashed `BUILD_HASH` (SHA-256 of CSS/JS assets, not `Date.now()`).
- Word-boundary meta description truncation (<= 158 chars), `max-snippet:-1,max-image-preview:large,max-video-preview:-1`, optional `robots` override (`noindex,follow`), optional search-engine verification meta tags via env vars (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `YANDEX_VERIFICATION`).
- Discovery `<link>` tags in `<head>`: `llms.txt`, `llms-full.txt`, `pricing.md`, `feed.xml`, `feed.json`, `openapi.json`, `.well-known/ai-catalog.json`, plus page-specific `markdownAlt`.
- Fix P0 duplicate content:
  - `/library/<skill-id>/index.html` emits `robots: "noindex,follow"` with canonical pointing to `/skills/<skill-id>/`.
  - `/about/` and `/enterprise/` have genuinely distinct content (project methodology & provenance vs team adoption & governance boundaries).
  - `/roles/` and `/courses/*` redirect stubs include `<meta http-equiv="refresh">` + `noindex,follow` + canonical to `/playbooks/...`.
  - `404.html` includes `noindex,follow`, meta description, and links to main hubs.
- Fix P1 heading skip (`H2 → H5`) in `site/lib/discovery.js` (remove double +2 heading shift).
- Fix `site/lib/product.js` internal resource links so skills link to canonical `/skills/<id>/` rather than `/library/<id>/`.
- Add 40–60 word citable answer blocks, structured comparison tables, and clear Q&A sections on Homepage, `/guides/`, `/powers/<id>/`, `/about/`, `/enterprise/`, and hub pages.
- Rebuild `llms.txt` to be concise (< 25 KB), structured per `llmstxt.org` (definition, key facts, core routes, client hubs, format hubs, collections, powers, playbooks, topic hubs, machine-readable endpoints) while `llms-full.txt` carries the complete 640-resource index.
- Fix honesty overclaims ("7-gate") in `ai.txt`, `okf/*.md`, `.well-known/ai-catalog.json`, `.well-known/ai-plugin.json`, `openapi.json`.
- Upgrade `robots.txt` with `User-agent: *` first, distinct search-discovery / user-fetcher / training crawler sections, `Content-Signal` / `Content-Usage` preferences, and discovery file pointers.
- Add `/download/` and all qualifying hub URLs to `sitemap.xml`, with accurate `lastmod` (from `verified.json` / git / registry where available, omitting fabricated dates or using real source dates).
- Add JSON Feed 1.1 (`feed.json`) alongside improved RSS 2.0 (`feed.xml`).
- Add Hub navigation links in `site/lib/shell.js` footer and sidebar so every hub is <= 2 clicks from `/`.

### 4. Off-Site Indexing, IndexNow & Verification (`scripts/indexnow.js`, `docs/indexing.md`, `package.json`, `tests/seo-aeo-geo.test.js`)
- Harden `scripts/indexnow.js` (lowercase host, 10k chunking, 200/202 success, `--dry-run`).
- Update `docs/indexing.md` with Google Search Console, Bing Webmaster Tools (AI Performance report), Brave Search submission, IndexNow, GitHub SEO, npm SEO, and MCP/AI directory submission checklist.
- Expand `package.json` keywords for npm discoverability.
- Add `tests/seo-aeo-geo.test.js` to enforce all SEO/AEO/GEO/schema/honesty invariants permanently in CI.

---

## Status Checklist

- [x] Phase 1: Parallel research & audits (3 OpenCode Go Free subagents completed)
- [x] Phase 2: Master plan & OpenCode Free backup protocol written
- [x] Phase 3A: Create `site/lib/schema.js` & `site/lib/hubs.js` (OpenCode Go Free delegate)
- [x] Phase 3B: Upgrade `scripts/indexnow.js`, `docs/indexing.md`, `package.json` (OpenCode Go Free delegate)
- [x] Phase 3C: Create `tests/seo-aeo-geo.test.js` (OpenCode Go Free delegate)
- [x] Phase 4: Wire `site/build.js`, `site/lib/discovery.js`, `site/lib/product.js`, `site/lib/shell.js`
- [x] Phase 5: Build, run full test & browser gates, fix any failures
- [x] Phase 6: Commit, push to `main`, verify live GitHub Pages deployment + IndexNow

---

## Verification Evidence (2026-11-30)

Local gates:

- `node --test tests/*.test.js` — 57 tests, 57 pass (includes the 17 SEO/AEO/GEO contracts).
- `bash scripts/check-all.sh` — all checks passed (25 behavioural checks + repository gate).
- `node site/build.js` — 1302 pages, 640 resources, 6 client hubs, 11 format hubs, 33 topic hubs, 31 source hubs.
- `node scripts/test-product-browser.js` — 105 checks passed, screenshots refreshed in `docs/assets`.

CI (commit `378733c9`): `Registry` and `Deploy site` runs both succeeded, `pages build and deployment` succeeded.

Live checks on `https://akshatnaruka.github.io/aidentity/`:

- `sitemap.xml` lists 760 canonical URLs.
- `llms.txt` is 16.6 KB; `llms-full.txt`, `feed.json`, `feed.xml`, `robots.txt`, `pricing.md`, `openapi.json`, `.well-known/ai-catalog.json` all return 200.
- Homepage JSON-LD graph: Organization, Person, WebSite, SoftwareApplication, Dataset, Offer, DataDownload, ImageObject. No `SearchAction`.
- Hub pages emit BreadcrumbList + CollectionPage + ItemList; resource pages emit BreadcrumbList + TechArticle (plus `SoftwareSourceCode` when the licence allows hosting) + Person.
- Duplicate `/library/<id>/` pages return `noindex,follow` with a canonical to `/skills/<id>/`.
- IndexNow accepted all 760 URLs: `IndexNow batch 1/1: 200 OK (760 URLs)`.

Build concurrency fix: two test files run `site/build.js` in the same directory, so the build now writes into `site/.build-<random>` and renames into `site/dist` under a `site/.build.lock`. Runs that arrive mid-build wait and reuse the finished artifact. This removed the flaky CI failure where one build deleted pages another was asserting on.

Still manual (needs account access, not code):

1. Google Search Console: add the property, submit `sitemap.xml`, set `GOOGLE_SITE_VERIFICATION` repo variable.
2. Bing Webmaster Tools: import from Google, check the AI Performance report, set `BING_SITE_VERIFICATION`.
3. Yandex Webmaster and Brave Search submission, optional `YANDEX_VERIFICATION`.
4. Ask for inclusion in AI/agent directories listed in `docs/indexing.md`.
