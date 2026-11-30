# AEO / GEO / Schema / AI Visibility Audit — Aidentity

Date: 2026-11-30. Scope: `site/build.js`, `site/lib/discovery.js`, `site/lib/product.js`, built `site/dist/` files. No code changed.

## 1. What already works

- Static HTML with content in initial response (AR-READ-01 friendly). No JS-only rendering for core content.
- Discovery files present and linked from `<head>`: `llms.txt`, `openapi.json`, `.well-known/ai-catalog.json` (`<link rel="ai-catalog">`, `<link rel="service-desc">`).
- `robots.txt` allows `*` and named AI bots; includes `Sitemap`, `Host`, `LLMs-Txt`, `Agent-Manifest`.
- `ai.txt`, `pricing.md`, `okf/`, `agent.json`, `.well-known/mcp.json`, `.well-known/ai-plugin.json` exist.
- `llms-full.txt` generated with per-skill metadata.
- Canonical URLs, OG/Twitter tags, sitemap present.

## 2. Top findings (ranked)

1. **Retired Google rich-result claims are emitted.** `site/build.js` layout() defaults every page to `WebSite` + `SearchAction` (sitelinks search box retired Nov 2024). `powers/*` pages emit `HowTo` and `FAQPage` (HowTo retired Sep 2023; FAQ rich results removed May 7, 2026). Honesty guardrail in `tests/site-product.test.js` already forbids advertising these as guarantees. Keep them only as semantic descriptors, never as "rich results."
2. **OKF overclaims a "7-gate static security scanner."** `okf/index.md`, `okf/security.md`, `ai.txt` imply a 7-gate static AST. The tests forbid "7-Gate Static AST" / unimplemented guarantees. The scanner records defined-pattern findings + SHA-256 digests only.
3. **No citable 40-60 word answer blocks** on homepage/guides. AI engines extract passages; current copy is marketing-ish ("Useful resources. Better agent work.").
4. **Default JSON-LD `SearchAction` should be removed**; replace with `WebSite` (site name) only, plus `Organization`/`BreadcrumbList` where applicable.
5. **`llms.txt` lacks a canonical definition + key facts block** at top; starts with a one-line description then jumps to catalog counts. Add a 40-60 word definition and "Key facts" bullets.
6. **`robots.txt` has no content-usage statements** and no deliberate training opt-out differentiation. Add `Content-Usage` lines and keep wildcard default.
7. **Discovery files not all linked**: `llms-full.txt` and `pricing.md` are not in `<head>` link tags; only `llms.txt` is. Add `<link rel="alternate">`.
8. **No Markdown mirror / content negotiation** for pages (MAY in AgentReady). HTML works first; optional `/page.md` mirrors.
9. **No `Organization` schema** with `sameAs` social profiles; `legal_info_url` points to `about/#licensing`.
10. **Skill pages have no `BreadcrumbList` or `SoftwareApplication`/`Article`** describing the resource; only default WebSite.

## 3. Honesty guardrails (must preserve)

- Never claim "100% Safe", "7-Gate Static AST", "immutable lockfile", "cryptographic SHA-256 lockfile", "CLI verifies SHA-256", or "code never leaves".
- Never claim FAQPage/HowTo/SearchAction produce Google rich results.
- Managed updates/restore remain planned — do not claim implemented.
- Index-only entries (`distributable: false`) must never be presented as installable.
- Static scans are evidence, not runtime safety guarantees.

## 4. Exact JSON-LD blueprint

### 4.1 Default site-wide (replace SearchAction)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://akshatnaruka.github.io/aidentity/#org",
      "name": "Aidentity",
      "url": "https://akshatnaruka.github.io/aidentity/",
      "logo": "https://akshatnaruka.github.io/aidentity/assets/favicon.svg",
      "sameAs": ["https://github.com/AkshatNaruka/aidentity"]
    },
    {
      "@type": "WebSite",
      "@id": "https://akshatnaruka.github.io/aidentity/#website",
      "name": "Aidentity",
      "url": "https://akshatnaruka.github.io/aidentity/",
      "description": "A resource library for AI agents: skills, instructions, agents, scripts, tools, and guided task workflows.",
      "publisher": { "@id": "https://akshatnaruka.github.io/aidentity/#org" }
    }
  ]
}
```

### 4.2 Skill/resource page

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Library", "item": "https://akshatnaruka.github.io/aidentity/library/" },
      { "@type": "ListItem", "position": 2, "name": "{name}", "item": "https://akshatnaruka.github.io/aidentity/skills/{id}/" }
    ]},
    {
      "@type": "TechArticle",
      "headline": "{name}",
      "description": "{description}",
      "url": "https://akshatnaruka.github.io/aidentity/skills/{id}/",
      "author": { "@type": "Person", "name": "{source.author}" },
      "datePublished": "{GENERATED}",
      "dateModified": "{GENERATED}",
      "license": "{license SPDX}",
      "isPartOf": { "@id": "https://akshatnaruka.github.io/aidentity/#website" }
    }
  ]
}
```

### 4.3 Power/task guide page (semantic only; no rich-result claims)

```json
{
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "headline": "{power.name}",
  "description": "{power.description}",
  "url": "https://akshatnaruka.github.io/aidentity/powers/{id}/",
  "author": { "@type": "Organization", "name": "Aidentity" },
  "dateModified": "{GENERATED}",
  "about": { "@type": "Thing", "name": "{task topic}" }
}
```

