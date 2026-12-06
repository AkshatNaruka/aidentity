# Claude Code vs Cursor vs Codex: where AI skills live

**Short answer:** The SKILL.md format is portable, but each client reads a different directory: .claude/skills, .cursor/skills, .codex/skills, .gemini/skills, .opencode/skills, and .github/skills. Markdown instructions transfer; slash commands, hooks, subagents, and tool permissions do not.

The format is shared. The runtime is not. A skill that works in one client can be ignored, partially supported, or interpreted differently in another.

# Where each client looks

| Client | Skill folder | Primary project file |
|---|---|---|
| Claude Code | `.claude/skills` | `CLAUDE.md` |
| Cursor | `.cursor/skills` | `.cursor/rules` or `AGENTS.md` |
| Codex | `.codex/skills` | `AGENTS.md` |
| Gemini CLI | `.gemini/skills` | `GEMINI.md` or `AGENTS.md` |
| OpenCode | `.opencode/skills` | `AGENTS.md` |
| GitHub Copilot | `.github/skills` | `.github/copilot-instructions.md` |

A file in the right folder is necessary, not sufficient. Check the client's documentation for the fields it actually reads.

# What transfers

- The `SKILL.md` body and its Markdown structure.
- The name and description, if the client uses them for routing.
- References and scripts, if the client resolves relative paths.
- The license and provenance, which travel with the content.

# What does not transfer

- **Slash commands**: client-specific invocation.
- **Hooks**: lifecycle events differ.
- **Subagents**: orchestration is client-specific.
- **Tool permissions**: each client has its own allowlist.
- **Discovery rules**: some clients scan project folders, others use a global registry.

# Install for a specific client

Aidentity writes to the folder you choose:

```bash
npx aidentity add <skill-id> --agent claude --dry-run
npx aidentity add <skill-id> --agent cursor --dry-run
npx aidentity add <skill-id> --agent codex --dry-run
```

Remove `--dry-run` after the preview. The dry run prints the destination and the files it would write.

# How to test portability

1. Install the skill for client A and run the task.
2. Install the same skill for client B on a branch.
3. Run the same task with the same repository state.
4. Compare the diff, the tests, and the time.
5. Record the client version. A passing test on one version is not a guarantee for the next.

# Sources

- Anthropic, [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills)
- Cursor, [rules](https://docs.cursor.com/context/rules)
- OpenAI, [Codex](https://developers.openai.com/codex/)
- GitHub, [repository custom instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions)
- Google, [Gemini CLI](https://github.com/google-gemini/gemini-cli)

# Frequently asked questions

## Can I use the same skill folder for every client?

No. The clients read different directories. You can keep one source copy and install it into each client's folder, which is what the Aidentity CLI does with --agent. Do not assume that one folder is discovered by all clients.

## Do Claude Code skills work in Cursor?

The Markdown instructions can work if Cursor reads the file, but the folder and the runtime features differ. Slash commands, hooks, and subagents do not transfer. Test the skill in Cursor before relying on it.

## Which client has the most complete skill support?

That changes with releases. Check the current documentation for each client and test the fields you depend on. Aidentity records the folder convention, not a promise of feature parity.

## Does Aidentity install to a global or project directory?

The CLI writes to the project directory for the agent you select. Run it from the repository root and inspect the dry-run preview before applying.

## What about GitHub Copilot?

Copilot reads .github/skills for skills and .github/copilot-instructions.md for repository instructions. The same portability caveat applies: the file location does not guarantee that every field is honored.

# Related

- [What is an AI agent skill?](https://akshatnaruka.github.io/aidentity/learn/what-is-an-agent-skill/)
- [How to choose an agent skill](https://akshatnaruka.github.io/aidentity/learn/how-to-choose-an-agent-skill/)
- [How the 12-signal grade works](https://akshatnaruka.github.io/aidentity/learn/how-to-grade-a-skill/)
