# MCP server

`aidentity` ships a stdio [Model Context Protocol](https://modelcontextprotocol.io) server. It reads the same `registry/catalog.json` the site and CLI use, exposes 16 tools, and never writes to stdout except JSON-RPC frames.

If a client shows `failed: MCP connection closed`, the answer is almost always one of three things: the configured path no longer exists, the command needs a Node binary that is not on a GUI PATH, or the checkout was mid-rebase when Node tried to `require()` it. `aidentity mcp doctor` reports which one.

## Two-minute setup

```bash
npx aidentity mcp install   # writes the stable launcher, points every detected client at it
npx aidentity mcp doctor    # replays a real session against every client's own command
```

`install` is idempotent and backs up each config it edits (`<file>.bak-<timestamp>`). Restart the clients afterwards; MCP servers are started at client launch.

## What the launcher is for

Client configs point at one small shell script, not at a package path:

```
~/.aidentity/bin/aidentity-mcp     # resolves Node, then execs the launcher
~/.aidentity/lib/mcp-launcher.cjs  # picks a healthy install, loads its cli/mcp.js
~/.aidentity/logs/mcp.log          # which install served, and why a start failed
```

At start the launcher checks candidates in order and serves the first healthy one: `$AIDENTITY_ROOT`, its own checkout, the global npm install, the snapshot at `~/.local/share/aidentity-stable`, then any checkout. A candidate is unhealthy when a runtime module is missing, a file still has `<<<<<<<` conflict markers, `registry/catalog.json` does not parse, or a merge, rebase, cherry-pick, or revert is in progress.

Two things this buys you:

- Editing, rebuilding, or reverting the repository cannot break an agent that is already configured. If the checkout is unhealthy, the launcher serves the last good copy.
- GUI-launched clients inherit `PATH=/usr/bin:/bin`, where no Homebrew, volta, or nvm Node exists. The shell launcher checks absolute paths before falling back to `PATH`.

## Client configs

`aidentity mcp install` writes whichever of these files exist. The value is the same everywhere: command `~/.aidentity/bin/aidentity-mcp`, no arguments.

| Client | File | Shape |
| --- | --- | --- |
| Claude Code | `~/.claude.json` | `mcpServers.aidentity` |
| Cursor | `~/.cursor/mcp.json` | `mcpServers.aidentity` |
| Gemini CLI | `~/.gemini/settings.json` | `mcpServers.aidentity` |
| Antigravity | `~/.gemini/config/mcp_config.json`, `~/.gemini/antigravity/mcp_config.json` | `mcpServers.aidentity` |
| Pi | `~/.pi/agent/mcp.json` | `mcpServers.aidentity` |
| opencode | `~/.config/opencode/opencode.jsonc` | `mcp.servers.aidentity`, `command` is an array |
| Codex CLI | `~/.codex/config.toml` | `[mcp_servers.aidentity]` |

JSON and TOML files are re-parsed after the patch. If the result no longer parses, the backup is restored and the command fails instead of leaving a broken config. opencode's JSONC file is patched in place so comments survive.

## Tools

Read-only:

- `requires_skill(task, budget, agent, min_grade, limit)`: minimal security-verified skill set that fits within a context token budget, with grades and match reasons
- `attest(skill_id, sha256, global)`: proves grade, security status, SHA-256 hashes, `skills.lock` match, and local disk drift
- `search_skills(query, limit)`
- `recommend(task, limit)`
- `get_skill(id)`: metadata, quality grade, context split, plus the full `SKILL.md`
- `list_bundles()`
- `search_resources(query, type, limit)`
- `get_resource(id)`
- `list_powers()`, `get_power(id)`
- `list_roles()`, `find_skills_for_task(task, limit)`
- `verify_skill_security(id)`, `installed_skills(global, platform)`

Write, dry-run by default:

- `setup_role(role, profile, platform, dry_run)`
- `install_skill(id, platform, global, dry_run)`: writes only when `dry_run: false`
- `remove_skill(id, platform, global, dry_run)`: same contract
- `doctor(global, platform)`

Resources: `aidentity://registry/summary`, `aidentity://security/summary`, and one per skill.

## Protocol behavior

- Notifications (`notifications/*`, and any frame without an `id`) are never answered. Replying to one is a protocol violation that makes some clients close the connection.
- `initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/read`, `prompts/list`, and `resources/templates/list` respond. Unknown methods return `-32601`; unparseable input returns `-32700`; an unknown tool returns a tool error, not a disconnect.
- A broken stdout pipe, uncaught exception, or unhandled rejection is logged to stderr and the process keeps serving. One bad tool call does not end the session.
- The server does not read the working directory, so it behaves the same whatever folder the client started in.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `MCP connection closed` | `aidentity mcp doctor`, which replays `initialize`, `tools/list`, and a registry tool call against the exact command in each config |
| Works in a terminal, fails in the app | The app's `PATH` is smaller. Use the shell launcher; it resolves Node by absolute path |
| Fails only while rebasing | `aidentity mcp install` once, then the launcher serves the last good snapshot instead |
| Worked, then stopped after an upgrade | `cat ~/.aidentity/logs/mcp.log`; the last lines name the install that served and the load error |
| Client shows tools but they error | Run `node cli/mcp.js < /dev/null` and a single `tools/call`; the registry may be mid-write |

`aidentity mcp doctor --json` prints every check per client, which is the useful form for bug reports.
