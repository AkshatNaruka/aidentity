---
type: TaskPower
title: "Fix a bug"
resource: https://akshatnaruka.github.io/aidentity/powers/fix-a-bug/
timestamp: 2026-12-06
---

# Fix a bug

Reproduce a failure, find its cause, and verify a focused fix. This guided workflow connects 3 Aidentity resources to explicit acceptance checks. It does not launch agents or install files automatically.

## Workflow Steps

1. **Reproduce the failure:** Read the project instructions. Record the failing behavior and the command that reproduces it. Add a focused failing test when the project has a suitable harness.
2. **Find the cause:** Trace inputs and state through the failing path. Explain the evidence for the cause before proposing a change.
3. **Make a focused fix:** Change the smallest responsible code path. Preserve unrelated edits and avoid mixing refactors into the repair.
4. **Verify and review:** Run the reproduction and relevant regression checks. Review the diff and report the observed results and any untested conditions.

## Acceptance Checks

- A recorded reproduction fails before the change and passes after it.
- Relevant project checks pass, or remaining failures are explained with evidence.
- The final report names changed files, commands run, and proof boundaries.

## Included Resources

- [systematic-debugging](https://akshatnaruka.github.io/aidentity/skills/obra-superpowers/systematic-debugging/) (skill, MIT)
- [debugger](https://akshatnaruka.github.io/aidentity/library/agent/debugger/) (agent, MIT)
- [reviewer](https://akshatnaruka.github.io/aidentity/library/agent/reviewer/) (agent, MIT)
