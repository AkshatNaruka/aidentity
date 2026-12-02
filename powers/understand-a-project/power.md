---
type: TaskPower
title: "Understand a project"
resource: https://akshatnaruka.github.io/aidentity/powers/understand-a-project/
timestamp: 2026-12-02
---

# Understand a project

Map an unfamiliar codebase and produce a reviewable first task. This guided workflow connects 3 Aidentity resources to explicit acceptance checks. It does not launch agents or install files automatically.

## Workflow Steps

1. **Read the project:** Read AGENTS.md and nested instructions, README, package/build files, and relevant entry points. Inspect the working tree before proposing edits.
2. **Map the workflow:** Identify state owners, data boundaries, development commands, and the smallest useful task. Verify commands from project files rather than guessing.
3. **Write the first plan:** Return a short architecture map and a first task with exact files, acceptance checks, and risks. Use the memory template only for project decisions the owner wants to retain; do not collect private transcripts.

## Acceptance Checks

- The architecture map points to real files and commands.
- The first task is small enough to review and has a concrete acceptance check.
- Unknowns, existing edits, and required decisions are stated explicitly.

## Included Resources

- [planner](https://akshatnaruka.github.io/aidentity/library/agent/planner/) (agent, MIT)
- [Project memory](https://akshatnaruka.github.io/aidentity/library/memory/project-memory/) (memory, MIT)
- [grill-with-docs](https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/grill-with-docs/) (skill, MIT)
