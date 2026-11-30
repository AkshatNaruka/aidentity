# Portable agent library: product design and growth roadmap

Status: research-backed working design. Follow-up web delivery now implements read-only library search, native resource details, saved/shareable selections, three guided powers, setup previews, and CLI/MCP parity. This advances the read-only portion of the app before the local lifecycle engine; the connected install/update/restore experience and human adoption trials are still outstanding.

Original delivery scope: The user authorized planning and proceeding on 2026-11-28. Only milestone 1 is the implementation scope of this initial delivery. Later milestones have explicit acceptance criteria and are not represented as shipped.

Research: [ecosystem comparisons and local audit](../../research/2026-11-28-agent-ecosystem.md). Positioning: [product context](../../../.agents/product-marketing.md).

## Product promise

Find the resources for your task, inspect the setup, and keep it working across your agents. The library can be broad; the first screen and first setup should be small.

Initial user: a developer using multiple coding agents in existing projects. The current web app, CLI, and MCP remain the entry points. A local companion enables filesystem operations later; the public static site cannot inspect local projects or truthfully claim to have installed files.

## Simple interaction model

The eventual primary app has three destinations:

- **Discover:** one search across resource types and a few task setups. Filters appear when useful.
- **My setup:** selected project and agent, installed resources, pending changes, and update or restore actions.
- **Sources:** provenance, licenses, upstream changes, and verification evidence.

First-use sequence: choose a task, choose an agent and project, inspect the proposed changes, then apply. A terminal equivalent and an MCP equivalent use the same plan. Avoid account creation for local use. Do not show 20 roles, many filters, and multiple install methods as equally prominent first actions.

Public pages remain browsable without JavaScript. Search adds keyboard access and shareable query state. New UI must cover loading, empty, unsupported, conflict, and offline states. Browser checks include keyboard use, 390px mobile width, and a real project setup review. Existing warm paper and rust brand tokens should be evaluated before replacing the visual system.

## Resource model

Retain native files and one generated inventory at `registry/catalog.json`. `registry/skills.json` stays a generated input for skill-specific consumers. Source data comes from resource files, `registry/sources.json`, bundles, roles, tools, and deliberate metadata for curated resources. Derived files must never be hand-edited.

| Resource | Role | Initial delivery |
|---|---|---|
| Skill | SKILL.md folder, optional scripts/references/assets | Reuse existing registry and installer |
| Agent | Specialist instructions | Discover and inspect |
| Rule / AGENTS.md template | Project instructions and conventions | Discover with unique scoped IDs |
| Prompt / command | Reusable input or agent command | Discover and inspect |
| Hook | Event-driven executable behavior | Discover; compatibility stays explicit |
| Script | Standalone first-party automation | Curated discovery, no execution |
| Memory template | Project context structure | Curated discovery, no private memory collection |
| Tool / MCP | External runtime integration | Link to existing configuration/reference |
| Bundle | Existing skill collection | Discover existing compositions |
| Power | Named task setup with a workflow and acceptance check | Milestone 2; reference existing resources rather than copying them |

A resource ID is globally unique. Root IDs can remain stable; nested IDs include their directory, such as `rule/python/coding-style` and `template/expo/AGENTS`. Index-only resources have `path: null`, `install: null`, and an upstream URL. Missing rights evidence must never become an implicit MIT assertion.

Every future power contains: ID, factual task description, source/license, supported capabilities, resource references, ordered workflow, required permissions/dependencies, context budget, and acceptance checks. “Fix a bug” is the pilot: reproduce, diagnose, fix, verify. It references an existing debugging skill, reviewer agent, applicable rule, and optional hook. A power does not replace SKILL.md or automatically enable an executable hook.

## Shared architecture

```mermaid
flowchart TD
    A[Resource files and source manifests] --> B[Registry and catalog builders]
    B --> C[Catalog with stable IDs and provenance]
    C --> D[Web discovery]
    C --> E[CLI and MCP discovery]
    C --> F[Power and role planner]
    F --> G[Preview plan with target capabilities]
    G --> H[Local apply engine]
    H --> I[Managed manifest and snapshots]
    I --> G
```

The local apply engine is a later subsystem. It must be shared by the CLI and app before a GUI apply action ships. Use the existing setup planner where it provides the right contract. Do not maintain unrelated web, MCP, and CLI implementations of installation.

Compatibility is per capability: skill files, instruction files, agent definitions, commands, hook events, and MCP configuration. Distinguish native support, adapted support, and unsupported. A successful copy operation proves file placement only. Record a test date and evidence for advertised runtime compatibility.

## Trust and recovery requirements

