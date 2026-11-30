# Changelog

## Unreleased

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
