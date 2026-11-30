# Agent ecosystem research

Research date: 2026-11-28. Scope: public upstream READMEs and the local Aidentity checkout at `7e2d560b`, with existing uncommitted MCP changes preserved.

## Recommendation

Make Aidentity the place to find, inspect, and maintain a small agent setup across tools. The broad library supports this promise. The primary experience should be a task, a recommended setup, and a reviewable change. Start with developers who use more than one coding agent. Expand to other roles after that path works.

The differentiator to validate is **one portable setup with visible provenance and recoverable changes**. A large catalog alone is easy to copy. A reliable install, update, and recovery experience across resource types is harder to reproduce.

This is a product hypothesis. Repository popularity does not establish which feature caused growth. These are qualitative comparators, not an exhaustive ranking. No historical growth series or private conversion analytics was available.

## Upstream comparisons

| Repository | Observed distinction | Lesson for Aidentity | Tradeoff |
|---|---|---|---|
| [obra/superpowers](https://github.com/obra/superpowers) | A coherent development methodology built from composable skills, automatic triggering, and installation instructions for individual harnesses. | Give a selected setup an understandable workflow and an obvious first task. | Strong process opinions can be excessive for small tasks. Make workflow choice visible. |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | A focused CLI with discover, add, use, list, check, update, and remove paths, linked to skills.sh. | Make installation and continued maintenance as understandable as discovery. | Aidentity needs a distinct value beyond another skill installer. |
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | Coordinates skills, agents, hooks, rules, memory, and scanning. Documents a support matrix and capability-limited adapters. The old Everything Claude Code URL redirects here. | Show compatibility by capability. A copied Markdown file does not demonstrate lifecycle-hook support. | This already occupies much of the proposed “everything for agents” position. Breadth is insufficient differentiation. |
| [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) | Specialists have roles, deliverables, and organized divisions. The README now recommends a desktop app with install and update paths. | Role and task language reduces taxonomy work for users. An app alone is already a competitive feature. | Too many personas can make selection harder. Start with a few well-tested setups. |
| [github/spec-kit](https://github.com/github/spec-kit) | Process selection, templates, integrations, extensions, workflows, and artifact inventory. | Preserve plans and evidence as files people and agents can inspect. | Do not impose a large process on every task. |
| [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) | Demonstrates explore, propose, apply, and archive with plain Markdown requirements and scenarios. Documents project-local and cross-repository state. | Show a complete before-and-after use case and durable state. | Avoid creating a competing specification engine inside the catalog app. |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | Category-led discovery paired with an actionable integration entry point and a contribution path. | Every discovery surface needs a useful next action and author credit. | Integration claims depend on authentication, permissions, and a separate service. |
| [agentsmd/agents.md](https://github.com/agentsmd/agents.md) | A predictable project instruction file with a small example. | Reuse AGENTS.md as the project context entry point. Preserve owner edits and nested precedence. | Agent support and precedence differ, so compatibility must be explicit. |
| [agentskills/agentskills](https://github.com/agentskills/agentskills) | An open SKILL.md format with scripts, references, assets, and progressive disclosure. | Keep the native format. Load full instructions only when relevant. | Aidentity should add discovery and lifecycle value without inventing a competing skill format. |
| [open-gsd/gsd-pi](https://github.com/open-gsd/gsd-pi) | Local project state under `.gsd/`, milestone/task tracking, verification, worktree-aware Git automation, and a terminal-first runtime. | Make state and recovery observable. Integrate workflow runtimes rather than building another one initially. | The first GSD URL and gsd-2 are archived/moved; old links are poor evidence of current support. |

Primary source reading links: [Superpowers README](https://raw.githubusercontent.com/obra/superpowers/main/README.md), [Skills CLI README](https://raw.githubusercontent.com/vercel-labs/skills/main/README.md), [ECC README](https://raw.githubusercontent.com/affaan-m/ECC/main/README.md), [Agency README](https://raw.githubusercontent.com/msitarzewski/agency-agents/main/README.md), [Spec Kit README](https://raw.githubusercontent.com/github/spec-kit/main/README.md), [OpenSpec README](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/README.md), [Composio README](https://raw.githubusercontent.com/ComposioHQ/awesome-claude-skills/master/README.md), [AGENTS.md README](https://raw.githubusercontent.com/agentsmd/agents.md/main/README.md), [Agent Skills README](https://raw.githubusercontent.com/agentskills/agentskills/main/README.md), [GSD Pi README](https://raw.githubusercontent.com/open-gsd/gsd-pi/main/README.md).

Status evidence: [original GSD archived repository](https://github.com/gsd-build/get-shit-done), [GSD 2 relocation notice](https://raw.githubusercontent.com/gsd-build/gsd-2/main/README.md). Features above describe what maintainers document, not independently verified runtime behavior. No upstream content was imported or globally installed.

## What appears reusable

1. **A clear first result.** A methodology, an install, a specialist, or a saved proposal is easier to demonstrate than a catalog count.
2. **Native distribution.** Meet people inside their existing agent and retain readable local files.
3. **A maintenance loop.** Updates, removal, history, and recovery give users a reason to return after discovery.
4. **Visible proof.** Real examples and precise compatibility beat broad assurances.
5. **A contribution unit.** A small, attributable resource or integration is easier to review than another large import.

These are interpretations of the documented designs. They are not measured explanations for star growth.

## Local audit before changes

| Surface | Evidence | Consequence |
|---|---|---|
| Registry | `registry/skills.json`: 534 skills, 31 sources at inspection. README still says 526 and 25. | Public claims drift from generated data. |
| Unified catalog | `scripts/build-catalog.js` already generates 626 entries in eight types. | Reuse this pipeline. Avoid a second inventory. |
| Identity | Nine repeated ID groups, including seven agent names, `rule/coding-style`, and `template/AGENTS`. | Resource selection by ID is ambiguous. Use full relative paths for nested resources. |
| Coverage | `memory` exists in the schema but is not collected. Standalone scripts and bundles are absent. `hooks/README.md` is treated as a hook. | “Everything in one place” is not yet accurate. Add deliberate coverage and skip documentation as executable resources. |
| Metadata | 44 entries have empty descriptions. Non-skill discovery assigns local MIT provenance indiscriminately. | Extract factual titles when needed; imported entries need explicit provenance review. |
| Schema | Catalog schema requires a string path, although 19 index-only skills have null paths. | The schema contradicts the legal pointer contract. |
| CLI | `search`, `info`, and `list` read skills only. `setup` separately knows rules, agents, commands, and hooks. | Add a unified read-only resource path before changing install semantics. |
| App | `site/build.js` publishes `catalog.json`, but most user-facing flows operate on skills or roles. | The metadata foundation can ship without redesigning every page. |
| Packaging | npm `files` excludes scripts, memory, and templates. | A new discovery feature needs its referenced first-party files included in the package. |
| Contribution | CONTRIBUTING tells people to edit generated skills.json and describes bundle paths that do not exist. | Fix the source workflow before seeking more contributors. |
| Trust wording | README says all skills are safe/security-verified; a pattern scanner and stored hashes cannot guarantee safety or outcomes. | Explain exactly what checks establish and show upstream/license separately. |
| Baseline gate | `bash scripts/check-all.sh` exits at “registry/skills.json is stale.” Build scripts include the current date in generated files. | Record this pre-existing failure and regenerate via scripts; do not hand-edit generated output. |

## Positioning alternatives

| Approach | Benefit | Cost | Decision |
|---|---|---|---|
| Larger verified directory | Fits the current architecture and expands search coverage. | Weak return usage and a crowded category. | Keep as infrastructure. |
| Opinionated agent development framework | Easy workflow demonstration. | Direct competition with mature methodologies and conflicting process instructions. | Integrate these frameworks selectively. |
| Portable agent setup manager | Connects discovery, review, install, update, and recovery across resource types. | Requires careful adapters and ownership tracking. | Recommended product direction. |

## What needs user evidence

- Whether multi-agent developers feel enough repeated setup pain to retain a manager.
- Which two or three task setups people actually complete and reuse.
- Whether users want a desktop app before a local web companion.
- Current traffic, npm adoption, repeat usage, acquisition sources, maintenance capacity, and budget. These are unknown, not zero.
- A before/after task benchmark for any quality, speed, or token-saving claim.
