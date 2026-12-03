# AI agent skill directories — market research

Date: 2026-12-03
Method: web search and direct page fetches, Dec 2026. Compiled for the
Aidentity directory redesign. **All scale figures are each site's own
self-reported counts and do not reconcile — treat them as claims, not
measurements.**

## 1. The directories

| Directory | What it does | Claimed scale | What is missing |
|---|---|---|---|
| [skills.sh](https://skills.sh/) (Vercel) | Install leaderboard, `npx skills add`, Gen/Socket/Snyk audits, JSON API | Cited at 57K → 1.55M within 2026 ([skillmd](https://skillmd.com/blog/agent-skills-directories-compared)); 1,496,597 ([Datasumi](https://datasumi.com/blog/best-agent-skills-claude-code-2026)); top skill `find-skills` 4.0–4.6M installs ([Linkly](https://linkly.ai/skills)) | Install counts gameable/anonymous ([Linkly state report](https://linkly.ai/blog/state-of-ai-agent-skills-2026-11)); 78 of top-600 listings (13.7%) no longer install ([issue #2632](https://github.com/vercel-labs/skills/issues/2632)); [reported supply-chain attack](https://medium.com/@hagay3/supply-chain-attack-in-skills-sh-marketplace-30-victims-in-48-hours-d885f733d326) |
| [SkillsMP](https://skillsmp.com/llms.txt) | Crawls GitHub `SKILL.md`; keyword, category and occupation browse; REST API, MCP server, `llms.txt` | 4,000,000 (own `llms.txt`); elsewhere 3M+ ([Paperclipped](https://www.paperclipped.de/en/blog/ai-agent-skills-marketplace/)) | No review, no install, "read before you install"; licences unchecked; large duplicate share ([skillmd](https://skillmd.com/blog/agent-skills-directories-compared)) |
| [Skills Directory](https://www.skillsdirectory.com/) | "Security-first", automated A–F grade, 120 detection patterns, API | 679,428 home / 100K+ About ([ss33](https://ss33.ai/skills/blog/where-to-find-agent-skills-directories-and-marketplaces-compared-ea18c1)); 194,149 elsewhere ([AgenticSkills](https://agenticskills.io/ai-skills-directories)) | Grade means "fewer risk signals", not safe; methodology partly unpublished; counts contradict |
| [MCP Market](https://mcpmarket.com/) | MCP servers + skills, 20 categories, Top 100, paid listings | 372,895 skills ([ss33](https://ss33.ai/skills/blog/where-to-find-agent-skills-directories-and-marketplaces-compared-ea18c1)) | Ranking metric undisclosed; no security checks described |
| [ClawHub](https://www.agentvolt.ai/blog/best-agent-skills-marketplaces) (OpenClaw) | Public `SKILL.md` registry, versioned CLI, scan/licence/version badges | 20,000+ ([AgentVolt](https://www.agentvolt.ai/blog/best-agent-skills-marketplaces)) | Snyk ToxicSkills: of 3,984 ClawHub+skills.sh skills, 1,467 (36.8%) flawed, 534 critical, 76 confirmed malicious ([skillsafe.ai](https://skillsafe.ai/blog/toxicskills-first-skill-ecosystem-audit), [Snyk labs](https://labs.snyk.io/resources/agent-scan-skill-inspector)) |
| [Linkly](https://linkly.ai/skills), lounge.ai, Skillselion | Meta-rankings, "best of" tables, category rollups | Linkly 10,000+ skills / 7 sources / 9 rankings | Dependent on skills.sh telemetry |
| [agentskills.io](https://agentskills.io/home) | The **open spec and guides**, not a directory | n/a | Commonly mistaken for a catalog |

**Cross-cutting complaints:** ~47% of 2.09M GitHub `SKILL.md` files are
byte-identical duplicates ([skillmd](https://skillmd.com/blog/agent-skills-directories-compared));
38% of 18,750 files were copies
([ThinkingRaven](https://thinkingraven.com/research/agent-skills-2026));
skills silently go stale
([liamding](https://www.liamding.com/en/posts/2026-11-19-agent-skills-go-stale-like-packages/));
no quality-to-survival feedback loop
([SkillHQ](https://skillhq.dev/blog/why-free-ai-skill-directories-fail-developers));
thin non-developer coverage
([AgentVolt](https://www.agentvolt.ai/blog/best-agent-skills-marketplaces));
"20+ directories, contradictory counts, identical copy"
([skillmd](https://skillmd.com/blog/agent-skills-directories-compared)).

## 2. What people actually search for

Category install totals: **Media & Creative 64.1M, Productivity & Automation
55.9M, Code Quality & Workflow 36.2M, Frontend & Design 33.6M, DevOps & Cloud
28.6M, Backend & APIs 19M, Marketing & SEO 18.4M, Docs & Writing 15.5M, AI &
Agents 13.2M, Data & Databases 9.6M**
([mcpinstall](https://mcpinstall.com/skills/categories)). By count of skills,
AI & Agent Building (17,571), Dev Tools (7,472), Backend (4,657), Frontend
(2,570), Security (2,558), Testing (2,260), Design/UI (2,111), Marketing/SEO
(2,069) lead; 66.3% of tools target the Build stage
([Skillselion](https://skillselion.com/state-of-ai-agent-skills-2026)).

Concrete top intents: **find/install skills** (`find-skills` 4.6M), **browser
automation** (`agent-browser` 1.8M), **frontend design** (`frontend-design`
1.2M, `design-mobile-apps` 1.7M), **video/motion** (`hyperframes` 1.8M,
`remotion-best-practices`), **code review/debugging** (`grill-me` 1.6M,
`systematic-debugging`), **diagrams/docs**, **React/perf best practices**,
**SEO**, **image generation** ([Linkly Top 100](https://linkly.ai/skills),
[DataCamp](https://datacamp.com/blog/top-agent-skills),
[LogRocket](https://blog.logrocket.com/top-ai-agent-skills-engineers/)).

## 3. Mechanics that make a directory useful and shareable

- One-command install across agents: `npx skills add <owner/repo>` ([skills.sh](https://skills.sh/)).
- Leaderboards plus freshness: All Time / Trending 24h / Hot, daily Top 100 ([skills.sh/trending](https://skills.sh/trending)).
- **Task-based navigation**: browse by task intent, category, occupation, platform; "picks by task" ([SkillsMP](https://skillsmp.com/agent-skills), [ss33](https://ss33.ai/skills/blog/best-agent-skills-in-2026-picks-by-task-f705oq)).
- **Comparison tables** with explicit columns — every top-ranking comparison guide uses one ([AgentVolt](https://www.agentvolt.ai/blog/best-agent-skills-marketplaces), [ss33](https://ss33.ai/skills/blog/where-to-find-agent-skills-directories-and-marketplaces-compared-ea18c1)).
- Badges / grades and "Verified" labels ([skillsdirectory](https://www.skillsdirectory.com/skills/asymmetric-al-find-skills)).
- Curated collections, bundles, starter stacks by role ([Datasumi](https://datasumi.com/blog/best-agent-skills-claude-code-2026)).
- Agent-native structure: `llms.txt`, `llms-full.txt`, JSON API, MCP server, `.well-known` descriptors ([SkillsMP llms.txt](https://skillsmp.com/llms.txt), [seoskills.sh](https://seoskills.sh/ai-info)).
- "Quick Answer" / Key Insights blocks, FAQ, dated sources lists ([Agensi](https://www.agensi.io/learn/best-ai-agent-skills-marketplaces-2026), [Datasumi](https://datasumi.com/blog/best-agent-skills-claude-code-2026)).

## 4. Formats that get cited for "best AI agent skills"

Ranking pages: [DataCamp](https://datacamp.com/blog/top-agent-skills),
[Linkly Top 100](https://linkly.ai/skills), [agnt.gg](https://agnt.gg/articles/agents/100-best-ai-agent-skills),
[ss33 Picks by Task](https://ss33.ai/skills/blog/best-agent-skills-in-2026-picks-by-task-f705oq),
[LogRocket](https://blog.logrocket.com/top-ai-agent-skills-engineers/), plus
awesome-list repos. Formats built for AI citation: numbered ranked lists with
hard numbers, comparison tables, "Quick Answer" summaries, explicit "updated
<date>", FAQ, and machine-readable `llms.txt` / JSON.

## 5. Gaps a smaller directory can own

1. **Canonical identity and provenance**: unique counts, upstream URL + licence, SHA-256 digests, and "what we rejected" — against 47% duplication and seven lookalike `superpowers` repos ([skillmd](https://skillmd.com/blog/agent-skills-directories-compared), [Linkly](https://linkly.ai/blog/state-of-ai-agent-skills-2026-11)).
2. **Verified working install and freshness**: 78/600 skills.sh entries fail to install ([issue](https://github.com/vercel-labs/skills/issues/2632)).
3. **Trust beyond installs**: published rubric, security grade, editorial ranks ([Linkly](https://linkly.ai/skills)).
4. **Vertical and role coverage**: marketing, SEO, sales, finance, creator, research — where open catalogs are thin ([AgentVolt](https://www.agentvolt.ai/blog/best-agent-skills-marketplaces)).
5. **Task-first curation and bundles**: "picks by task" rather than a 1.5M-row search box ([ss33](https://ss33.ai/skills/blog/best-agent-skills-in-2026-picks-by-task-f705oq)).
6. **Agent-native, dry-run by default**: MCP/JSON endpoints and no-write recommendation APIs.
7. **Outcome feedback loop**: let agents report whether a skill worked — the missing mechanism in free directories ([SkillHQ](https://skillhq.dev/blog/why-free-ai-skill-directories-fail-developers)).

## What this means for Aidentity

Aidentity cannot win on catalog size (572 skills vs 1.5M–4M). It can win on
exactly the gaps above: canonical IDs with licences and digests, a published
12-signal grade, curated **task paths** with comparison tables, and honest
"what we don't claim" text. Those are implemented as `/tasks/<slug>/`,
`tasks.json`, the leaderboard, `llms.txt` and the State of Agent Skills report.

## Verification caveats

- Actual AI-answer-engine citation counts were not confirmed; only which pages rank and which are structurally optimized for citation.
- Third-party install totals derive from skills.sh telemetry, which is anonymous and gameable ([Linkly](https://linkly.ai/blog/state-of-ai-agent-skills-2026-11)).
- Most comparison guides are vendor-authored (AgentVolt, Agensi, ss33, Skillyo) and disagree on every count; skills.sh itself was cited at 57K–1.55M.
- ClawHub/SkillHub counts, "100,000+ skills" on third-party mirrors, and the exact Snyk ToxicSkills primary URL were not independently confirmed; figures are corroborated across [Snyk labs](https://labs.snyk.io/resources/agent-scan-skill-inspector), [skillsafe.ai](https://skillsafe.ai/blog/toxicskills-first-skill-ecosystem-audit) and [CSA](https://labs.cloudsecurityalliance.org/research/briefing-csa-research-note-skill-md-agent-context-poisoning).
