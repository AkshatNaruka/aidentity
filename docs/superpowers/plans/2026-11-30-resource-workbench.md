# Resource Workbench Implementation Plan

> **For agentic workers:** Execute this plan inline in the authorized session. Preserve concurrent changes; the research delegate owns only its research document.

**Goal:** Turn Aidentity into an immediately useful resource library with richer discovery and practical resource pages.

**Architecture:** Continue generating static HTML from the canonical catalog. Add authored editorial metadata, a dedicated discovery renderer, and progressive browser filtering. Reuse existing selection and CLI contracts.

**Tech Stack:** Node CommonJS, native browser JavaScript, CSS, Node test runner, existing isolated Chrome QA.

**Spec:** `docs/superpowers/specs/2026-11-30-resource-workbench-design.md`

## Global constraints

- Zero new runtime dependencies. Never hand-edit generated registries or site/dist.
- Preserve all uncommitted work. No commit, push or deployment.
- Reference-only entries expose no hosted content or install command.
- Keep canonical skill URLs, client destinations, task guides, local saved IDs and machine endpoints.
- No invented quality, safety, freshness, compatibility or popularity claims.

## Task 1: Editorial discovery model

Files: create `site/lib/editorial.js`, `tests/editorial.test.js`.

Interface: export `collections`, `featured`, `getRelated(entries, entry, limit)` and `getUsage(entry)`. Collections contain exact catalog IDs and reasons; validation fails on missing IDs. Related resources prioritize shared editorial context, then category/type, exclude self and deprecated entries, and are deterministic.

- [x] Write model tests covering valid IDs, deterministic related resources and reference-only usage.
- [x] Implement the six practical collections and usage instructions from actual resource types.
- [x] Verify in final repository validation, consistent with the user's established validation workflow.

## Task 2: Discovery and resource pages

Files: create `site/lib/discovery.js`; modify `site/lib/product.js`, `site/build.js`, `tests/site-product.test.js`.

Interface: `discovery(ctx)` returns `home()`, `library()`, `collectionsPage()`, `skillDetails()`. `ctx` uses the existing layout/write/catalog/renderMarkdown helpers. The existing product module delegates these functions while retaining task/setup/trust/guide implementations.

- [x] Render homepage search, starter prompt, selected resources, collection links and existing powers.
- [x] Render all library entries with facet metadata and existing save/share/export controls.
- [x] Render collection index and six detail pages from exact catalog IDs.
- [x] Render both library aliases and canonical skill detail pages with usage, preview, native text and related resources.
- [x] Publish collection routes in sitemap and machine-readable introduction.

## Task 3: Shared interface and interactions

Files: modify `site/assets/product.css`, `site/assets/product.js`, shared layout in `site/build.js`.

- [x] Build fixed desktop rail, compact header/footer, resource cards, paper/ink/terracotta tokens and mobile sheet.
- [x] Add category/source/availability/collection filters and sorting; preserve query, saved and selection-link behavior.
- [x] Add skill preview client selection, native-text copy and keyboard search shortcut. Avoid shortcuts inside editable fields.
- [x] Keep no-JavaScript rendering, labels, focus rings, reduced motion and source links.

## Task 4: Verification and evidence

Files: extend `scripts/test-product-browser.js`; update `site/README.md`; create `docs/validation/2026-11-30-resource-workbench.md`.

- [x] Run `bash scripts/check-all.sh` and `node site/build.js`.
- [x] Run `npm run test:browser` with added facet, collection, canonical detail, native-copy and client-preview checks.
- [x] Inspect responsive screenshots. Fix observed layout or interaction failures and rerun affected checks.
- [x] Run the frontend skill copy lint, consistency, layout, performance and finish gate. Document application-specific diagnostic waivers precisely, never hide checks.
- [x] Review the diff and save actual pass/failure counts and remaining scope. Provide the research and local result paths.

## Longer-term roadmap

This implementation completes website discovery and richer resource use. Subsequent work should be measured against real user tasks: first useful resource, preview completion and successful task outcomes. A separately scoped follow-up can add evidence-backed client runtime matrices and recorded source freshness. Managed updates, account sync, model benchmarks and a hosted agent runtime require their own product and engineering work; this design does not advertise them.

## Follow-up authorization

On 2026-11-30 the user requested completion, push, and updating the web app. This supersedes the original no-commit/no-deployment scope for this delivery. The optional finish gate timed out; the full diagnostic findings and functional evidence remain recorded separately.
