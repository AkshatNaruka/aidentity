# Resource discovery validation

Task date: 2026-11-28. Environment: local macOS checkout, Node v26.8.1. Changes are local and unpublished. Existing `cli/mcp.js` executable-mode change and `.claude/skills/` content were preserved.

## Result

Milestone 1 is implemented: unified read-only resource discovery over a generated catalog, corrected IDs and pointer metadata, curated scripts/memory, bundles, package coverage, and accurate repository onboarding. No web interface or MCP tool contract was changed. The site publishes the updated catalog through its existing build.

## Evidence

| Check | Observed result |
|---|---|
| Initial catalog regression tests | Seven failures reproduced duplicate IDs, ambiguous nested IDs, README-as-hook, missing resource types, lost upstream metadata, inferred imported-agent rights, and schema path mismatch. |
| Initial resource CLI tests | Seven new-command cases failed; the existing skill-search case passed. |
| Final `bash scripts/check-all.sh` | Exit 0. Includes 22 tests, registry freshness, static scan freshness, setup prompt freshness, catalog semantics/freshness, license gate, tool-doc freshness, and repository validation. |
| `npm test` | 22 passed, zero failed, zero skipped. Final gate reran the same suite after the last provenance correction. |
| `node site/build.js` | Exit 0. Built 574 pages with 534 skill records. |
| Catalog identity | 637 entries, 637 unique IDs, 11 types, 46 reference-only entries. Catalog version 2.0.0 documents changed nested IDs. |
| Site artifact equality | `site/dist/catalog.json` equals `registry/catalog.json` byte-for-byte. |
| `npm pack --dry-run --json` | Every non-null catalog path is included. New CLI and builder modules, LICENSE, LICENSE-DATA, and THIRD_PARTY_NOTICES.md are present. See the [package summary](2026-11-28-package-summary.json). |
| Existing CLI smoke checks | `info obra-superpowers/systematic-debugging`, `recommend "debug a failing test"`, and `setup software-engineer --agent claude --dry-run` exit 0. No installation was performed. |
| New CLI smoke checks | Memory-type search and exact `template/expo/AGENTS` detail exit 0. Automated tests also exercise JSON, invalid types/IDs, multiword search, no matches, pointer behavior, and bounded human output. |
| Catalog rejection cases | Tests reject duplicate IDs, invalid composition references, install commands on pointers, missing hosted files, traversal, escaping symlinks, and inconsistent counts. Freshness ignores date-only differences while detecting content drift. |
| Notices | Refreshed through the generator to include current source records. A regression test verifies first-party content is labeled hosted and restricted sources remain pointers. |
| Working tree | `git diff --check` is clean. Existing MCP file SHA-256 remained `789e3a53e9972be1b1546c8b9c63d29cb5708a2b8148f29bb7ce688aa18d4b4f`; its pre-existing mode change remains. |

## Baseline drift and open findings

- The initial gate failed because `registry/skills.json` was stale. Regeneration changed its date only; no skill content was added. The catalog and notices were regenerated through scripts. The static scan was rerun and its report already matched current content.
- The static scanner reports zero critical findings across 2,510 skill files, with four advisories. These are results of its defined rules, not a runtime safety guarantee.
- Existing legal-gate warning: `skills/agentii-ai-agentii-investment-intelligence` lacks a suggested Apache NOTICE file.
- Existing validation warning: two skills share the name `test-driven-development`. Their IDs remain distinct.
- Existing `community-design`, `designspells`, and `shadcn` license files name Next Level Builder, while their source records name different projects. File presence and an SPDX-shaped label do not resolve this discrepancy. Their provenance needs a separate source-revision audit before a new public release or launch. This milestone did not replace upstream license text or certify those imports.
- The catalog now treats 27 existing imported/free-model agent definitions as reference-only with unverified rights metadata. Their legacy files and setup/install paths were not rewritten or audited as a complete lifecycle system.
- Other generators still embed current dates. The catalog's date-only freshness behavior is covered; the whole repository has not been made independent of daily date changes.

## Proof boundaries

No browser UI changed, so no browser or responsive UI proof is claimed. No native app, local companion, full install/update/remove/restore flow, real agent execution, external MCP client, Node 18 runtime, hosted CI run, publication, or production deployment was tested. CI is configured for Node 20; the local evidence above is from Node v26.8.1. No upstream source verification run was performed for the full registry; public repositories were read for the research report.

The remaining product milestones and growth experiments are in the [design and roadmap](../superpowers/specs/2026-11-28-portable-agent-library-design.md). They are planned work, not completed acceptance claims.
