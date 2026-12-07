# Changelog

## Unreleased

- Moved the grader and badge panels onto shared UI primitives so panels, inputs, and secondary buttons follow the light and dark tokens, and removed the header search underline.
- Simplified the site into a skills-directory layout: horizontal navigation, a single search-led hero, a compact top-skills table, and flatter library rows.
- Removed the flow section from the Discover page and the flow entry from the left sidebar; the remaining 28 sidebar links resolve.
- Fixed the State of Agent Skills report check so a date rollover no longer fails the deploy workflow.
- Added `/learn/`, seven answer-first guides covering skill definitions, selection, token cost, the 12-signal grade, safety, client compatibility, and licensing. Each page has a visible short answer, FAQ, TechArticle/FAQPage schema, and a Markdown mirror.
- Added `/data/` and `/catalog.csv`: the full catalog as one CC0 table with source, license, distribution status, grade, and token cost, plus a column dictionary, method, license distribution, and citation.
- Skill pages now open with a short answer that states the grade, token cost, license, and install command, and they emit FAQPage schema for the four questions readers ask most.
- The `/check/` grader now has a visible FAQ and FAQPage schema.
- Added `scripts/check-ai-surface.js` and `npm run check:ai` to probe a deployed site for robots, llms.txt, ai.txt, sitemap, CSV, and schema coverage.
- Added `scripts/skills-sh.js`, a read-only skills.sh lookup that prints an index-only pointer template without copying upstream content.
- Added `docs/ai-visibility.md` and `docs/launch.md`, with the per-engine checklist, query set, measurement plan, launch sequence, and copy templates.
- Removed retired `SearchAction` and `HowTo` schema. Added `Learn` and `Open data` to navigation, the footer, `llms.txt`, `agent.json`, and the AI catalog.
- Repositioned the README around the three invisible costs: context, license, and review.
- Added a browser grader at `/check/` that applies the same 12 signals, token estimate, and badge as the CLI. No upload; the file stays in the page.
- Search now reports when nothing matches and links to the submit form instead of returning a weak result. Exact IDs rank first.
- Hosted skill pages offer a copy-paste README badge with the recorded grade and token cost.
- Added a composite GitHub Action (`action.yml`) that gates a `skills.lock` project or a single `SKILL.md` on grade and context budget.
- The quality leaderboard now shows when upstream sources were last checked, from `verified.json`.
- Added `/not-hosted/`, which lists every index-only resource, its upstream license, and why it is not mirrored.
- Added custom-domain support: building with `SITE_URL` writes `CNAME` for the Pages deploy.
- The registry reproducibility check now ignores `generated_at`, so CI no longer fails on a date rollover when no content changed.
- The macOS app has a menu bar item for grading a local `SKILL.md` without opening the window.
- Rebuilt the homepage around a working library and a clear task-first entry.
- Added search across skills, agents, rules, templates, prompts, commands, hooks, scripts, memory templates, tools, bundles, and powers.
- Added native resource detail pages with source, license, and reference-only status.
- Added saved selections, share links, and JSON export of public resource IDs. These are library selections, not installed project state.
- Added guided powers for debugging, code review, and understanding a project, shared by the website, CLI, and MCP.
- Added CLI `resources`, `resource`, `powers`, and `power`, plus read-only MCP resource/power tools.
- Replaced unsupported safety, lockfile, telemetry, and compliance assurances on the primary public surfaces with current capabilities and proof boundaries.
- Simplified setup into an agent/role/profile selection that generates a local dry-run command.
- Added a reproducible first-task fixture, regression tests, source metadata validation, and browser QA evidence.

Catalog version 2.0.0 changes nested non-skill IDs to include their paths. Consumers of older ambiguous IDs must select the intended scoped ID. Existing skill-specific CLI/MCP contracts remain available.

Before a public package release, review existing imported-license attribution discrepancies documented in `docs/validation/2026-11-28-resource-discovery.md`. Managed updates, uninstall/restore, a local companion, and real-world multi-user adoption validation remain open roadmap work.
