# Frame the work

**Use this step when** Interview the idea until every assumption is a decision.

Most bad code starts as an unstated assumption. Grilling settles the whole frontier of decisions in rounds, before a spec exists.

## Use this step

- Canonical: grilling (grade C, 497 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/productivity/grilling`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/productivity/grilling/
- Entry point: grill-me (grade F, 39 tokens) — install `npx aidentity add mattpocock/productivity/grill-me`
- Note: grill-me is the stateless entry point. It grades F (39 tokens) because it delegates to grilling (C, 497 tokens); install both.

## Higher-graded alternatives

No same-job skill in the registry grades higher than the canonical pick today.

## It's working if

- Every assumption is written down as a decision.
- You disagreed at least once; a session with no pushback settled nothing.
- The frontier is empty: no branch is left as an unstated assumption.

## Worked example: One question that settles a branch

### Before

```text
ASSISTANT: I'll build a settings page with a sidebar, dark mode, and email notifications.
USER: ok
```

### After

```text
ASSISTANT: Before I plan: (1) Does 'notifications' mean email, in-app, or both? (2) Is dark mode required or a stretch goal? (3) Can a user change settings twice a day?
USER: both; stretch; yes.
DECISION: settings = email + in-app, dark mode deferred, user-editable.
```

The second session turns three assumptions into decisions before a spec exists.

## FAQ

### Is there a higher-graded skill for frame the work?

No same-job skill in the registry grades higher than the canonical pick today. grill-me is the stateless entry point. It grades F (39 tokens) because it delegates to grilling (C, 497 tokens); install both.
### How much context does frame the work cost?

The canonical skill costs 497 tokens. Costs are the measured total from the grader, not a marketing figure.

Previous: [The flow](https://akshatnaruka.github.io/aidentity/flow/)
Next: [Research the facts](https://akshatnaruka.github.io/aidentity/flow/research/)
