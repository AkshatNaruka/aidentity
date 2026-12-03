# Launch kit

Copy, edit the dated bits, post. One primary channel per day; do not blast every
channel with the same text on the same morning.

## The line

> Check any AI skill before you install it. A free, open-source check on 572 AI agent skills: 12-signal
> quality grades, 7-gate static scans, SHA-256 digests, and measured context
> cost. 531 hosted, 37 attributed sources, one command.

## Show HN

**Title:** `Show HN: Check any AI skill before you install it. 572 skills graded A-F`

**First comment:**

> I kept finding skill lists that were accurate once. Links rot, licenses are
> unstated, and every agent uses a different folder.
>
> Aidentity checks 572 skills from 37 upstream sources. Each
> entry has a stable ID, category, status, upstream author, license and a
> verification date, a 12-signal quality grade, a static scan record, and a measured
> context cost. CI re-checks every source weekly. Content whose license forbids
> redistribution (41 index-only entries) is linked, not copied.
>
> Install: `npx aidentity add <id>`. It detects the agent and writes to its skills
> directory. There are 8 task bundles if you don't want to pick individually.
>
> The registry is CC0 JSON; the code is MIT. I'd like feedback on the license
> model and on which sources are missing.

Do not ask for upvotes. Answer every comment for two hours.

## Product Hunt

- **Tagline:** npm for agent skills — search, verify, install.
- **Description:** 572 skills, 37 sources, grade, scan record and license on every entry. One command installs into six agents. Weekly verification, no account.
- **First comment:** the license story — why 19 skills are index-only, and why that is the honest default.
- **Gallery:** OG image, browse page, a skill page, the terminal install.

## X / Twitter thread

1. Agent skills are the new packages. There is no index.
2. 1.9M public skills, mean quality 6.2/12, and install counts that are gamed.
3. So I built one: stable IDs, licenses, authors, last-verified dates.
4. `npx aidentity add <id>` — auto-detects Claude Code, Cursor, Codex, Gemini, OpenCode, Copilot.
5. 41 entries are index-only: we never scanned bytes we never had. Say it out loud.
6. Registry is CC0 JSON: `registry.json`. Site: link. Feedback welcome.

Attach the OG image and a 20-second terminal recording.

## Reddit

- **r/ClaudeAI:** focus on Claude Code; mention the 4 hooks and 7 subagents.
- **r/LocalLLaMA:** focus on the machine-readable registry and the CC0 data.
- **r/ChatGPTCoding:** focus on cross-agent install and licenses.
- **r/ExperiencedDevs:** focus on link rot and the weekly verification, not the AI angle.

Post as a text post with the link in the body, not a bare link. Answer questions.

## LinkedIn

Short version of the X thread, no hashtags beyond three. Lead with the license
problem, not the product.

## Dev.to / Hashnode

Title: **I checked 37 agent-skill repositories. The hard part was not the skills.**
Sections: link rot, license ambiguity, folder conventions, the registry schema,
what I excluded and why, how to contribute.

## 30-day cadence

| Day | Action |
|---|---|
| 1 | Show HN + X thread |
| 2 | Product Hunt |
| 3 | Reddit (one sub) |
| 7 | "New & verified this week" post + RSS |
| 14 | Publish the link-rot report with real numbers |
| 21 | Ask the 15 upstream maintainers to link back |
| 28 | Bundle spotlight: which 10 skills and why |

## Metrics that matter

Installs (`npm` downloads), unique visitors, registry PRs merged, dead-link rate,
referring domains. Stars are a lagging indicator.
