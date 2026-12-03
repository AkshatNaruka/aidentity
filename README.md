<div align="center">

<h1>Aidentity</h1>
<p><strong>Check any AI skill before you install it.</strong><br>A-F grade, 7-gate security scan, exact token cost. One command. Free and open.</p>

<a href="https://akshatnaruka.github.io/aidentity/">Browse the web app</a> ·
<a href="https://akshatnaruka.github.io/aidentity/powers/">Task guides</a> ·
<a href="docs/resources.md">Resource discovery</a> ·
<a href="CONTRIBUTING.md">Contribute</a> ·
<a href="docs/superpowers/specs/2026-11-28-portable-agent-library-design.md">Roadmap</a>

<p>
<a href="https://www.npmjs.com/package/aidentity"><img src="https://img.shields.io/npm/v/aidentity?style=flat-square" alt="npm version"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/code-MIT-2c6243?style=flat-square" alt="Code license: MIT"></a>
<a href="registry/sources.json"><img src="https://img.shields.io/badge/sources-attributed-b0341d?style=flat-square" alt="Source attribution"></a>
</p>
</div>

Check any AI skill before you install it. Aidentity brings skills, agents, instructions, scripts, and tools into one library with visible source and license metadata. Choose a task guide, inspect its resources, and preview a role setup for your agent. Save a small selection in the web app and share it by link or export public resource IDs.

Start with a task or a small setup. Full skill instructions load when needed, so the library does not need to become your agent's entire context.

## Check any skill first

```bash
npx aidentity check ./path/to/SKILL.md
```

No install, no account, no network, no writes. It reads the file and prints a
12-signal grade (A-F), which signals are missing, the always-loaded and
on-activation token cost, and the declared license. Add `--json` for a machine
report, `--markdown` for a README badge snippet, or `--svg > badge.svg` to save
one. A local file is always labelled **not scanned** — a structural grade is not
a security verdict.

```bash
npx aidentity check supabase/supabase-postgres-best-practices   # any indexed skill
```

## Start with a task

- **Fix a bug:** reproduce, diagnose, make a focused change, then verify it.
- **Review a change:** set the diff boundary and report concrete findings.
- **Understand a project:** map the code and produce a first reviewable task.

These [powers](powers/README.md) are guided workflows composed from existing resources. They include acceptance checks. They do not launch agents or guarantee an outcome.

Try the [reproducible first-task example](examples/first-task/README.md):

```bash
node examples/first-task/run-trial.js
```

The example records a failing assertion before a focused repair and passing assertions afterward in a temporary fixture. It is a scoped demonstration, not an agent benchmark.

<p><img src="docs/assets/home.png" alt="Aidentity homepage with task guides and actual catalog resources" width="100%"></p>

## Try a setup

Preview a software-engineering setup for Claude Code before writing files:

```bash
npx aidentity setup software-engineer --agent claude --dry-run
```

Inspect the proposed resources, then apply by omitting `--dry-run`. Existing files and agent capabilities affect what can be installed. Review the plan and the [hook instructions](hooks/README.md) before enabling executable behavior.

For a single skill:

```bash
npx aidentity search "systematic-debugging"
npx aidentity info obra-superpowers/systematic-debugging
npx aidentity add obra-superpowers/systematic-debugging --agent claude --dry-run
```

The current skill installer recognizes Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and GitHub Copilot targets. That establishes supported file destinations. Rules, subagents, commands, hooks, and MCP configuration have different support across clients; do not assume feature parity.

## Search the whole library

The new resource commands below run from this checkout. They will be available through `npx aidentity` after a release containing them is published.

```bash
git clone https://github.com/AkshatNaruka/aidentity.git
cd aidentity

# One query across resource types
node cli/index.js resources debugging

# Browse project instructions, scripts, or memory templates
node cli/index.js resources --type template
node cli/index.js resources --type script
node cli/index.js resources --type memory

# Inspect an exact resource, including source and license
node cli/index.js resource template/expo/AGENTS
node cli/index.js resource bundle/starter-10 --json

# Get all matching metadata for your agent or another tool
node cli/index.js resources "code review" --json
node cli/index.js powers
node cli/index.js power fix-a-bug --json
```

These commands read metadata. Generic resource discovery does not install files or execute scripts. Existing `search`, `info`, and `add` remain skill-specific.

## Choose what you need

