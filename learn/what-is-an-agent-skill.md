# What is an AI agent skill?

**Short answer:** An AI agent skill is a folder of instructions that an agent loads when a task matches its description. It usually contains a `SKILL.md` file with YAML frontmatter and a Markdown body, plus optional references and scripts. The format is portable across Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and Copilot.

A skill is not a model and not a plugin. It is a small, versioned instruction package that a host agent reads at the moment it needs it.

# What is inside a skill?

A typical skill has four parts:

- **Frontmatter**: a `name` and a `description`. The description is the routing signal: the agent uses it to decide whether to load the body.
- **Body**: the procedure, rules, examples, and verification steps in Markdown.
- **References**: optional files that hold detail the agent loads only when needed.
- **Scripts and assets**: optional helpers, templates, or fixtures the instructions can call.

A minimal skill is one file:

```markdown
---
name: postgres-review
description: Review Postgres schema changes for locking, indexes, and RLS. Use before merging a migration.
---

1. Read the migration and the affected queries.
2. Check lock duration, index coverage, and row-level security.
3. Report findings with file and line references.
```

# How is a skill different from a prompt or a rule?

| Artifact | When it loads | Scope | Can ship code |
|---|---|---|---|
| System prompt | Every request | Whole session | No |
| Project rule or `AGENTS.md` | Every request in the repo | Project conventions | No |
| Skill | Only when the description matches the task | One workflow | Yes, optional scripts |
| MCP server | When the client connects | Tools and data | Yes, a running service |

The practical difference is **context cost**. A rule is always in the window. A skill is loaded on demand, so a large reference file can exist without taxing every request.

# Where do agents look for skills?

| Client | Skill folder | Project file |
|---|---|---|
| Claude Code | `.claude/skills` | `CLAUDE.md` |
| Cursor | `.cursor/skills` | `.cursor/rules` or `AGENTS.md` |
| Codex | `.codex/skills` | `AGENTS.md` |
| Gemini CLI | `.gemini/skills` | `GEMINI.md` or `AGENTS.md` |
| OpenCode | `.opencode/skills` | `AGENTS.md` |
| GitHub Copilot | `.github/skills` | `.github/copilot-instructions.md` |

The folder name is a convention, not a runtime guarantee. A file in the right folder does not prove that a client supports every field in the skill.

# What does a skill cost?

In this catalog, the median hosted skill is **2,173 tokens** and 90% are under **5,233 tokens**. That is the body text, not the whole repository. A skill with a large `references/` folder can cost much more when the agent opens it.

Aidentity measures the bytes of the skill body and divides by four, a standard rough token estimate. It also records the static scan, the license, and a 12-signal structural grade. See [how much context a skill costs](https://akshatnaruka.github.io/aidentity/learn/how-much-context-does-a-skill-cost/) for the distribution.

# What the grade does and does not mean

The grade answers one question: **is this skill well-formed enough for an agent to route to it and follow it?** It checks the name, description, trigger, steps, examples, verification, failure modes, context budget, progressive disclosure, and license. It does not run the skill or measure task accuracy. A grade A skill can still be wrong for your task.

# Sources

- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
- Agent Skills, [specification](https://agentskills.io/specification)
- Anthropic, [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills)
- This catalog, [registry.json](https://akshatnaruka.github.io/aidentity/registry.json) and [sources.json](https://akshatnaruka.github.io/aidentity/sources.json)

# Frequently asked questions

## Is an AI agent skill the same as an MCP server?

No. A skill is instructions the agent loads into its context. An MCP server is a running service that exposes tools, resources, and prompts. A skill can tell an agent how to use an MCP server, but it does not replace one.

## Do agent skills run code?

They can. A skill may include scripts that the agent executes, so review every script before you install a skill from an untrusted source. Aidentity's static scan records evidence but does not sandbox execution.

## Are agent skills portable between Claude Code, Cursor, and Codex?

The SKILL.md instructions are portable. Each client reads a different folder, and features such as slash commands, hooks, subagents, and tool permissions do not transfer. See the client comparison for the exact directories.

## How many tokens does a typical skill use?

In this catalog the median hosted skill is 2,173 tokens and 90% are under 5,233 tokens. The number covers the skill body; reference files add more when the agent opens them.

## Does a skill need a license?

Yes, if you plan to copy or redistribute it. Aidentity only hosts skills whose upstream license permits redistribution. Missing, unverified, or proprietary licenses become index-only entries that link upstream.

# Related

- [How to choose an agent skill](https://akshatnaruka.github.io/aidentity/learn/how-to-choose-an-agent-skill/)
- [How much context a skill costs](https://akshatnaruka.github.io/aidentity/learn/how-much-context-does-a-skill-cost/)
- [How the 12-signal grade works](https://akshatnaruka.github.io/aidentity/learn/how-to-grade-a-skill/)
