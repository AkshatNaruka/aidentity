# Search and AI Visibility Runbook (2026)

The site ships its own discovery surfaces. The steps below need a human account.

## Automated surfaces

| Surface | What it does |
|---|---|
| `sitemap.xml` | Every page, regenerated on each build |
| `robots.txt` | Allows search engines and names AI crawlers explicitly |
| `llms.txt` | Concise index for LLMs per llmstxt.org |
| `llms-full.txt` | Full resource index for LLMs |
| `ai.txt` | Citation and usage preferences for AI systems |
| `pricing.md` | Pricing and licensing summary |
| `okf/` | Open knowledge files |
| `openapi.json` | Machine-readable API description |
| `.well-known/ai-catalog.json` | AI catalog manifest |
| `.well-known/mcp.json` | MCP server descriptor |
| `feed.xml` | RSS for new and updated entries |
| `feed.json` | JSON Feed 1.1 mirror |
| IndexNow | Deploy pings Bing, Yandex, Seznam, Naver with every URL |

## Owner one-time setup

1. Google Search Console. Add `https://akshatnaruka.github.io/aidentity/` as a URL-prefix property. Verify via the HTML tag by setting `GOOGLE_SITE_VERIFICATION` and adding the meta tag in `site/build.js`. Submit `sitemap.xml`.
2. Bing Webmaster Tools. Add the site, import from Search Console, submit the sitemap. IndexNow is already wired. Open the AI Performance report for Copilot and ChatGPT Search visibility.
3. Brave Search. Submit the URL for Claude-facing discovery.
4. Yandex Webmaster. Submit the same sitemap. IndexNow covers submission.
5. GitHub repo. Set topics, description, and social preview. Upload `site/assets/og.png` (1200x630) under Settings -> Social preview. The API does not expose this.
6. Custom domain migration. If `aidentity.dev` is bought, point it at Pages, set `SITE_URL` in `.github/workflows/deploy-pages.yml`, keep old URLs redirecting, and update `CITATION.cff` and README links.

## Tier-4 MCP and agent directory submissions

Aidentity ships an MCP server (`cli/mcp.js`) and a CLI published to npm, so the agent and MCP directories are the primary channel.

1. Official MCP Registry via `mcp-publisher` CLI. Seeds PulseMCP and Glama.
2. Smithery.
3. Glama.
4. PulseMCP.
5. awesome-mcp-servers (GitHub PR).
6. awesome-claude-code.
7. awesome-cursor.
8. awesome-opencode.
9. npm package page. Optimize README, keywords, and homepage.

## Post-deploy verification

```bash
curl -s https://akshatnaruka.github.io/aidentity/robots.txt
curl -s https://akshatnaruka.github.io/aidentity/sitemap.xml | grep -c "<loc>"
curl -s https://akshatnaruka.github.io/aidentity/ai.txt
curl -s https://akshatnaruka.github.io/aidentity/llms.txt | head -20
curl -s https://akshatnaruka.github.io/aidentity/.well-known/mcp.json
node scripts/indexnow.js --dry-run
```

Expect 200 responses and a non-zero URL count. Run `node scripts/indexnow.js` after a successful deploy to ping search engines.