- Before promotion or a new release, review the existing license files whose named holder differs from their source metadata, including `community-design`, `designspells`, and `shadcn`. The automated gate checks recorded policy and file presence, so its success does not resolve these provenance discrepancies.
- Display source, license, status, and the date/type of each check independently.
- Static scan results are signals. Source reachability is not a task-quality test. A stored SHA is not evidence that the current installed file was rehashed.
- Imported agent instructions without documented rights remain reference-only in the catalog until reviewed.
- Generic resource discovery does not execute scripts or install arbitrary files.
- Before unified apply, resolve paths under an explicit root, reject traversal and escaping symlinks, and never overwrite user-managed instructions.
- A later managed manifest records exact resource version/digest, file ownership, target, permissions, and snapshot location. Apply is previewable and idempotent; updates show diffs; uninstall removes only unchanged managed files. Modified files are preserved for review.
- A later local companion binds to loopback, validates origin, scopes project access, and has no remote privileged endpoint by default. Credentials stay in the relevant client, outside exported setups.

## Delivery sequence

Estimates below are planning ranges for one maintainer, not delivery commitments. Validate available weekly hours before scheduling.

| Milestone | Working result | Dependencies | Acceptance |
|---|---|---|---|
| 1. Reliable resource discovery | Unique IDs, accurate pointers, curated scripts/memory and bundles, CLI resource search/detail, corrected README and contribution flow | Existing builders and CLI | Focused tests, repo gate, site build, package inspection pass; no changes to existing uncommitted MCP work |
| 2. Three useful powers | Bug fix, code review, and project onboarding represented as compositions with a task demo | M1 catalog IDs | References validate, conflicting workflows rejected or disclosed, one real task per power produces its documented evidence |
| 3. Recoverable local lifecycle | One plan/apply/update/remove/restore engine with managed ownership and capability adapters | M2 manifests | Temp-project integration tests cover conflicts, interruption, changed files, idempotency, path escapes, and restore; current-byte integrity is checked |
| 4. Simple app | Discover, My setup, Sources with a local companion for explicit project writes | M3 engine | Five target users complete a setup without maintainer intervention; desktop/mobile and keyboard checks pass; no CLI/app data drift |
| 5. Retention and launch | Tested examples, measured setup funnel, contribution loop, and regular release notes | M3/M4 proof | Public artifacts match current release; adoption and repeat-use evidence guides the next investment |

### Milestone 1 implementation boundary

Add `aidentity resources [query] --type <type> --json` and `aidentity resource <id> --json`. Preserve existing skill search, install, role setup, recommendation, and MCP contracts. The catalog builder fixes duplicate IDs, excludes README files, handles null pointer paths, and makes no implied installation promise for non-skills. Curated script and memory entries come from reviewed metadata, not an unbounded scan of all machine files. Generated catalog output continues to be published by the existing site build.

### Milestone 2 power contract

Use a small versioned JSON schema and a separate composition source. Validate every referenced resource ID and supported capability. Show a compact task summary, a workflow, and an acceptance check before showing all constituent files. Avoid installing two competing development methodologies in one default power. Existing bundles stay valid; add an explicit migration/alias path if a bundle becomes a power.

### Milestone 3 lifecycle contract

Prototype against temporary projects first. Persist a plan ID and expected base hashes; recheck immediately before applying. Stage writes, retain snapshots, and report per-file outcomes. Merge AGENTS.md only inside a delimited Aidentity-owned block after review, preserving nested project precedence. Reject unknown adapters. Prove skill installation first, then instructions, then agent/command formats. Enable hooks or MCP server processes only where the capability matrix is tested and the user selected them.

### Milestone 4 app contract

Keep the public site as a fast read-only library. Add the local connected state to the same design system. A downloaded setup or copied command is labeled as such. Do not show “installed” until the local engine confirms writes. A native desktop wrapper becomes an option after validating the companion flow and update model; it must not fork business logic. If desktop-first becomes the user's priority, replace the shell choice while retaining the engine sequence.

## Growth plan

### Three bets

1. A real bug-fix setup demonstration turns a broad library into a concrete first result.
2. Trust and maintenance documentation earns repeat use from people who already have skills installed.
3. Small, credited contribution units encourage upstream authors and adapter maintainers to participate.

No tactic guarantees stars or GitHub Trending placement. Treat stars as an awareness signal, alongside actual setup completion and repeat use.

### Acquisition

Maintainer owns three reusable technical assets: a recorded clean-project setup, an honest capability matrix, and a guide to moving a setup between two agents. Each includes the exact release, sample project, commands, artifacts, and known limitations. Turn one tested example into a README demo, documentation page, and short launch draft.

Publish only after the corresponding behavior ships and passes checks. Prepare posts for GitHub releases, an appropriate Show HN submission, and relevant communities under their rules. Ask for task feedback. Avoid unsolicited messages, repetitive cross-posting, star exchanges, and automated promotional comments. Author outreach and publishing require a separate explicit instruction.

