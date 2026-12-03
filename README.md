<div align="center">

<h1>Aidentity</h1>

<p><strong>Check any AI skill before you install it.</strong><br>
A-F grade · 7-gate security scan · exact token cost. 572 skills, one command. Free and open.</p>

<p>
<a href="https://www.npmjs.com/package/aidentity"><img src="https://img.shields.io/npm/v/aidentity?style=flat-square" alt="npm version"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/code-MIT-2c6243?style=flat-square" alt="Code license: MIT"></a>
<a href="registry/security.json"><img src="https://img.shields.io/badge/static%20scan-531%2F531%20passing-2c6243?style=flat-square" alt="531 of 531 hosted skills pass the static scan"></a>
</p>

</div>

<p align="center"><img src="docs/assets/check-demo.svg" alt="Real output of npx aidentity check: grade B (10/12), missing verification and edge_cases, 217 always + 591 on use = 808 tokens, license MIT, scan verified, sha256 prefix" width="100%"></p>

*The image above is generated from the actual command output, not a mockup. See [scripts/build-check-demo.js](scripts/build-check-demo.js).*

## One command

```bash
npx aidentity check ./path/to/SKILL.md
```

No install. No account. No network. No writes. About 10 seconds. It reads the
file and tells you four things:

```
name                supabase-postgres-best-practices
grade               B  (10/12)
missing             verification, edge_cases
context             217 always + 591 on use = 808 tokens
license             MIT
scan                verified
```

A local file is always labelled **not scanned** — a structural grade is not a
security verdict. `--json` gives a machine-readable report, `--markdown` gives a
README badge snippet, and `--svg > badge.svg` saves a badge you can commit next
to your own skill.

```bash
npx aidentity check supabase/supabase-postgres-best-practices   # any indexed skill
```

## What you get

