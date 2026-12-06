# Implement test-first

**Use this step when** Build each ticket with a failing test before the change.

Red-green-refactor is the only loop that proves the change does what the ticket says. A passing test you wrote after the code proves little.

## Use this step

- Canonical: tdd (grade C, 887 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/engineering/tdd`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/tdd/
- Entry point: implement (grade F, 108 tokens) — install `npx aidentity add mattpocock/engineering/implement`
- Note: implement grades F (108 tokens) because it is a thin entry point around tdd. Incremental-implementation grades B for multi-ticket work.

## Higher-graded alternatives

| Skill | Grade | Tokens | Licence | Source | Install |
|-------|-------|--------|---------|--------|---------|
| incremental-implementation | B | 2,377 | MIT | addyosmani/agent-skills | `npx aidentity add addyosmani/incremental-implementation` |

## It's working if

- A test fails before the change and passes after it.
- The change is the smallest one that passes.
- Refactors happen with tests green.

## Worked example: The test comes first

### Before

```text
// added feature
export function toggleDigest(user, on) {
  user.digestEmail = on;
}
```

### After

```text
// test first
test('toggleDigest round-trips', () => {
  const u = { digestEmail: true };
  toggleDigest(u, false);
  assert.equal(u.digestEmail, false);
});
// then the smallest change that passes
```

A test written after the code proves the code runs, not that it does the job.

## FAQ

### Is there a higher-graded skill for implement test-first?

incremental-implementation grades B (2,377 tokens, MIT). implement grades F (108 tokens) because it is a thin entry point around tdd. Incremental-implementation grades B for multi-ticket work.
### How much context does implement test-first cost?

The canonical skill costs 887 tokens; the higher-graded alternative costs 2,377. Costs are the measured total from the grader, not a marketing figure.

Previous: [Split into tickets](https://akshatnaruka.github.io/aidentity/flow/tickets/)
Next: [Review the diff](https://akshatnaruka.github.io/aidentity/flow/review/)