Search content should answer specific jobs: “review an agent setup before installing,” “share AGENTS.md across agents,” and “update agent skills without losing edits.” Create a page only when it has a working example and a distinct answer. Avoid hundreds of interchangeable SEO pages.

### Activation

The critical event is a completed first reviewed setup, followed by its documented task. Time from entry to that result is the primary usability measure. Initial research target: five users, all with the same published task, observed with consent. Target a median under five minutes for setup review/apply once M3 exists. This is a target, not measured performance. Log failure reasons and fix the most common obstacle before acquiring more traffic.

### Retention

Show meaningful upstream changes, installed drift, and a safe restore path. Start with a user-requested `check` command rather than background polling. A second successful use or reviewed update during the following week is stronger evidence than an npm download. Do not add a notification system until users ask for it.

### Referral and community

Let users export a scrubbed setup manifest with source credits and no project paths or secrets. Add a use-case report template now, then a power-submission template when its schema exists. Maintainer responds with a reproduction or a clear support boundary. Offer small starter tasks in the roadmap and tag real issues when filed. Documentation can target a two-working-day first response as an operating goal; do not advertise an unstaffed SLA.

### Sustainability

Keep the open-source local core useful without a subscription. Existing sponsorship can fund maintenance. Team policy, private catalogs, or managed synchronization are later pricing experiments, only after evidence of team demand. Revenue, CAC, retention, budget, and funding are unknown; no revenue forecast or paid acquisition allocation is justified today.

## First 90 days

| Window | Owner | Deliverable | Measure / decision |
|---|---|---|---|
| Weeks 1–2 | Maintainer | M1; fix claims and contribution paths; observe five users using current discovery/setup | Capture actual baseline completion and failure reasons |
| Weeks 3–4 | Maintainer | M2; publish one reproducible sample for each power | Continue only powers with completed real task evidence |
| Weeks 5–8 | Maintainer | M3; two tested agent adapters; a reviewable update/restore demo | No overwrite or restore failures in integration matrix; pilot users can repeat use |
| Weeks 9–12 | Maintainer | M4 pilot; improve the largest observed usability issue; prepare a release and contribution guide | At least four of five users complete unaided; otherwise fix before wider promotion |

This schedule assumes enough engineering capacity to deliver the dependencies. If capacity is lower, move dates rather than dropping the trust and recovery checks.

## Twelve-month direction

Quarter 1: prove developer setup and recovery. Quarter 2: deepen the two most-used adapters and maintain contributor documentation. Quarter 3: evaluate team/private catalog demand and additional roles. Quarter 4: choose desktop packaging, synchronization, or broader role support from repeated user requests. Do not staff, price, or market these as committed capabilities before demand and maintenance cost are known.

## Experiments and measurement

| Experiment | Signal | Stop or change condition |
|---|---|---|
| Task-led README vs catalog-led entry | Five observed users can explain the next action and complete it | Two or more cannot identify the first action: revise the entry before promoting |
| Portable setup promise | At least three of five pilot users use multiple agents and want repeat setup management | Few have this need: narrow to reliable setup in one primary agent |
| Power demos | Task completion, useful feedback, and repeat use | Views without task completion after ten observed attempts: improve workflow before more content |
| Shareable setup | Voluntary reuse by another project/user | No reuse in a four-week pilot: investigate value before adding social features |

Measure anonymous aggregate discovery where consent and infrastructure allow it, and opt-in local setup outcomes separately. Do not send project paths, resource contents, prompts, or memory to analytics. Cohort activation and repeat-use rates include only users whose observation window has ended. Unknown or pending is not failure.

Weekly scorecard: unique discovery visitors, first reviewed setups, completed sample tasks, seven-day repeat projects, conflicts/restores, contributor reports resolved, and stars as context. Keep npm counts separate because CI and repeated installs distort them. Start with manual pilot records; a telemetry service is not a prerequisite.

## Execution tools and capacity

| Work | Method / tool | Owner |
|---|---|---|
| Positioning and roadmap | Product-marketing and marketing-plan skills; public upstream research | Maintainer |
| Implementation | Existing Node builders, CLI, native node:test; TDD and verification skills | Maintainer |
| UI when reached | design-taste-frontend, existing static stack, browser verification and responsive checks | Maintainer |
| Source and license evidence | sources.json, source verifier, license gate, explicit imported-resource review | Maintainer / upstream contributor |
| Release and content | Tested command transcripts, real screenshots, release notes, owner-approved publication | Maintainer |

No new paid service, global skill install, upstream import, hosted sync, or external publication is part of the first milestone. The current dirty checkout is preserved, with changes kept local and reviewable.
