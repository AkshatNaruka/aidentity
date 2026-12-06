# Split into tickets

**Use this step when** Cut the spec into small tickets an agent can finish alone.

Small tickets keep each agent run reviewable and keep a failure local instead of spreading it across the change.

## Use this step

- Canonical: to-tickets (grade D, 1,418 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/engineering/to-tickets`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/to-tickets/
- Note: to-tickets grades D. The alternatives grade B and A and carry the same job for a larger effort.

## Higher-graded alternatives

| Skill | Grade | Tokens | Licence | Source | Install |
|-------|-------|--------|---------|--------|---------|
| planning-and-task-breakdown | B | 2,641 | MIT | addyosmani/agent-skills | `npx aidentity add addyosmani/planning-and-task-breakdown` |
| prd-to-tasks | A | 2,088 | MIT | lukedj78/dev-flow | `npx aidentity add lukedj78-dev-flow/prd-to-tasks` |

## It's working if

- Each ticket can be built and reviewed on its own.
- Each ticket names files and an acceptance check.
- No ticket hides a design decision that belongs in the spec.

## Worked example: A ticket an agent can finish alone

### Before

```text
TICKET: Build settings.
```

### After

```text
TICKET: Persist the digest flag
Files: src/settings/store.ts, src/settings/Store.test.ts
Do: add digestEmail: boolean, default true.
Acceptance: store round-trips the flag; the test fails before the change.
```

Small, file-scoped, with its own acceptance check.

## FAQ

### Is there a higher-graded skill for split into tickets?

planning-and-task-breakdown grades B (2,641 tokens, MIT). to-tickets grades D. The alternatives grade B and A and carry the same job for a larger effort.
### How much context does split into tickets cost?

The canonical skill costs 1,418 tokens; the higher-graded alternative costs 2,641. Costs are the measured total from the grader, not a marketing figure.

Previous: [Write the spec](https://akshatnaruka.github.io/aidentity/flow/spec/)
Next: [Implement test-first](https://akshatnaruka.github.io/aidentity/flow/implement/)