| Resource | Purpose | Source |
|---|---|---|
| Skills | Task instructions, with optional scripts and references | [Skill registry](registry/skills.json) |
| Quality grades | Twelve structural signals per skill, A–F, plus context cost | [Leaderboard](https://akshatnaruka.github.io/aidentity/leaderboard/) · [Scorer](scripts/lib/quality.js) |
| Bundles | Curated skill collections | [Bundles](bundles/bundles.json) |
| Powers | Guided workflows and acceptance checks | [Task guides](powers/README.md) |
| Role setups | Selected skills, rules, agents, commands, and hooks | [Role definitions](roles/roles.json) |
| Agents | Specialist instructions | [Agents](agents/) |
| Rules and AGENTS.md templates | Project and stack conventions | [Rules](rules/) · [Templates](templates/) |
| Commands and prompts | Reusable entry points | [Commands](commands/) · [Prompts](prompts/) |
| Hooks | Client-specific lifecycle scripts | [Hooks and support notes](hooks/README.md) |
| Memory template | Decisions, constraints, and open questions | [Project memory](memory/PROJECT_MEMORY.md) |
| Standalone scripts | Curated repository maintenance automation | [Resource metadata](registry/resources.json) |
| Tools and MCP | External tool references and configuration | [Tool catalog](tools/README.md) |
| MCP server | Client setup, launcher, and protocol behavior | [MCP server](docs/mcp.md) |

The generated [unified catalog](registry/catalog.json) records current counts and typed IDs. Nested resources have scoped IDs, such as `rule/python/coding-style`, so similarly named files stay distinct. Coverage is deliberate: not every reference file, imported prompt, or script in the repository is listed.

## Quality grades and context cost

Catalog size is not a quality signal, and install counts are gameable. Seven different repositories named `superpowers`, several with fewer than 35 GitHub stars, captured roughly one in five weekly installs in late 2026. So every hosted skill also carries two measurements you can check yourself.

**Grade.** Twelve yes/no structural checks on the file: a valid name that matches its directory, a description of at least 120 characters, trigger language that says when to use it, step-by-step instructions, examples, a verification method, failure modes, a body within a 6,000-token budget, progressive disclosure, and a declared license. Eleven or twelve out of twelve is A, ten is B, eight or nine is C, six or seven is D, five or below is F. The current distribution is 79 A, 162 B, 175 C, 70 D, and 45 F. Nothing here is a model's opinion: [`scripts/lib/quality.js`](scripts/lib/quality.js) is the whole implementation, so the same bytes always produce the same grade.

**Context cost.** An agent preloads only the name and description (`always_tokens`) and pays for the rest when the skill activates (`body_tokens`). The median skill is 2,173 tokens in total. A twenty-skill install can cost tens of thousands of tokens before you type anything, which is why the leaderboard sorts A-grade skills by cheapest first instead of by popularity.

```bash
npx aidentity info <skill-id>     # grade, missing signals, always/on-use tokens
```

Index-only entries carry no grade and no context cost. We never scored bytes we never had.

If you publish a skill, the badge is a static SVG on this origin — no JavaScript, no tracking:

```bash
npx aidentity badge <skill-id> --markdown
```

```markdown
[![Aidentity: A · 2.1k tokens](https://akshatnaruka.github.io/aidentity/badge/<skill-id>.svg)](https://akshatnaruka.github.io/aidentity/skills/<skill-id>/)
```

[Leaderboard](https://akshatnaruka.github.io/aidentity/leaderboard/) · [Badges](https://akshatnaruka.github.io/aidentity/badges/) · [State of Agent Skills report](docs/state-of-agent-skills.md)

## Lockfile and CI

Project-level `aidentity add` writes a deterministic, timestamp-free `skills.lock` at the repo root alongside `.aidentity/installed.json`. Commit `skills.lock` so teammates and CI verify the exact bytes, security status, quality grades, and token budget:

```bash
npx aidentity lock --budget 20000 --min-grade C   # adopt existing installs + set policy
npx aidentity sync                                 # reproduce locked skills on a fresh clone
npx aidentity ci                                   # exit 1 on drift, unverified skill, grade or budget violation
npx aidentity ci --markdown                        # GitHub job summary / PR comment table
```

Add the composite action to any repository (no Marketplace publish required):

```yaml
- uses: AkshatNaruka/aidentity/.github/actions/aidentity-ci@main
  with:
    budget: "20000"
    min-grade: "C"
```

## Benchmark harness

Quality grades check structure; `aidentity bench` measures whether a skill actually lifts pass rate on reproducible 12-task suites in [`bench/`](bench/README.md) versus a no-skill baseline:

```bash
npx aidentity bench --list
npx aidentity bench supabase/supabase-postgres-best-practices --dry-run
npx aidentity bench supabase/supabase-postgres-best-practices --agent-cmd "claude -p" --out bench-result.json
```

Each task runs in an isolated temporary directory and scores `pass_rate`, `delta_vs_baseline`, and token cost per percentage point of lift.

## Understand the checks

Every skill belongs to its author. Aidentity keeps upstream attribution and licenses, and represents restricted sources as links with no hosted instruction path or install command.

Different checks establish different facts:

- **Source checks** record whether an upstream repository was reachable on a stated date.
- **License checks** enforce the repository's recorded redistribution policy.
- **Static scans** look for defined patterns and record SHA-256 digests. They do not guarantee safety, model compliance, or successful task execution.
- **Quality grades** measure whether a skill is structurally complete and how many tokens it costs. They are not a benchmark of whether the skill produces a correct result.
- **Runtime tests** establish only the behavior and environment actually tested.

Use `npx aidentity audit` to inspect the recorded scan report. Read instructions before installing. Unreviewed imported agents are reference-only in the unified catalog until their provenance is documented. See [source records](registry/sources.json), [scan results](registry/security.json), and [third-party notices](THIRD_PARTY_NOTICES.md).

## Use it from an agent

Start with [llms.txt](https://akshatnaruka.github.io/aidentity/llms.txt) or the canonical registry descriptor at [.well-known/aidentity.json](https://akshatnaruka.github.io/aidentity/.well-known/aidentity.json). The site also publishes [catalog.json](https://akshatnaruka.github.io/aidentity/catalog.json), [search.json](https://akshatnaruka.github.io/aidentity/search.json), and [agent.json](https://akshatnaruka.github.io/aidentity/agent.json).

```bash
node cli/mcp.js
```

The MCP server exposes read-only `requires_skill` (pick minimal verified skills under a token budget), `attest` (verify grade, SHA-256 hash, lockfile match, and local drift), `search_resources`, `get_resource`, `list_powers`, and `get_power` tools alongside existing skill and role tools. The website, CLI, and MCP use the same catalog and task definitions. Inspect each tool’s write/dry-run behavior before invoking installation; new tools require a release containing them or a local checkout.

To wire the server into Claude Code, Cursor, Codex, Gemini CLI, Antigravity, opencode, or Pi, run `npx aidentity mcp install` (or `npx aidentity mcp --install`) and then `npx aidentity mcp doctor`. The install writes one stable launcher outside any checkout and points each client at it; the doctor replays a real session against every client's own command. See [docs/mcp.md](docs/mcp.md).

## Local manager

The local skill manager is available as a desktop app or browser UI:

```bash
npx aidentity app
npx aidentity app --web
```

It reads the package registry, shows installed skills and context estimates, and supports local setup and skill management. The CLI records skill ownership and content hashes in `.aidentity/installed.json`; `installed`, `update`, `remove`, and `doctor` inspect and manage that state. The server binds to `127.0.0.1`. Agent/provider behavior and external tools have their own permissions and data handling.

[App and CLI instructions](https://akshatnaruka.github.io/aidentity/download/) include the existing macOS release. The website's saved selections contain public IDs and are separate from the local installed manifest.

## Where the product is going

The direction is a portable agent setup manager built on this registry:

1. Reliable discovery with unique IDs and explicit provenance.
2. Small **powers**: three guided task workflows that reference existing resources and acceptance checks, now implemented.
3. Skill install, preview, update, removal and ownership tracking now exist in the CLI and local manager; automatic restore remains planned.
4. A web library with search, source details, saved selections, task guides, and setup previews, now implemented. The local manager handles supported skill/project writes separately from this public website.

Automatic rollback and a unified lifecycle across every resource format remain planned. Saved web selections are public resource lists, not installed project state. The [research report](docs/research/2026-11-28-agent-ecosystem.md) compares Superpowers, Vercel Skills, ECC, Agency Agents, Spec Kit, OpenSpec, and related standards. The [product and growth roadmap](docs/superpowers/specs/2026-11-28-portable-agent-library-design.md) explains the choices and acceptance criteria.

## Develop and contribute

Node.js 18 or later. No package dependencies are required for the builders or CLI.

```bash
node scripts/build-registry.js
node scripts/build-catalog.js
bash scripts/check-all.sh
node site/build.js
node site/serve.js
```

The preview runs at `http://localhost:4173`. Generated files are views of source files and metadata. Do not edit `registry/skills.json`, `registry/catalog.json`, scan reports, or generated notices by hand.

See [CONTRIBUTING.md](CONTRIBUTING.md) for a hosted skill or an index-only pointer. Submit one skill per PR. A reproducible failed task is useful too: use the [use-case report form](https://github.com/AkshatNaruka/aidentity/issues/new?template=use-case.yml).

## Support and license

Support maintenance through [Buy Me a Coffee](https://buymeacoffee.com/narukaakshat) or [PayPal](https://paypal.me/AkshatNaruka007). No new paid tier is assumed by the roadmap.

- Code: [MIT](LICENSE).
- Registry data: [CC0 1.0](LICENSE-DATA).
- Original writing in `docs/` and `bundles/`: CC BY 4.0.
- Vendored resources: their preserved upstream licenses.

Source and license details travel with the resource. A listing is not an endorsement of every instruction it contains.
