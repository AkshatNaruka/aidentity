---
type: AgentClientHub
title: "GitHub Copilot AI Agent Skills & Setup"
resource: https://akshatnaruka.github.io/aidentity/agents/github-copilot/
timestamp: 2026-12-03
---

# GitHub Copilot AI Agent Skills & Setup

GitHub's coding assistant across VS Code, JetBrains, and CLI supporting repository instructions, prompt files, .github/skills, and MCP tools.

- Skill directory: `.github/skills`
- Project instructions: `.github/copilot-instructions.md / AGENTS.md`
- MCP configuration: `.vscode/mcp.json`
- Hosted installable skills: 531 (plus 41 upstream reference-only entries)
- Dry-run setup preview: `npx aidentity setup software-engineer --agent copilot --profile individual --dry-run`
- Capability note: Skill placement targets .github/skills; verify native custom-instruction, prompt-file, and MCP support in your IDE host.

## Starter Skills

- [systematic debugging](https://akshatnaruka.github.io/aidentity/skills/obra-superpowers/systematic-debugging/) (`obra-superpowers/systematic-debugging`, MIT): Use when encountering any bug, test failure, or unexpected behavior, before proposing fixes
- [code review](https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/code-review/) (`mattpocock/engineering/code-review`, MIT): Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes: Standards (does the code follow this repo's documented coding standards?) and Spec (does the code match what the originating issue/spec asked for?). Runs both reviews in parallel sub-agents and reports them side by side. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to "review since X".
- [tdd](https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/tdd/) (`mattpocock/engineering/tdd`, MIT): Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
- [planning and task breakdown](https://akshatnaruka.github.io/aidentity/skills/addyosmani/planning-and-task-breakdown/) (`addyosmani/planning-and-task-breakdown`, MIT): Breaks work into ordered tasks. Use when you have a spec or clear requirements and need to break work into implementable tasks. Use when a task feels too large to start, when you need to estimate scope, or when parallel work is possible.
- [security and hardening](https://akshatnaruka.github.io/aidentity/skills/addyosmani/security-and-hardening/) (`addyosmani/security-and-hardening`, MIT): Hardens code against vulnerabilities. Use when handling user input, authentication, data storage, or external integrations. Use when building any feature that accepts untrusted data, manages user sessions, or interacts with third-party services. Use when personal data or privacy compliance (GDPR, CCPA) is involved.
- [ai seo](https://akshatnaruka.github.io/aidentity/skills/marketingskills/ai-seo/) (`marketingskills/ai-seo`, MIT): When the user wants to optimize content for AI search engines, get cited by LLMs, or appear in AI-generated answers. Also use when the user mentions 'AI SEO,' 'AEO,' 'GEO,' 'LLMO,' 'answer engine optimization,' 'generative engine optimization,' 'LLM optimization,' 'AI Overviews,' 'optimize for ChatGPT,' 'optimize for Perplexity,' 'AI citations,' 'AI visibility,' 'zero-click search,' 'how do I show up in AI answers,' 'LLM mentions,' 'optimize for Claude/Gemini,' 'llms.txt,' 'llms-full.txt,' 'OKF,' 'Open Knowledge Format,' 'knowledge bundle,' 'agent-readable site,' 'agent readiness,' 'is my site agent-ready,' 'WebMCP,' 'do listicles still work for AI,' 'ChatGPT stopped citing comparison pages,' 'how do LLMs see our brand,' 'LinkedIn for AEO,' or 'AI citation format shift.' Use this whenever someone wants their content to be cited or surfaced by AI assistants and AI search engines. For traditional technical and on-page SEO audits, see seo-audit. For structured data implementation, see schema.
