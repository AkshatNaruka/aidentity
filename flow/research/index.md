# Research the facts

**Use this step when** Answer the open question from primary sources, in a cited file.

Delegated reading keeps your context clean and leaves a document you can react to, hand to another agent, or throw away.

## Use this step

- Canonical: research (grade C, 199 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/engineering/research`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/research/
- Note: No same-job skill in the registry grades higher today. The honest limit: research files go stale, so keep them out of long-lived docs and re-run when the fact changes.
- Task path: https://akshatnaruka.github.io/aidentity/tasks/research/

## Higher-graded alternatives

No same-job skill in the registry grades higher than the canonical pick today.

## It's working if

- Exactly one new Markdown file appears, with a link on every claim.
- Two links followed at random land on primary sources, not a blog's account.
- Exactly one background task started; a duplicate is the nesting bug.

## Worked example: A research file that survives review

### Before

```text
Research doc: 'JWT refresh is basically fine, everyone uses it.'
Links: none.
```

### After

```text
## Does our token refresh survive clock skew?

Claim: refresh fails if the server clock drifts more than 30 s [RFC 6749 section 5.1].
Source: https://www.rfc-editor.org/rfc/rfc6749#section-5.1
Open: test with a 45 s skew.
```

One file, one claim per line, a link on each. No recursive subagents.

## FAQ

### Is there a higher-graded skill for research the facts?

No same-job skill in the registry grades higher today. The honest limit: research files go stale, so keep them out of long-lived docs and re-run when the fact changes.
### How much context does research the facts cost?

The canonical skill costs 199 tokens. Costs are the measured total from the grader, not a marketing figure.

Previous: [Frame the work](https://akshatnaruka.github.io/aidentity/flow/frame/)
Next: [Write the spec](https://akshatnaruka.github.io/aidentity/flow/spec/)
