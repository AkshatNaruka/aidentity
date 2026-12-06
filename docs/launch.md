# Launch playbook

The goal is not a one-day spike. It is a repeated loop: publish a measured finding, make it easy to cite, and give skill authors a reason to link back.

## Positioning

**The receipts layer for AI agent skills.**

Most directories tell you what is popular. Aidentity tells you what a skill costs, what it is licensed under, whether it was scanned, and how it scores on a reproducible 12-signal rubric. The data is CC0 and the grader is free.

Three audiences, three hooks:

| Audience | Hook |
|---|---|
| Developers choosing a skill | "Know the token cost and license before you install." |
| Skill authors | "Put a measured grade badge in your README." |
| Platform and security teams | "A reproducible review trail for the skills your agents load." |

## Assets to prepare

- A 20-second screen recording: paste a `SKILL.md`, get a grade, copy the badge.
- One screenshot of a skill page showing grade, tokens, license, and scan.
- A social preview image (1200x630) with the line and the GitHub URL.
- The `npx aidentity recommend` output as a terminal block.
- The open data page and the CSV link.
- A short "what this is not" paragraph: not a runtime, not a safety guarantee, not a copy of unlicensed content.

## Channels

| Channel | What to post | Why |
|---|---|---|
| Hacker News (Show HN) | The grader and the open dataset, with the method | Technical audience that checks claims |
| r/ClaudeAI | A concrete before/after skill review | Where Claude Code users already are |
| r/cursor | The client directory comparison and dry-run install | Cursor-specific pain |
| r/LocalLLaMA | The token-cost data and CSV | Data-literate audience |
| Product Hunt | The free grader and badge | Discovery and backlinks |
| X / Twitter | One chart or one grade per post, thread the method | Fast distribution and citations |
| LinkedIn | The team review checklist and license risk | Platform and security buyers |
| dev.to / Hashnode | "How we grade a SKILL.md" with the rubric | Evergreen search traffic |
| MCP directories | The MCP server and `npx aidentity mcp install` | Agent-tool discovery |
| skills.sh | The hosted skills and the repo | Adjacent audience |
| Newsletters | One short data finding with a link | Borrowed authority |

Directories to submit to, in addition to skills.sh: Smithery, mcp.so, Glama, PulseMCP, and the major `awesome-*` lists for Claude Code, Cursor, and MCP. Read each list's contribution rules first.

## Sequence

**T-7 days**

- Freeze the data and regenerate the registry, catalog, notices, and site.
- Run `npm run validate` and `node scripts/check-ai-surface.js https://aidentity.dev`.
- Publish the Learn pages and the open data page.
- Prepare the demo recording and the social preview.

**T-1 day**

- Post a short "what is coming" note with one concrete number.
- Ask five users to try the grader and report a confusing result.
- Fix the top three confusing results.

**Launch day**

- Publish the Show HN post and the X thread within an hour of each other.
- Post to the two most relevant subreddits, not all of them.
- Answer every comment for the first six hours.
- Do not ask for upvotes. Do not use alt accounts.

**T+1 to T+7**

- Publish a follow-up with the questions people asked.
- Add the best question to the Learn FAQ with a real answer.
- Submit to the remaining directories.
- Send three personalized emails to newsletter editors with one data finding.

**T+30**

- Publish a "State of Agent Skills" update with the new counts and grade distribution.
- Compare the query set before and after.
- Keep the pages that earned citations; prune or merge the ones that did not.

## Copy templates

**Show HN**

> Show HN: Aidentity, a grader and open dataset for AI agent skills
>
> I kept installing SKILL.md files without knowing their token cost, license, or whether the instructions were complete. Aidentity scores a skill on 12 deterministic structural signals, measures the body in tokens, records a static scan and the license, and publishes the whole catalog as CC0 CSV and JSON.
>
> The grader runs locally in the browser and the CLI uses the same rubric. Nothing is uploaded. Hosted skills can be installed with a dry-run preview; index-only entries link upstream and are never presented as installable.
>
> What it does not do: it does not run the skill, and a grade is not a benchmark of task quality.
>
> Site: https://akshatnaruka.github.io/aidentity/
> Data: https://akshatnaruka.github.io/aidentity/data/
> Code: https://github.com/AkshatNaruka/aidentity

**X thread**

> 1/ Most "best AI skill" lists rank by installs. That tells you nothing about context cost, license, or whether the instructions are complete.
>
> 2/ We graded 531 hosted skills on 12 deterministic signals. Median body: 2,173 tokens. Only 23.2% declare a license.
>
> 3/ Paste any SKILL.md into the free grader and get the same grade, token cost, and badge as the CLI. It runs in your browser.
>
> 4/ The full catalog is CC0 CSV and JSON. Take it, cite it, build on it.
>
> 5/ Site + data + code: [links]

**LinkedIn**

> AI agents now load instructions from skill folders. Most teams cannot answer three basic questions about those files: How much context do they cost? What license are they under? Were the instructions reviewed?
>
> We published a reproducible 12-signal rubric, a token measurement, a static scan record, and the full catalog as CC0 data. The grader is free and local.
>
> It is a review layer, not a runtime and not a safety guarantee. If your team is standardizing agent skills, the checklist and the data are a useful starting point.

## Metrics

Track weekly:

- GitHub stars, forks, and unique cloners.
- `npx aidentity` installs and `aidentity add` dry-runs.
- Grader page visits and badge copies.
- CSV and JSON downloads.
- Referrals from AI engines and launch posts.
- Citations in AI answers, recorded by date and query.
- Inbound links from directories and newsletters.

Do not optimize for stars alone. A star with no install is a weaker signal than one saved query or one cited page.

## Rules

- Disclose that launch copy was drafted with an AI agent when that is true.
- Do not coordinate votes or use alt accounts.
- Do not make claims the data does not support.
- Do not copy unlicensed skill content to make the catalog look larger.
- Answer criticism with the method and the data, not with a slogan.
