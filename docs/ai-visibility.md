# AI visibility: how Aidentity is found and cited

This is the operating manual for answer engine optimization (AEO) and generative engine optimization (GEO). It covers what the site ships, how each engine finds it, what to measure, and what not to do.

The plan was stress-tested with the `grill-me` method: ask one hard question at a time, answer it from evidence, then move to the next branch. The decisions are recorded here rather than in a separate strategy deck.

## What ships

| Surface | URL | Why it exists |
|---|---|---|
| `robots.txt` | `/robots.txt` | Wildcard allow, plus explicit groups for search, user-triggered, and training crawlers |
| `llms.txt` | `/llms.txt` | Concise index with Learn, Open Data, task paths, and machine-readable endpoints |
| `llms-full.txt` | `/llms-full.txt` | Every catalogued resource in one request |
| `ai.txt` | `/ai.txt` | Citation, attribution, and training preferences in plain text |
| AI catalog | `/.well-known/ai-catalog.json` | Manifest of every agent-facing resource |
| OpenAPI | `/openapi.json` | Typed description of the public JSON surfaces |
| Sitemap | `/sitemap.xml` | Canonical URLs with `lastmod` |
| RSS and JSON Feed | `/feed.xml`, `/feed.json` | Freshness signal and syndication |
| Catalog CSV | `/catalog.csv` | One row per resource, CC0 metadata |
| Learn hub | `/learn/` | Answer-first definitions, cost, grading, safety, compatibility, licensing |
| Grader | `/check/` | Free, local 12-signal check with FAQ schema |
| Open data | `/data/` | Dataset downloads, method, license, and citation |

All content is in the initial HTML. The site does not require JavaScript to read a page. Discovery files are linked from every page footer and from the `<head>`.

## How each engine finds you

### Google AI Overviews and AI Mode

Google says its AI features use the same ranking and quality systems as Search. There is no special file or markup requirement. What matters:

- Indexable pages with one clear H1 and descriptive headings.
- Original information, not a rewritten list of other lists.
- Named sources and dates on factual claims.
- A real author and a reachable organization.
- Internal links that form a topical cluster.

Action: verify the site in Search Console, submit the sitemap, and keep the Learn and Data pages linked from the homepage and footer.

### ChatGPT

ChatGPT search uses a Bing-based index and favors fresh, well-structured pages that closely match the answer. Link authority is a strong correlate. Action:

- Submit the site to Bing Webmaster Tools.
- Keep IndexNow running on every deploy. The workflow already calls `scripts/indexnow.js`.
- Update the data and the Learn pages at least monthly.
- Earn links from launch posts, directories, and the projects whose skills are indexed.

### Perplexity

Perplexity cites sources with links and rewards self-contained paragraphs, FAQ structure, fresh publishing, and public documents. Action:

- Keep `PerplexityBot` allowed. It is in the named search group.
- Keep FAQ schema on the grader, Learn pages, task pages, and skill pages.
- Publish the catalog as CSV and JSON, not only as HTML.
- Consider a public PDF report once the dataset has a stable quarter of history.

### Microsoft Copilot

Copilot uses Bing. IndexNow and page speed matter. Action: the same Bing steps as ChatGPT, plus keep pages under two seconds on a cold load.

### Claude

Claude uses Brave Search when web search is enabled. Action: submit the site at `https://search.brave.com/submit-url`, then check referrals from `search.brave.com`. Claude rewards factual density and specific numbers, which is why the Learn pages quote measured medians and counts.

### Gemini

Gemini uses Google's index and Knowledge Graph. The Google steps apply. A consistent organization name, URL, and `sameAs` links help entity resolution.

## The query set

Track these weekly in ChatGPT, Perplexity, Copilot, Gemini, and Google AI Overviews. Record the date, the engine, whether Aidentity is cited, and which competitors are cited.

1. what is an AI agent skill
2. how much context does a skill cost
3. how to grade a SKILL.md
4. are agent skills safe
5. Claude Code vs Cursor skills
6. where do Cursor skills live
7. best AI agent skills 2026
8. best Postgres agent skill
9. best code review skill
10. best research skill for Claude Code
11. how to install a skill in Claude Code
12. how to install a skill in Cursor
13. agent skill license
14. hosted vs index-only skills
15. AI agent skill token budget
16. SKILL.md validator
17. agent skill directory
18. skills.sh alternative
19. AI agent skill quality
20. MCP server for skill discovery

## Weekly checklist

1. Run `node scripts/check-ai-surface.js https://aidentity.dev`.
2. Check Bing Webmaster Tools, including the AI Performance report when available.
3. Search the query set and log citations in a dated table.
4. Publish or update one answer-first page or one data view.
5. Refresh the `verified.json` dates with `node scripts/verify-sources.js`.
6. Post one concrete finding, chart, or comparison to a developer community. Link the page, not the homepage.

## Measurement

- Referrals from `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`, and `claude.ai`.
- Branded search volume for "Aidentity".
- Citations in AI answers, recorded by hand with a date.
- GitHub stars, forks, and `npx aidentity` installs.
- Inbound links from launch posts and directories.

Use UTM parameters on launch links so referrals are attributable. Do not invent a citation-share number from a vendor study; record what you actually see.

## What not to do

- Do not write separate content for AI engines. Google treats that as scaled content abuse, and the other engines do not need it.
- Do not block search crawlers while allowing training crawlers. Search visibility is the point.
- Do not generate FAQ pages with questions nobody asks. The schema must match visible, useful answers.
- Do not claim a grade is a benchmark of task quality. It is a structural score.
- Do not buy links or join link exchanges.
- Do not present index-only entries as installable.

## Skills used

The work used skills that are themselves in the catalog:

- [AI SEO](https://akshatnaruka.github.io/aidentity/skills/marketingskills/ai-seo/) for the engine-by-engine checklist and content patterns.
- [SEO audit](https://akshatnaruka.github.io/aidentity/skills/marketingskills/seo-audit/) for crawlability, indexation, and on-page checks.
- [Programmatic SEO](https://akshatnaruka.github.io/aidentity/skills/marketingskills/programmatic-seo/) for the source, task, and skill page templates.
- [GrillMe](https://akshatnaruka.github.io/aidentity/skills/mattpocock/productivity/grill-me/) for the one-question-at-a-time plan review.
- [Research](https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/research/) for primary-source verification.
- [To spec](https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/to-spec/) for turning the discussion into this document.

## Long-tail coverage

The catalog hosts what it can redistribute and links the rest. Use the read-only skills.sh lookup to find a missing skill and print a pointer template:

```bash
node scripts/skills-sh.js search "grill" --limit 5
node scripts/skills-sh.js get mattpocock/skills/grill-me
```

A pointer records metadata only. It never copies the upstream file, never carries a grade, and never becomes installable without a license review.
