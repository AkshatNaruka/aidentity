# Launch kit

The repo is the landing page. Aidentity is a **directory**: someone arrives
with a job and leaves with a skill. Lead with the task, not the product. One
primary channel per day, and adapt each post to how that channel reads.

**The line:** Find the right AI skill for your task.

**The number:** Only 23.2% of scanned skills declare a licence.

**The proof:** Ten task pages, each comparing hosted skills by grade, token
cost and licence, with a one-command install.

Verify dated bits before posting. Numbers come from
[the generated State of Agent Skills report](../state-of-agent-skills.md) and
[the task directory](../../site/lib/tasks.js); regenerate, do not hand-edit.
Market context and sources live in
[docs/research/2026-12-03-skills-directory-market.md](../research/2026-12-03-skills-directory-market.md).

## Ground rules

- Link the **repo**, not a landing page. GitHub broadcasts stars to followers.
- Show HN: `Show HN:` prefix only for something people can run. No sign-up,
  no waitlist, no "please upvote". Stay in the thread for two hours.
- Reddit: lead with the problem, text post with the link in the body, reply to
  every serious comment.
- X: a short screen capture plus a thread that explains the problem plainly.
- No invented testimonials, user counts, adoption numbers or growth promises.
  [Product marketing context](../../.agents/product-marketing.md) rules those
  out. We publish receipts, not adjectives.
- Competitor counts and market percentages are **self-reported and do not
  reconcile**. Say "claimed" or "reported" and link
  [the research with caveats](../research/2026-12-03-skills-directory-market.md).
  Our own numbers come from generated files and can be reproduced.
- Do not claim a scan guarantees safety. The product does not claim that.

## Assets

- [Task pages](https://akshatnaruka.github.io/aidentity/tasks/) — ten comparison + FAQ pages.
- [tasks.json](https://akshatnaruka.github.io/aidentity/tasks.json) — machine-readable task index.
- [State of Agent Skills](../state-of-agent-skills.md) — the quotable dataset.
- [Market research](../research/2026-12-03-skills-directory-market.md) — cited competitive context.
- [Leaderboard](https://akshatnaruka.github.io/aidentity/leaderboard/) and [badges](https://akshatnaruka.github.io/aidentity/badges/).
- [site/assets/og.png](../site/assets/og.png) — social preview.

## Show HN

**Title:** `Show HN: A task-based directory for AI agent skills (580 indexed)`

**First comment:**

> Public directories claim 1.5M–4M agent skills (self-reported, conflicting
> counts) and offer little help picking one. Research reports ~47% of public
> SKILL.md files are byte-identical duplicates and 13.7% of the
> top-600 skills.sh listings no longer install, and install counts are
> anonymous and gameable. Big directories are search boxes over that mess.
>
> Aidentity is a smaller directory built the other way round. You pick a job —
> research, debugging, design, video, browser automation, data, security,
> writing, deploy — and get a page comparing the hosted skills for it by
> quality grade, token cost and licence. 580 skills indexed, 531 hosted and
> graded on twelve structural signals, statically scanned with SHA-256
> digests, across 39 attributed sources. 49 entries we could not redistribute
> are indexed as links and explicitly marked unscanned.
>
> One number that surprised me: only 23.2% of the skills we scanned declare a
> licence. 49.2% don't tell the agent how to verify its result.
>
> Install is one command: `npx aidentity add <skill-id> --agent claude
> --dry-run` previews the files before writing them. Six agents supported.
>
> The grade is computed from file bytes in `scripts/lib/quality.js`, so you can
> re-run it. It is structural, not a benchmark — `aidentity bench` runs
> reproducible 12-task suites against a no-skill baseline for that.
>
> Code MIT, data CC0. I'd like feedback on which task paths are missing.

## X / thread

1. Public directories claim 1.5M–4M AI agent skills (self-reported, conflicting). Research reports ~47% byte-identical duplicates and 13.7% of the top-600 listings no longer install.
2. Install counts are anonymous and gameable — seven repos named `superpowers` took ~1 in 5 weekly installs.
3. So we built a directory that starts with the job, not the search box: ten task paths, each comparing skills by grade, token cost and licence.
4. Only 23.2% of scanned skills declare a licence. We say so instead of hiding it.
5. 580 skills · 531 hosted and graded · 49 index-only/unscanned · 7 advisories · 0 critical static findings. All reproducible.
6. `npx aidentity add <skill-id> --dry-run` previews before it writes.
7. Task pages have a Quick Answer, comparison table and FAQ so AI answer engines can cite them. [tasks.json] for agents.
8. Full receipts: link to the State of Agent Skills report. Regenerate with `node scripts/build-state-report.js`.
9. MIT / CC0. Repo: link.

## Reddit

- **r/ClaudeCode / r/ClaudeAI:** lead with "I needed research skills and could not tell which of 40 near-identical repos to trust". Ask which task path is missing.
- **r/LocalLLaMA:** lead with the CC0 registry, SHA-256 digests and the fact that `check` never opens a socket.
- **r/ExperiencedDevs:** lead with `skills.lock` + `aidentity ci` failing a PR on drift, an unverified skill or an over-budget install.
- **r/programming:** lead with the 23.2% licence number and the published methodology.

Text post, link in the body, answer every question. Do not ask for upvotes.

## Product Hunt

- **Tagline:** Find the right AI skill for your task.
- **Description:** A task-based directory of 580 AI agent skills. Compare by grade, token cost and licence. One-command install, no account.
- **First comment:** the 23.2% licence number and why install counts are not used.
- **Gallery:** a task page, the leaderboard, the library, the badge page.

## daily.dev / Dev.to / Hashnode

**Title:** I compared 580 agent skills. Only 23.2% declare a licence.

Sections: why a directory needs curation rather than size, the ten task paths,
what skills miss most often (licence 23.2%, edge cases 38.2%, verification
50.8%), why install counts are gamed, context economics (median 2,173 tokens),
what we refuse to claim, and how to re-run every number. End with one task page
link.

## Awesome lists / directories

> Aidentity — Find the right AI skill for your task. Ten task paths, A-F grades,
> scan records and one-command install for 580 skills. MIT / CC0.

Also add the repo topics (up to 20) and a custom social preview image. Check
both again after each release.

## Distribution loops that keep working

- **Task pages** — comparison tables, FAQ and `tasks.json` are the citation surface for "best research skills" style queries.
- **Badge** — `npx aidentity check ./SKILL.md --svg > badge.svg`, then `--markdown`. Publishers paste it, and every README becomes a backlink with a grade on it.
- **Lockfile + CI** — `skills.lock` is committed to repos, and the composite action prints a check table in the PR where engineers already are.
- **Stack card** — `npx aidentity ci --markdown` produces a shareable summary of a verified stack, its grades and its token budget.
- **State of Agent Skills** — the generated report is the citation. One quotable number per quarter, reproduced from the same scan.

## 30-day cadence

- Week 1: Show HN, then one subreddit, then an X thread. One channel per day.
- Week 2: the deep-dive article and the awesome-list submissions.
- Weeks 3–4: one useful post per week — a task-page breakdown, a benchmark result, a new source, or an answer to a recurring question.
- Every recurring question becomes a docs fix or a test. That is the loop.
