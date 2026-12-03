# Aidentity launch kit

Status: draft copy for the implemented web/CLI/MCP discovery experience. Publish after the corresponding website and source release are available and existing provenance discrepancies have been reviewed. Nothing below has been posted or sent.

## Positioning

Check any AI skill before you install it. A free, open-source check on AI agent skills with 12-signal grades, 7-gate static scans, and measured context cost. Find skills, instructions, agents, scripts, and tools together; inspect their source; follow a task guide; and preview a local setup.

Primary action: open a task guide and complete its first concrete step. Secondary action: inspect and save a resource selection. The differentiation to test is deliberate selection across formats with visible provenance. Complete cross-agent lifecycle management remains a future product hypothesis.

## Short repository description

Check any AI skill before you install it. Skills, instructions, scripts, task guides, CLI, and MCP, with visible sources and licenses.

Suggested repository topics, for maintainer review: `ai-agents`, `agent-skills`, `agents-md`, `developer-tools`, `mcp`, `claude-code`, `codex`, `cursor`, `gemini-cli`, `opencode`. These settings have not been changed remotely.

## Release description

Aidentity now has a task-first website and one library across resource formats.

You can search skills, agent definitions, project instructions, scripts, tools, and more; inspect their sources and licenses; and save a small selection to share. Three guided powers cover fixing a bug, reviewing a change, and understanding a project. The website, CLI, and MCP read the same catalog and task definitions.

Start with a task guide, or preview a software-engineering setup with:

```bash
npx aidentity setup software-engineer --agent claude --dry-run
```

New checkout commands include `node cli/index.js resources`, `node cli/index.js powers`, and read-only MCP discovery. These become npm commands when a release containing them is published.

The website does not write project files. Static scans and digests are evidence to inspect, not guarantees. A unified update/restore engine remains planned.

## X draft

I’m building Aidentity as a resource library for AI agents: skills, instructions, agents, scripts, and tools in one place.

The new flow starts with a task, shows the resources and their sources, and gives you a setup preview. You can save and share a small selection.

Three guides to try: fix a bug, review a change, understand a project.

I’d like feedback on the first task you try, especially where the setup gets confusing.

Site: https://akshatnaruka.github.io/aidentity/
Source: https://github.com/AkshatNaruka/aidentity

## Show HN draft

Title: Show HN: Aidentity, a resource library for AI agents with task guides and MCP

I kept finding useful agent resources spread across repositories and formats. Aidentity puts the metadata in a generated catalog with attribution, license, and distribution status.

The web app searches the whole library and lets you save/share a selection. Three task guides combine existing resources with workflows and acceptance checks. CLI and local stdio MCP use the same definitions. A role setup can be previewed before applying files locally.

The current scope is discovery, task guidance, and setup previews. It does not provide a sandbox, universal hook support, or complete update/restore management. Static checks cannot guarantee agent behavior.

There is a small before/after bug fixture in the repo so the first task has inspectable evidence. It is not a model benchmark.

I’m interested in which task you tried, whether the recommended resources fit, and what stopped you from completing the setup.

## A reproducible demonstration

1. Open the homepage and choose “Fix a bug.” Read its workflow and resources.
2. Open the library. Search “project memory,” inspect the native template, and save it.
3. Save a debugging resource too, then copy the selection link. Open the link in another browser profile to verify the public IDs resolve.
4. Open Setup. Choose a client and role. Copy the dry-run command and run it in a temporary project.
5. Run `node examples/first-task/run-trial.js` from a checkout. Show the actual failure-before and pass-after result.
6. State the boundary: selections are metadata, task guides are instructions, and a local preview is not an installation.

Use the actual homepage/library screenshots and exact current command output. Do not invent a success rate, time savings, customer quote, or star count.

## First exposure cycle

Maintainer owns a release note, a short demo using the sequence above, and a request for five volunteers who already use a coding agent. Start with the repository and one relevant community where self-promotion is allowed. Ask for task reports rather than stars. Seek upstream author feedback with credit and without implying endorsement.

For each consenting volunteer, record the selected task, agent/version, first confusing step, completion or failure, and what they would return to use. Do not collect private prompts, code, memory, or credentials. Observe a second use after a week before making retention claims.

After ten observed task attempts, review the failure reasons. Improve the largest obstacle before increasing exposure. Treat GitHub stars as an awareness signal; setup completion and repeat use determine product priorities.

Publishing, outreach, paid spending, repository settings, and release creation require explicit execution instructions. This file prepares the materials without performing those external actions.
