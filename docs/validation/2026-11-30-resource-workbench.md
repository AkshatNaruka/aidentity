GATE: ERROR (the final design checks ran past 9.5 minutes). Functional and repository checks passed; this is not a passing design certification.

# Resource workbench validation

Date: 2026-11-30. Initial scope: local repository and built website. The user subsequently authorized commit, push, and web deployment; release preparation is recorded below. No new upstream skill instructions were imported and no live model task was performed.

## Delivered

- Shared desktop navigation rail, mobile sheet, header, footer, typography, resource cards and dark/reduced-motion styles.
- Search-led homepage with an original first-party prompt and six selected resources.
- Unified library facets for text, format, category, source, availability and authored collection; name/relevance sorting and visible filter reset.
- Six collection pages and a collection index, also published as `collections.json` and listed in the sitemap/agent manifest.
- Rich resource details on both library aliases and all canonical skill URLs: usage, destination, preview command/client choice, source text, related resources and source evidence.
- Shared saved selection format across list/detail, saved client choice, clipboard failure wording and keyboard/mobile navigation.
- Existing setup, powers, source, role, guide, support and machine endpoints retained.

The catalog remains 640 entries across 12 resource types. The site builds 1,229 HTML pages. The homepage's 44-source count includes every catalog resource source; the skill-only registry contains 31 sources. These counts describe inventory, not quality or adoption.

## Functional evidence

`bash scripts/check-all.sh` passed: 37 Node behavioral/page-contract tests, registry freshness, static skill scan, setup-prompt freshness, catalog freshness, license gate, tools-document freshness and semantic validation. Existing warnings remain: an Apache NOTICE recommendation for `agentii-ai-agentii-investment-intelligence` and a duplicate skill name across sources.

The skill registry builder was run because `--check` compared its 2026-11-28 generation date to today's output. Its only file change was the generated date. No generated registry was hand-edited.

`npm run test:browser` passed 103 checks. [Machine-readable evidence](2026-11-30-web-browser.json) records no runtime errors, failed HTTP assets, or external requests in the exercised pages. Coverage includes exact starter/native clipboard payloads, rejected clipboard behavior, combined facets, clear/reset URL state, sort order, collection links, reference-only restrictions, list/detail saves, sharing/export, client persistence, setup previews, keyboard focus, mobile sheet/Escape, dark/reduced-motion styles, no-JavaScript reading, top-level legacy routes at desktop/mobile, and the existing course redirect.

Clipboard and export payloads were intercepted in isolated Chrome. This verifies the offered bytes and state transitions, not a real operating-system clipboard or downloaded file. Website checks do not establish local CLI installation, runtime client compatibility, model compliance, safety, or task quality.

Responsive screenshots were inspected at 1440, 1024, 820, 768 and 390 pixels, with additional 320px overflow/action checks. Screenshots wait for the entrance animation to finish. Representative artifacts: [desktop](../assets/home.png), [tablet](../assets/home-820.png), [mobile](../assets/home-mobile-light.png), [library](../assets/library.png), [collection](../assets/collection.png), [resource](../assets/resource.png).

The broader route check identified missing primary headings on the existing bundles/support pages; their generators now emit primary headings. The course route remains a deliberate redirect to role playbooks.

## Design evidence and decisions

Software/resource application. The existing warm-paper/terracotta identity and self-hosted Outfit remain; an editorial serif accent and pale note panel distinguish the first-party prompt. Real catalog entries, instructions and commands provide the product material. No photos, third-party logos, invented testimonials, traffic, ratings or performance outcomes were introduced. No client assets are outstanding.

Voice: direct technical prose, task and resource nouns, specific actions. The full consistency sweep recorded 148 failures and 43 warnings against its marketing-site rules at five widths. Its checks passed for overflow, clipping, overlap, contrast, body size, keyboard/focus, form labels, reduced motion and hidden content. Failures concern full-screen rhythm, the header/sidebar alignment model, missing decorative images in text-resource cards, fixed column expectations, heading vocabulary, and detecting custom CSS micro-interactions as missing kit motion. They are retained as explicit diagnostic findings, not waived or reported as a pass. [Full finding record](2026-11-30-design-consistency.json) and [layout check](2026-11-30-design-layout.txt). The mobile tap-size warnings prompted a fix to suggested links, catalog links and footer targets.

Copy lint records zero failures and one warning for inventory counts in navigation and the catalog strip. The warning is retained because all displayed counts derive from the actual canonical catalog; they are not invented proof metrics.

The user's simple resource-library brief takes precedence over marketing-only full-screen sections and decorative motion. Diagnostic findings must therefore be read alongside the browser interaction and layout evidence, rather than equating marketing layout rules with product correctness.

The local homepage performance check passed at desktop and mobile: zero failures/warnings, approximately 76 KiB transfer and zero measured layout shift. [Performance report](2026-11-30-performance.txt). These are isolated local Chrome measurements, not production field metrics.

## Boundaries

The public-site deployment and real user trials were not exercised. No claim that this is objectively the best resource site, or that the redesign improves agent task outcomes, has been made. The three attribution discrepancies from the prior audit were corrected during release preparation. The automated legal gate remains narrower than a complete provenance audit.

Research and design: [13-site comparison](../research/2026-11-30-useful-resource-sites.md), [specification](../superpowers/specs/2026-11-30-resource-workbench-design.md), [implementation plan](../superpowers/plans/2026-11-30-resource-workbench.md).

## Release preparation after push authorization

Merged upstream commits through `f6da08e5`, preserving the local skill-manager app, ranked retrieval, tracked install/update/remove lifecycle, version 1.0.0 and npm workflow changes. The canonical MCP contract now exposes both unified resources/powers and the newer skill lifecycle tools. The local manager API test verifies UI serving, retrieval, reference-only content, and rejection of unauthenticated mutations in a temporary workspace.

The actual upstream sources and MIT notices for `community-design`, `designspells`, and `shadcn` were reviewed and corrected. Unreliable import revisions were removed; reviewed upstream revisions are explicitly separate from the unknown original import revisions. See [provenance evidence](2026-11-30-provenance-review.json). No source instruction content was replaced.

The source page now labels unavailable source-check dates as `Not recorded`, rather than using the build date. The download page preserves verified v1.0.0 asset links, distinguishes that release from website updates, and documents browser-manager launch. An additional local manager navigation link is present.

Release checks: 40 resource/web/MCP tests and 25 retrieval/install lifecycle tests, plus 105 browser checks. Local macOS/Electron launch and a fresh native binary build were not tested or published. The existing native v1.0.0 release remains separate.
