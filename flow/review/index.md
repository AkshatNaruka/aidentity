# Review the diff

**Use this step when** Check the change against the spec and your standards.

Review is where the spec, the tests and the diff meet. It needs the spec, not just the patch.

## Use this step

- Canonical: code-review (grade D, 1,647 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/engineering/code-review`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/code-review/
- Note: code-review grades D. addyosmani's review skill grades B; receiving-code-review grades B for the reviewer's side.

## Higher-graded alternatives

| Skill | Grade | Tokens | Licence | Source | Install |
|-------|-------|--------|---------|--------|---------|
| code-review-and-quality | B | 5,139 | MIT | addyosmani/agent-skills | `npx aidentity add addyosmani/code-review-and-quality` |
| receiving-code-review | B | 1,551 | MIT | obra/superpowers | `npx aidentity add obra-superpowers/receiving-code-review` |

## It's working if

- Each finding has a trigger, a location, and a consequence.
- Confirmed findings are separated from open questions.
- The review states which spec requirements it verified.

## Worked example: A finding review can act on

### Before

```text
Review: 'Looks fine, maybe add some tests.'
```

### After

```text
FINDING: toggleDigest writes the user record without awaiting save(); a failure is silent.
Location: src/settings/store.ts:42. Spec: acceptance check 1.
Consequence: the flag appears on but is lost on reload.
QUESTION: should save() be fire-and-forget for offline use?
```

Trigger, location, consequence, and the spec line it breaks.

## FAQ

### Is there a higher-graded skill for review the diff?

code-review-and-quality grades B (5,139 tokens, MIT). code-review grades D. addyosmani's review skill grades B; receiving-code-review grades B for the reviewer's side.
### How much context does review the diff cost?

The canonical skill costs 1,647 tokens; the higher-graded alternative costs 5,139. Costs are the measured total from the grader, not a marketing figure.

Previous: [Implement test-first](https://akshatnaruka.github.io/aidentity/flow/implement/)
Next: [Retro and hand off](https://akshatnaruka.github.io/aidentity/flow/retro/)
