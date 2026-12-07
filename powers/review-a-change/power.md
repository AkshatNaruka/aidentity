---
type: TaskPower
title: "Review a change"
resource: https://akshatnaruka.github.io/aidentity/powers/review-a-change/
timestamp: 2026-12-07
---

# Review a change

Review a diff against its requirements and report actionable findings. This guided workflow connects 3 Aidentity resources to explicit acceptance checks. It does not launch agents or install files automatically.

## Workflow Steps

1. **Set the review boundary:** Identify the exact base, head, task requirements, and project instructions. Read changed files and the behavior they call.
2. **Check behavior and standards:** Trace important inputs, error paths, and compatibility boundaries. Apply the included TypeScript rule only when the project uses TypeScript.
3. **Return useful findings:** Report concrete issues with file locations, triggers, impact, and a suggested fix. Separate confirmed findings from questions. Do not edit the code unless asked.

## Acceptance Checks

- The reviewed base/head and requirements are stated.
- Each finding has a concrete trigger, location, and consequence.
- If no issues are found, state the checks performed and remaining coverage gaps.

## Included Resources

- [code-review](https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/code-review/) (skill, MIT)
- [reviewer](https://akshatnaruka.github.io/aidentity/library/agent/reviewer/) (agent, MIT)
- [coding-style](https://akshatnaruka.github.io/aidentity/library/rule/typescript/coding-style/) (rule, MIT)
