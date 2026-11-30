# Web product and repository launch implementation plan

Kind: software. Existing brand: warm paper, dark ink, rust accent, sharp corners. Primary action: Find a setup.

Design: split hero with the real catalog on the right; preserve the existing brand palette. Use a restrained type moment for native resource formats, self-hosted Outfit, and monospace file names. Technical, direct voice, with source-backed counts and no customer/adoption claims. Hero entrance and pointer feedback respect reduced motion. Utility pages prioritize readable, content-driven layouts over landing-page screen heights.

## Intent and choices

The user confirmed web + CLI/MCP first, and requested implementation on 2026-11-28. The previous milestone was foundational only. This plan completes a useful public web discovery experience and its CLI/MCP counterparts; it does not claim the full long-term roadmap is complete.

Three possible priorities were evaluated: add more resources, build a desktop wrapper, or complete the public discovery/setup path. Complete discovery/setup is selected because it uses the working registry and gives a visitor an assessable result now. Desktop and recoverable lifecycle remain later subsystems.

## User journey

Homepage explains the product and shows actual resources. Choose a task power, inspect its workflow/resources, choose an agent, and copy a read-only setup preview or a task prompt. The library searches all resource types, supports URL query/type state and a saved selection, and shows exact source/license/distribution status. A shareable selection is a list of public resource IDs, never a claim of installation. A setup page offers current role setup previews and capability limits.

Navigation: Library, Powers, Setup, Sources. Secondary guides and machine endpoints stay in the footer. Existing URLs remain available. The static website does not gain filesystem access or an account requirement.

## Shared data and boundaries

- `powers/powers.json`: three first-party task guides composed from existing resource IDs, with workflow and acceptance checks. They are guided workflows, not an autonomous runtime or an installer.
- `cli/lib/powers.js`: validation and exact-ID lookup. Website and CLI/MCP use the same definitions.
- `scripts/lib/catalog.js`: include power references in the generated inventory and validate their resource IDs.
- `cli/mcp.js`: additive, read-only `search_resources`, `get_resource`, `list_powers`, and `get_power` tools. Preserve all existing tools and executable-mode change.
- `site/lib/product.js`: new homepage, unified library, power index/detail, setup, about/trust pages. Reuse the shared site shell and catalog rather than a separate mock app.
- `site/assets/product.js`, `product.css`: search, type selection, source/license details, task prompt/preview generation, URL sharing, theme-responsive layout, keyboard and reduced-motion behavior.
- `site/build.js`: integrate new pages, simplify shared navigation/footer, correct titles/metadata, sitemap/discovery links, and remove unsupported lockfile/security/telemetry claims from maintained machine-readable content.

## Tasks

- [x] Add failing tests for power references and CLI/MCP parity. Implement three validated guides and read-only discovery tools. Regenerate the catalog through its builder.
- [x] Add page-contract tests for real catalog coverage, safe pointers, preview-only setup commands, primary navigation, metadata, sitemap, and unsupported-claim removal. Build the product pages and progressive enhancement.
- [x] Make search/type filters shareable; let users save public IDs locally and export/share the selection. Validate imported URL IDs and show a useful empty/error state. Never enable scripts or write project files from the static page.
- [x] Correct trust/about/enterprise documentation and machine manifests. Remove invented compliance and lockfile guarantees; preserve existing route and anchor destinations where possible. Document actual CLI/MCP commands and published-version boundaries.
- [x] Prepare repository demo instructions, accurate README screenshots, CHANGELOG, and launch drafts. Keep publication separate from local preparation; do not send promotional messages.
- [x] Run focused tests, the repository gate, package coverage, full site build, internal-link/claim checks, and the design skill's browser/copy/layout/performance checks. Test desktop, tablet, mobile, keyboard, search, pointer detail, setup agent switching, shared selection, and no-JavaScript readability. Fix observed problems and save evidence.

## Acceptance and rollout

A visitor can explain the product, open a task guide, inspect sources, and produce a current setup preview without needing the maintainer. Search and share use the same catalog as CLI/MCP. No displayed claim of installation follows a copy/download operation. Public URLs and metadata identify supported capabilities accurately.

Real human adoption, unaided five-user completion, third-party agent outcomes, and GitHub growth are measured after release. Automated or local browser proof does not stand in for those results. Existing imported-license discrepancies stay visible in the release notes until an upstream-revision review resolves them. No upstream skill content is added in this plan.

## Validation outcome

Implemented locally. See [delivery evidence](../../validation/2026-11-28-web-product-launch.md). The repository gate and functional browser tests pass. The design checker finished `GATE: OPEN 7` after its three permitted rounds and retains seven style findings; these are reported rather than waived. Public release still requires the existing source-attribution review. Publication, human adoption trials, and managed lifecycle work are not completed by this plan.
