# Write the spec

**Use this step when** Turn the agreed conversation into a written spec with acceptance.

A spec is the contract the rest of the flow reviews against. If it is not written down, review has nothing to check.

## Use this step

- Canonical: to-spec (grade D, 761 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/engineering/to-spec`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/to-spec/
- Note: to-spec grades D because it is short and delegates structure to context. prd-to-tasks grades A and produces an executable task list.
- Task path: https://akshatnaruka.github.io/aidentity/tasks/writing/

## Higher-graded alternatives

| Skill | Grade | Tokens | Licence | Source | Install |
|-------|-------|--------|---------|--------|---------|
| prd-to-tasks | A | 2,088 | MIT | lukedj78/dev-flow | `npx aidentity add lukedj78-dev-flow/prd-to-tasks` |

## It's working if

- The spec states the problem, non-goals, and acceptance checks.
- Every requirement is testable.
- The spec links the research file it relies on.

## Worked example: A spec review can check

### Before

```text
## Settings
Add a settings page. It should be good and fast.
```

### After

```text
## Settings
Problem: users cannot turn off email digests.
Non-goals: theme, profile photo.
Acceptance:
- Toggle persists after reload.
- Digest send respects the flag within 1 minute.
- No change for users who never opened settings.
```

Every line is testable, so review has something to check.

## FAQ

### Is there a higher-graded skill for write the spec?

prd-to-tasks grades A (2,088 tokens, MIT). to-spec grades D because it is short and delegates structure to context. prd-to-tasks grades A and produces an executable task list.
### How much context does write the spec cost?

The canonical skill costs 761 tokens; the higher-graded alternative costs 2,088. Costs are the measured total from the grader, not a marketing figure.

Previous: [Research the facts](https://akshatnaruka.github.io/aidentity/flow/research/)
Next: [Split into tickets](https://akshatnaruka.github.io/aidentity/flow/tickets/)
