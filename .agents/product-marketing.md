# Product marketing context

**Document version:** v2
**Last updated:** 2026-11-28
**Status:** Codebase-derived working draft. Audience and value hypotheses need user interviews.

## Product overview

**Current product:** Aidentity is an open-source agent resource registry with a static web app, npm CLI, and MCP server. It provides skill installation and role setup, with provenance, license metadata, and static scan results.

**Proposed direction:** One place to find and maintain the skills, instructions, agents, scripts, and tools for a specific task. One portable setup across the agents a developer uses.

**Category:** Agent setup and resource management. The registry remains the data foundation.

**Business model:** Current code is MIT, registry data CC0, original documentation CC BY 4.0, vendored resources retain upstream licenses. Sponsorship links exist. No new monetization or pricing is assumed.

## Target audience and jobs

Initial audience hypothesis: developers and small technical teams using two or more coding agents. Primary user and initial decision-maker are often the same person.

- Find an appropriate resource without manually comparing many repositories.
- Understand its source, license, compatibility, and intended task before installing.
- Keep a project setup consistent and recover after a bad update.

Expand into content, design, and other roles only after validating the first use case.

## Problems and alternatives

The founder requests “a single source” and “as simple as possible.” These are product requirements, not customer interview quotes. Current alternatives include manual Markdown copying, skills.sh and its CLI, framework plugins, ECC, Agency Agents, and team configuration repositories. Each may be sufficient for a user's needs.

The distinct hypothesis is coordinated lifecycle management across resource types. The current implementation includes unified web discovery, three task guides, saved/shareable selections, CLI/MCP resource access, and role setup previews. A complete lock, update, diff, and restore workflow remains planned.

## Differentiation and objections

| Question | Response supported today or planned |
|---|---|
| Why another library? | Current: one registry, rights-aware pointers, CLI and MCP. Planned: one reviewable portable setup with lifecycle management. |
| Will it replace my instructions? | The product direction requires preview, explicit managed-file ownership, and recovery. Current installers must be inspected individually; do not claim those future guarantees today. |
| Is “verified” a safety guarantee? | No. State whether a claim means source reachability, license review, static scanning, integrity checking, or a successful task test. |
| Why not install a workflow plugin directly? | Direct installation can be the best option. Aidentity should help users choose and maintain a compatible setup across tools. |

## Switching dynamics

Push: duplicated configuration and uncertain provenance. Pull: a small task setup with a readable diff. Habit: existing per-agent folders work. Anxiety: overwrites, incompatible hooks, prompt bloat, and dependence on a manager.

## Language and voice

Use: library, setup, skill, agent, instruction file, script, source, license, preview, restore. A **power** is a guided named task setup assembled from existing resource IDs, with a workflow and an acceptance check. It is not an additional skill format.

Write directly and name the evidence. Avoid “works everywhere,” “all safe,” “production-ready,” “revolutionary,” invented adoption numbers, and promises of GitHub growth. Do not use em-dashes.

## Proof and goals

Current proof comes from repository files and runnable checks. No customer testimonials, measured time savings, or retention analytics were supplied. Research lives in `docs/research/2026-11-28-agent-ecosystem.md`.

Primary proposed conversion: complete the first reviewed setup in a real project. North-star hypothesis: projects with an intentionally used managed setup during a seven-day window. Public installs or stars alone do not measure that.

Paid budget and team availability are unknown. Plan for maintainer-led organic experiments, with no paid spend authorized.

## Learnings

No customer-validated marketing learnings recorded.

## Changelog

- v2 (2026-11-28): Updated implemented scope to the web library, guided powers, selection sharing, and MCP discovery. Kept adoption and lifecycle claims as hypotheses.

- v1 (2026-11-28): Drafted positioning from the founder's request, local architecture audit, and current upstream research. Marked proposed capabilities and unknown metrics explicitly.
