---
type: FormatHub
title: "Maintenance Scripts for AI Agents"
resource: https://akshatnaruka.github.io/aidentity/formats/scripts/
timestamp: 2026-12-06
---

# Maintenance Scripts

Zero-dependency Node.js repository maintenance and verification scripts published with full source so you can audit inputs and side effects first.

- Total: 3 (3 hosted, 0 upstream reference-only)
- Where it goes: Run locally from a repository checkout after reviewing commands and arguments.

- [Repository gate](https://akshatnaruka.github.io/aidentity/library/script/check-all/) (`script/check-all`, MIT): Runs Aidentity's local registry, catalog, security, license, documentation, and test checks. Use when contributing to this repository.
- [Skill static scan](https://akshatnaruka.github.io/aidentity/library/script/scan-skills-security/) (`script/scan-skills-security`, MIT): Scans this registry's skill files for defined patterns and records SHA-256 digests. Static checks do not establish runtime safety.
- [Upstream source check](https://akshatnaruka.github.io/aidentity/library/script/verify-sources/) (`script/verify-sources`, MIT): Checks the reachability of Aidentity's registered upstream sources and writes a dated report. Reachability does not establish task quality.
