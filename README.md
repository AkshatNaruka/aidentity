<div align="center">

<h1>Aidentity</h1>

<p><strong>Find the right AI skill for your task.</strong><br>
Curated by task, graded A-F, one-command install. Free and open.</p>

<p>
<a href="https://www.npmjs.com/package/aidentity"><img src="https://img.shields.io/npm/v/aidentity?style=flat-square" alt="npm version"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/code-MIT-2c6243?style=flat-square" alt="Code license: MIT"></a>
<a href="registry/security.json"><img src="https://img.shields.io/badge/static%20scan-531%2F531%20passing-2c6243?style=flat-square" alt="531 of 531 hosted skills pass the static scan"></a>
</p>

</div>

Aidentity is an **online directory for AI agent skills**. You arrive with a job
— "I need research skills", "I need to review a diff", "I need to make a video"
— and leave with a short, comparable list of skills plus a one-command install.

**580 skills indexed · 531 hosted and graded · 686 resources · 39 attributed
sources.** Browse by task, role, agent or format. Every hosted listing shows a
quality grade, a static scan record, a SHA-256 digest, its licence and its exact
context cost in tokens.

Site: https://akshatnaruka.github.io/aidentity/

## Why this exists

Three things are invisible in most skill lists:

- **Cost.** A skill competes for the same context window as your code, logs, and instructions.
- **License.** A copy you cannot legally redistribute is not a resource.
- **Review.** A description is not evidence that the instructions are complete.

Aidentity makes all three visible, then publishes the data so you can check the claim.

## Try it

```console
$ npx aidentity recommend "review a Postgres migration"
bundle: Data & AI  data-ai
  ~7282 tokens installed
  install: npx aidentity add supabase/supabase-postgres-best-practices ...

supabase-postgres-best-practices       B  supabase/supabase-postgres-best-practices
  ~808 tokens · MIT
prisma-postgres-upgrade                C  prisma-skills/prisma-postgres-upgrade
  ~1644 tokens · MIT
```

```bash
npx aidentity check ./path/to/SKILL.md        # grade any skill, locally
npx aidentity add <skill-id> --agent claude --dry-run
```

The browser grader does the same check without installing anything:
https://akshatnaruka.github.io/aidentity/check/

## What makes it different

| | Aidentity | Awesome list | Install index |
|---|---|---|---|
| Ranked by | task fit, grade, token cost | editor taste | installs |
| License recorded | yes, per source | sometimes | rarely |
| Token cost | measured for hosted skills | no | no |
| Static scan | yes, evidence only | no | no |
| Machine-readable | CSV, JSON, llms.txt, MCP | no | sometimes |
| Index-only policy | explicit and visible | n/a | n/a |

## Learn and open data