| | |
|---|---|
| **Grade** | 12 structural signals, A-F, computed from the file bytes. No model opinion, no install counts. [Leaderboard](https://akshatnaruka.github.io/aidentity/leaderboard/) · [scorer](scripts/lib/quality.js) |
| **Scan** | 7 gates, SHA-256 digest per skill, 0 critical findings across 531 hosted skills and 2,607 files. [security.json](registry/security.json) |
| **Cost** | Always-loaded metadata vs on-activation body, in tokens. Median 2,173. `npx aidentity info <id>` shows both. |
| **Proof** | `skills.lock` and `aidentity ci` fail a PR on drift, a lost verification, an over-budget install, or a grade below your floor. |

## The problem

There are roughly 1.9 million public agent skills. The mean quality score is
6.2 out of 12 (SkillsBench, 47,150 skills), and 36.8% of audited skills have at
least one security flaw (Snyk ToxicSkills, 3,984 skills). Install counts are
gamed: seven different repositories named `superpowers`, several with fewer
than 35 GitHub stars, captured roughly one in five weekly installs in late
2026. Popularity stopped being a trust signal.

So we measure instead of counting. **Only 23.2% of the skills we scanned
declare a license.** 49.2% do not tell the agent how to verify its result. You
can re-run every number below yourself.

## Measured

Generated from our deterministic scan of **572** indexed skills (**531**
hosted and scored, **41** index-only pointers) across **37** upstream sources.
See the [State of Agent Skills](docs/state-of-agent-skills.md) report and
regenerate it with `node scripts/build-state-report.js`.

| Metric | Value |
|---|---:|
| Hosted skills statically scanned | 531 / 531 (100%) |
| Files scanned | 2,607 |
| Critical static scan findings | 0 |
| Mean structural quality score | 8.84 / 12 |
| Median total context cost | 2,173 tokens |
| Grade distribution | 79 A · 162 B · 175 C · 70 D · 45 F |
| Skills declaring a license | 23.2% |
| Skills telling the agent how to verify | 50.8% |
| Near-duplicate clusters detected | 4 |

Grades: 11–12 = A, 10 = B, 8–9 = C, 6–7 = D, 0–5 = F. The twelve signals are
a valid name matching its directory, a description of at least 120 characters,
trigger language, steps, examples, a verification method, failure modes, a
6,000-token body budget, progressive disclosure, and a declared license. The
whole implementation is [scripts/lib/quality.js](scripts/lib/quality.js).

### What we don't claim

These are part of the product, not fine print.

- A passing static scan is not a runtime safety guarantee, a model-compliance
  guarantee, or a task-quality guarantee.
- A quality grade is structural. It is not a benchmark of whether a skill
  produces a correct result. For that, see [`aidentity bench`](#benchmark-harness).
- Index-only entries were never scanned. They carry no grade, no context cost,
  and no install command. We never scored bytes we never had.
- Generic resource discovery does not install files or execute scripts.
- Rules, subagents, commands, hooks, and MCP configuration have different
  support across clients; do not assume feature parity.
- Guided task workflows do not launch agents or guarantee an outcome.
- Saved web selections are public resource lists, not installed project state.

## Try it

Run the one command at the top. That's it — you don't have to install anything
to find out whether your own `SKILL.md` is well formed and what it costs.

When you want the full CLI:

```bash
npx aidentity search "postgres migrations"
npx aidentity info supabase/supabase-postgres-best-practices
npx aidentity add supabase/supabase-postgres-best-practices --agent claude --dry-run
```

Supported targets: Claude Code, Cursor, Codex, Gemini CLI, OpenCode, GitHub
Copilot. The skill lands in the agent's skills directory. Existing files and
agent capabilities affect what can be installed; review the [hook
instructions](hooks/README.md) before enabling executable behaviour.

## No catch

MIT code · [CC0 data](LICENSE-DATA) · no tracking · no analytics · no account ·
no runtime network · 37 attributed upstream sources · maintained by
[Akshat Naruka](https://github.com/AkshatNaruka). Every skill belongs to its
author. A listing is not an endorsement of every instruction it contains.

---

## Reference

Everything below is depth, not the pitch. Start above.

### Positioning

The canonical one-liner, subline, proof points and caveats live in
[POSITIONING.md](POSITIONING.md). Every public surface reads or copies them and
`tests/positioning.test.js` fails on drift.

### Start with a task, or a setup

- **Fix a bug:** reproduce, diagnose, make a focused change, then verify it.
- **Review a change:** set the diff boundary and report concrete findings.
- **Understand a project:** map the code and produce a first reviewable task.

These [powers](powers/README.md) are guided workflows composed from existing
resources. They include acceptance checks. They do not launch agents or
guarantee an outcome.

Try the [reproducible first-task example](examples/first-task/README.md):

```bash
node examples/first-task/run-trial.js
```

The example records a failing assertion before a focused repair and passing
assertions afterward in a temporary fixture. It is a scoped demonstration, not
an agent benchmark.

Preview a software-engineering setup for Claude Code before writing files:

```bash
npx aidentity setup software-engineer --agent claude --dry-run
```

### Search the whole library

The resource commands below run from this checkout. They will be available
through `npx aidentity` after a release containing them is published.

```bash
git clone https://github.com/AkshatNaruka/aidentity.git
cd aidentity

node cli/index.js resources debugging          # one query across resource types
node cli/index.js resources --type template   # project instructions, scripts, memory
node cli/index.js resource template/expo/AGENTS
node cli/index.js resources "code review" --json
node cli/index.js powers
node cli/index.js power fix-a-bug --json
```

These commands read metadata. Generic resource discovery does not install
files or execute scripts. Existing `search`, `info`, and `add` remain
skill-specific.

### Choose what you need

| Resource | Purpose | Source |
|---|---|---|
| Skills | Task instructions, with optional scripts and references | [Skill registry](registry/skills.json) |
| Quality grades | Twelve structural signals per skill, A-F, plus context cost | [Leaderboard](https://akshatnaruka.github.io/aidentity/leaderboard/) |
| Badges | Static SVG per hosted skill | [Badges](https://akshatnaruka.github.io/aidentity/badges/) |
| Bundles | Curated skill collections | [Bundles](bundles/bundles.json) |
| Powers | Guided workflows and acceptance checks | [Task guides](powers/README.md) |
| Role setups | Selected skills, rules, agents, commands, and hooks | [Role definitions](roles/roles.json) |
| Agents | Specialist instructions | [Agents](agents/) |
| Rules and AGENTS.md templates | Project and stack conventions | [Rules](rules/) · [Templates](templates/) |
| Commands and prompts | Reusable entry points | [Commands](commands/) · [Prompts](prompts/) |
| Hooks | Client-specific lifecycle scripts | [Hooks](hooks/README.md) |
| Memory template | Decisions, constraints, and open questions | [Project memory](memory/PROJECT_MEMORY.md) |
| Standalone scripts | Curated repository maintenance automation | [Resource metadata](registry/resources.json) |
| Tools and MCP | External tool references and configuration | [Tool catalog](tools/README.md) |

The generated [unified catalog](registry/catalog.json) records current counts
and typed IDs. Nested resources have scoped IDs such as
`rule/python/coding-style`, so similarly named files stay distinct. Coverage is
deliberate: not every reference file, imported prompt, or script in the
repository is listed.

### Understand the checks

Every skill belongs to its author. Aidentity keeps upstream attribution and
licenses, and represents restricted sources as links with no hosted instruction
path or install command.

Different checks establish different facts:

- **Source checks** record whether an upstream repository was reachable on a stated date.
- **License checks** enforce the repository's recorded redistribution policy.
- **Static scans** look for defined patterns and record SHA-256 digests. They do not guarantee safety, model compliance, or successful task execution.
- **Quality grades** measure whether a skill is structurally complete and how many tokens it costs. They are not a benchmark of whether the skill produces a correct result.
- **Runtime tests** establish only the behavior and environment actually tested.

Use `npx aidentity audit` to inspect the recorded scan report. Read
instructions before installing. Unreviewed imported agents are reference-only
in the unified catalog until their provenance is documented. See [source
records](registry/sources.json), [scan results](registry/security.json), and
[third-party notices](THIRD_PARTY_NOTICES.md).

### Lockfile and CI

Project-level `aidentity add` writes a deterministic, timestamp-free
`skills.lock` at the repo root alongside `.aidentity/installed.json`. Commit
`skills.lock` so teammates and CI verify the exact bytes, security status,
quality grades, and token budget:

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

### Benchmark harness

Quality grades check structure; `aidentity bench` measures whether a skill
actually lifts pass rate on reproducible 12-task suites in
[`bench/`](bench/README.md) versus a no-skill baseline:

```bash
npx aidentity bench --list
npx aidentity bench supabase/supabase-postgres-best-practices --dry-run
npx aidentity bench supabase/supabase-postgres-best-practices --agent-cmd "claude -p" --out bench-result.json
```

Each task runs in an isolated temporary directory and scores `pass_rate`,
`delta_vs_baseline`, and token cost per percentage point of lift. Results are
directional and labelled as such.

### Use it from an agent

Start with [llms.txt](https://akshatnaruka.github.io/aidentity/llms.txt) or the
canonical registry descriptor at
[.well-known/aidentity.json](https://akshatnaruka.github.io/aidentity/.well-known/aidentity.json).
The site also publishes
[catalog.json](https://akshatnaruka.github.io/aidentity/catalog.json),
[search.json](https://akshatnaruka.github.io/aidentity/search.json), and
[agent.json](https://akshatnaruka.github.io/aidentity/agent.json).

```bash
node cli/mcp.js
```

The MCP server exposes read-only `requires_skill` (pick minimal verified skills
under a token budget), `attest` (verify grade, SHA-256 hash, lockfile match,
and local drift), `search_resources`, `get_resource`, `list_powers`, and
`get_power` tools alongside existing skill and role tools. The website, CLI,
and MCP use the same catalog and task definitions. Inspect each tool's
write/dry-run behaviour before invoking installation; new tools require a
release containing them or a local checkout.

To wire the server into Claude Code, Cursor, Codex, Gemini CLI, Antigravity,
opencode, or Pi, run `npx aidentity mcp install` (or
`npx aidentity mcp --install`) and then `npx aidentity mcp doctor`. The install
writes one stable launcher outside any checkout and points each client at it;
the doctor replays a real session against every client's own command. See
[docs/mcp.md](docs/mcp.md).

### Local manager

The local skill manager is available as a desktop app or browser UI:

```bash
npx aidentity app
npx aidentity app --web
```

It reads the package registry, shows installed skills and context estimates,
and supports local setup and skill management. The CLI records skill ownership
and content hashes in `.aidentity/installed.json`; `installed`, `update`,
`remove`, and `doctor` inspect and manage that state. The server binds to
`127.0.0.1`. Agent/provider behaviour and external tools have their own
permissions and data handling.

[App and CLI instructions](https://akshatnaruka.github.io/aidentity/download/)
include the existing macOS release. The website's saved selections contain
public IDs and are separate from the local installed manifest.

### Where the product is going

The direction is a portable agent setup manager built on this registry:

1. Reliable discovery with unique IDs and explicit provenance.
2. Small **powers**: three guided task workflows that reference existing resources and acceptance checks, now implemented.
3. Skill install, preview, update, removal and ownership tracking now exist in the CLI and local manager; automatic restore remains planned.
4. A web library with search, source details, saved selections, task guides, and setup previews, now implemented. The local manager handles supported skill/project writes separately from this public website.

Automatic rollback and a unified lifecycle across every resource format remain
planned. Saved web selections are public resource lists, not installed project
state. The [research
report](docs/research/2026-11-28-agent-ecosystem.md) compares Superpowers,
Vercel Skills, ECC, Agency Agents, Spec Kit, OpenSpec, and related standards.
The [product and growth
roadmap](docs/superpowers/specs/2026-11-28-portable-agent-library-design.md)
explains the choices and acceptance criteria. The approved
[conversion redesign](docs/superpowers/specs/2026-12-03-conversion-redesign-design.md)
explains the positioning above.

### Develop and contribute

Node.js 18 or later. No package dependencies are required for the builders or CLI.

```bash
node scripts/build-registry.js
node scripts/build-catalog.js
node scripts/build-check-demo.js
bash scripts/check-all.sh
node site/build.js
node site/serve.js
```

The preview runs at `http://localhost:4173`. Generated files are views of
source files and metadata. Do not edit `registry/skills.json`,
`registry/catalog.json`, scan reports, or generated notices by hand.

See [CONTRIBUTING.md](CONTRIBUTING.md) for a hosted skill or an index-only
pointer. Submit one skill per PR. A reproducible failed task is useful too: use
the [use-case report
form](https://github.com/AkshatNaruka/aidentity/issues/new?template=use-case.yml).

### Support and license

Support maintenance through [Buy Me a
Coffee](https://buymeacoffee.com/narukaakshat) or
[PayPal](https://paypal.me/AkshatNaruka007). No new paid tier is assumed by the
roadmap.

- Code: [MIT](LICENSE).
- Registry data: [CC0 1.0](LICENSE-DATA).
- Original writing in `docs/` and `bundles/`: CC BY 4.0.
- Vendored resources: their preserved upstream licenses.

Source and license details travel with the resource.