Drop the existing `HowTo` and `FAQPage` blocks from `build.js` powers generation, or relabel them as "semantic descriptors, not Google rich results." Recommended: remove to avoid honesty issues.

### 4.4 Playbook page

```json
{
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "headline": "{role.name} AI Agent Playbook",
  "description": "{description}",
  "url": "https://akshatnaruka.github.io/aidentity/playbooks/{slug}/",
  "author": { "@type": "Organization", "name": "Aidentity" },
  "dateModified": "{GENERATED}"
}
```

## 5. llms.txt blueprint

Replace first lines with:

```text
# Aidentity

> Aidentity is a verified index of AI agent skills, instructions, agents, scripts, tools, and guided task workflows. It records source, license, and static scan evidence for every entry; installs are previewed with --dry-run.

Aidentity helps developers configure Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and Copilot with role-specific skill sets. 534 skills from 31 sources, 21 role playbooks, 6 courses, 3 guided task powers. Free; registry metadata is CC0.

Key facts:
- Installable skills: 515 (index-only entries link upstream, not installable)
- Static scan: 534/534 with recorded passing scans; digests are evidence, not runtime safety guarantees
- Pricing: free catalog + CLI; upstream skills keep their own licenses
- Managed updates/restore: planned, not implemented
```

Then keep existing `## Usage`, `## Metadata`, `## Skills` sections. Add `## Discovery files` listing llms-full.txt, pricing.md, okf/index.md, openapi.json, agent.json.

## 6. robots.txt blueprint

Keep wildcard default; add content-usage and keep named groups (all Allow). Add:

```text
# Content usage preferences for AI systems
Content-Usage: train=yes, cite=yes, summarize=yes
Content-Signal: ai-train=yes, search=yes, ai-input=yes
```

Keep `User-agent: *` first. Do not block search discovery bots. Keep training opt-out optional via separate named groups only if policy changes.

## 7. ai.txt blueprint

Correct overclaims:

```text
# Aidentity is a verified index of 534 AI agent skills, 21 role setup playbooks, and 6 courses.
# Static scan evidence only; not a runtime safety guarantee.
Citation: allowed
Attribution: required (link to the page and to the upstream skill author)
Training: allowed for the registry metadata; vendored skills keep their upstream licenses
Managed updates/restore: planned, not implemented
Index-only entries: not installable; check distributable in registry.json
```

Remove "7-gate" language.

## 8. OKF blueprint

- `okf/index.md`: change "7-gate security verification" to "static scan evidence and SHA-256 digests".
- `okf/security.md`: title "Aidentity static scan evidence"; remove "7-gate static security scanner" claim.
- Keep cross-links; add `pricing.md` and `llms-full.txt` links (already).
- Add frontmatter `updated` date (already timestamp).

## 9. Citable answer-block blueprint (40-60 words)

Homepage hero definition (replace "Useful resources. Better agent work."):

```markdown
## What is Aidentity?

Aidentity is a verified index of AI agent skills, instructions, agents, scripts, tools, and guided task workflows. Every entry records its source, license, and static scan evidence. Install is previewed with --dry-run. Managed updates and restore are planned, not implemented.
```

Guides page "Machine-readable discovery" answer block:

```markdown
## How do AI agents read Aidentity?

Aidentity publishes static HTML plus llms.txt, llms-full.txt, pricing.md, catalog.json, search.json, okf/, and .well-known discovery files. Agents can read them without JavaScript. Index-only entries link upstream and are not installable.
```

Add FAQ-style self-contained blocks on powers pages (semantic, not rich-result claims):

```markdown
**What is a power?** A power is a guided workflow that connects existing Aidentity resources to a task with explicit acceptance checks. It does not launch agents, install files, or certify outcomes.
```

## 10. Head link additions

In `site/build.js` layout(), add:

```html
<link rel="alternate" type="text/plain" href="${p}llms-full.txt">
<link rel="alternate" type="text/markdown" href="${p}pricing.md">
```

And keep existing `llms.txt`.

## 11. Agent readiness gaps (optional, MAY)

- Markdown mirrors for high-value pages (`/powers/fix-a-bug/index.md`).
- Content negotiation `Accept: text/markdown` with `Vary` header (needs server; static host limits).
- WebMCP for signup/demo (emerging; not a ranking signal).

## 12. Implementation order

1. Fix honesty overclaims (OKF "7-gate", ai.txt) — lowest risk.
2. Remove `SearchAction` from default JSON-LD; drop HowTo/FAQPage from powers or relabel.
3. Add Organization + BreadcrumbList + TechArticle schema.
4. Rewrite llms.txt top section + answer blocks.
5. Update robots.txt content-usage lines.
6. Add head links for llms-full.txt and pricing.md.
7. Add citable answer blocks to homepage/guides.

## Top findings summary

- Retired Google rich-result schema (SearchAction, HowTo, FAQPage) is emitted and must be removed or relabeled as semantic only.
- OKF and ai.txt overclaim a "7-gate" scanner; tests forbid this.
- No citable 40-60 word answer blocks exist on key pages.
- llms.txt lacks a canonical definition and key-facts block.
- robots.txt lacks content-usage statements; llms-full.txt and pricing.md are not linked in head.
- Static HTML + discovery files already satisfy core agent-readiness (AR-READ-01, AR-FIND-01).