- **[Learn](https://akshatnaruka.github.io/aidentity/learn/)** — seven answer-first guides: what a skill is, how to choose one, token cost, the 12-signal grade, safety, client compatibility, and licensing.
- **[Open data](https://akshatnaruka.github.io/aidentity/data/)** — the full catalog as CSV and JSON under CC0, with the method and a citation.
- **[AI visibility](docs/ai-visibility.md)** — how the site is built to be crawled, parsed, and cited by ChatGPT, Perplexity, Copilot, Gemini, and Claude.
- **[Launch playbook](docs/launch.md)** — channels, sequence, copy templates, and metrics.

If this saves you a bad install, star the repo so the next person finds it:
https://github.com/AkshatNaruka/aidentity

## Start with a task

Not sure which skill you need? Pick the job. Each [task
page](https://akshatnaruka.github.io/aidentity/tasks/) compares the best
matching hosted skills by grade, token cost and licence, with a 40–60 word
answer, a comparison table, an FAQ and a one-command install.

| Task | Use it for |
|---|---|
| [Research](https://akshatnaruka.github.io/aidentity/tasks/research/) | Find sources, compare them, write up what matters |
| [Debugging](https://akshatnaruka.github.io/aidentity/tasks/debug/) | Reproduce, trace the cause, verify the fix |
| [Interface design](https://akshatnaruka.github.io/aidentity/tasks/design/) | Design a screen that does not look generated |
| [Frontend](https://akshatnaruka.github.io/aidentity/tasks/frontend/) | Build and tune a web interface |
| [Video & motion](https://akshatnaruka.github.io/aidentity/tasks/video/) | Create, caption or render a video |
| [Browser automation](https://akshatnaruka.github.io/aidentity/tasks/browser/) | Drive a browser, test a flow, capture a screenshot |
| [Data & databases](https://akshatnaruka.github.io/aidentity/tasks/data/) | Design a schema, write a query, plan a migration |
| [Security review](https://akshatnaruka.github.io/aidentity/tasks/security/) | Audit a change before it ships |
| [Writing & content](https://akshatnaruka.github.io/aidentity/tasks/writing/) | Draft, edit or structure written work |
| [Deploy & CI](https://akshatnaruka.github.io/aidentity/tasks/devops/) | Ship, verify, keep a pipeline green |

Task lists are generated from the registry's own search index, with curated
picks first, then sorted by grade and lowest token cost. No install counts.

## Browse the directory

- **[All resources](https://akshatnaruka.github.io/aidentity/library/)** — search and filter all 686 entries.
- **[Collections](https://akshatnaruka.github.io/aidentity/collections/)** — six curated starting paths.
- **[Bundles](https://akshatnaruka.github.io/aidentity/bundles/)** — eight ready-made working sets.
- **[By agent](https://akshatnaruka.github.io/aidentity/agents/)** — Claude Code, Cursor, Codex, Gemini CLI, OpenCode, Copilot.
- **[By format](https://akshatnaruka.github.io/aidentity/formats/)** — skills, agents, prompts, rules, templates, tools.
- **[By topic](https://akshatnaruka.github.io/aidentity/topics/)** — topic hubs.
- **[Role playbooks](https://akshatnaruka.github.io/aidentity/playbooks/)** — 21 role setups.
- **[Quality leaderboard](https://akshatnaruka.github.io/aidentity/leaderboard/)** — A-grade skills, cheapest context first.

## Install any skill

```bash
npx aidentity add supabase/supabase-postgres-best-practices --agent claude --dry-run
```

Preview first. Omit `--dry-run` to install. The CLI writes to the agent's
skills directory and records ownership in `.aidentity/installed.json`.

```bash
npx aidentity search "postgres migrations"
npx aidentity info supabase/supabase-postgres-best-practices
npx aidentity check ./path/to/SKILL.md        # grade a skill you already have
npx aidentity ci --budget 20000 --min-grade C # fail a PR on drift or bad skills
```

## Every listing shows the receipts

A directory is only useful if you can trust its entries.

| | |
|---|---|
| **Grade** | 12 deterministic structural signals, A-F, computed from the file bytes. |
| **Scan** | Static scan, SHA-256 digest, 0 critical findings across 531 hosted skills and 2,607 files. |
| **Cost** | Always-loaded metadata vs on-activation body, in tokens. Median 2,173. |
| **Provenance** | Upstream repository, author, licence, distribution status. 41 index-only entries are explicitly unscanned. |

Only **23.2%** of scanned skills declare a licence. See the generated [State of
Agent Skills](docs/state-of-agent-skills.md) report and the [market
research](docs/research/2026-12-03-skills-directory-market.md) behind the task
paths.

### What we don't claim

- A passing static scan is not a runtime safety guarantee, a model-compliance guarantee, or a task-quality guarantee.
- A quality grade is structural. It is not a benchmark of whether a skill produces a correct result.
- Index-only entries were never scanned. They carry no grade, no context cost, and no install command.
- Generic resource discovery does not install files or execute scripts.
- Client feature parity is not assumed across rules, subagents, commands, hooks, and MCP configuration.

## For AI agents

The directory publishes machine-readable surfaces:
[llms.txt](https://akshatnaruka.github.io/aidentity/llms.txt),
[llms-full.txt](https://akshatnaruka.github.io/aidentity/llms-full.txt),
[tasks.json](https://akshatnaruka.github.io/aidentity/tasks.json),
[catalog.json](https://akshatnaruka.github.io/aidentity/catalog.json),
[catalog.csv](https://akshatnaruka.github.io/aidentity/catalog.csv),
[search.json](https://akshatnaruka.github.io/aidentity/search.json),
[agent.json](https://akshatnaruka.github.io/aidentity/agent.json) and
[.well-known/aidentity.json](https://akshatnaruka.github.io/aidentity/.well-known/aidentity.json).
The [Learn hub](https://akshatnaruka.github.io/aidentity/learn/) and
[open data page](https://akshatnaruka.github.io/aidentity/data/) carry the
method, the citations, and the dataset license.
A zero-dependency stdio MCP server exposes `search_resources`, `get_resource`,
`requires_skill` and `attest`:

```bash
node cli/mcp.js
npx aidentity mcp install
```

## No catch

MIT code · [CC0 data](LICENSE-DATA) · no tracking · no analytics · no account ·
no runtime network · maintained by [Akshat
Naruka](https://github.com/AkshatNaruka). Every skill belongs to its author. A
listing is not an endorsement of every instruction it contains.

---

## Reference

The canonical line, subline and caveats live in
[POSITIONING.md](POSITIONING.md); `tests/positioning.test.js` fails on drift.
Deeper docs live in [INDEX.md](INDEX.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

### Build and verify

Node.js 18 or later. No package dependencies are required for the builders or CLI.

```bash
node scripts/build-registry.js
node scripts/build-catalog.js
node scripts/build-check-demo.js
bash scripts/check-all.sh
node site/build.js
node site/serve.js   # http://localhost:4173
```

Generated files are views of source metadata. Do not edit
`registry/skills.json`, `registry/catalog.json`, `registry/security.json`,
`docs/state-of-agent-skills.md` or `site/dist/**` by hand.

### Custom domain

The deploy workflow publishes `site/dist` to `gh-pages`. To bind a custom
domain, build with `SITE_URL` set to the full origin:

```bash
SITE_URL=https://aidentity.dev node site/build.js
```

This writes `site/dist/CNAME` (omitted for the default `github.io` address).
Canonical URLs, the sitemap and JSON-LD all use `SITE_URL`, so no other change
is needed. Point the domain's DNS at GitHub Pages, then set the same value in
the deploy job.

### Use in CI

The repo ships a composite Action. It grades either a `skills.lock` project or a
single `SKILL.md`, writes a Markdown report to the job summary, and fails on a
grade or budget gate.

```yaml
- uses: AkshatNaruka/aidentity@main
  with:
    path: .
    min-grade: B
    budget: 12000
```

Omit `min-grade` or `budget` to disable that gate. For one file, set
`path: path/to/SKILL.md`. The report is also exposed as the `report` output.

### Desktop app (macOS)

`npm run app:build:mac` packages the local app with Electron. It runs the
catalog on `127.0.0.1` and adds a menu bar item: **Quick grade a SKILL.md…**
picks a file, grades it locally, and shows the grade in a native notification
and dialog. The file does not leave the machine.

```bash
npm install
npm run app:build:mac   # dist/Aidentity.app
npm run app             # run from source
```

### Contributing

One skill per pull request. Confirm the upstream licence permits redistribution
(MIT, Apache-2.0, BSD, ISC, MPL-2.0, CC0, CC-BY-4.0, Unlicense); otherwise add
an index-only pointer. See [CONTRIBUTING.md](CONTRIBUTING.md) and the
[submit-a-skill](.github/ISSUE_TEMPLATE/submit-a-skill.yml) form.

### License

- Code: [MIT](LICENSE).
- Registry data: [CC0 1.0](LICENSE-DATA).
- Original writing in `docs/` and `bundles/`: CC BY 4.0.
- Vendored resources: their preserved upstream licenses.
