# Retro and hand off

**Use this step when** Turn the session into repo improvements and a clear handoff.

A session that ends without a note repeats its mistakes. Retro names the repo changes; handoff lets the next agent continue.

## Use this step

- Canonical: retro (grade F, 847 tokens, MIT, mattpocock/skills)
- Install: `npx aidentity add mattpocock/in-progress/retro`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/in-progress/retro/
- Entry point: handoff (grade F, 224 tokens) — install `npx aidentity add mattpocock/productivity/handoff`
- Note: retro and handoff are in progress and grade F. agent-brain grades A: it turns past sessions into reviewed improvements.

## Higher-graded alternatives

| Skill | Grade | Tokens | Licence | Source | Install |
|-------|-------|--------|---------|--------|---------|
| agent-brain | A | 2,267 | MIT | AkshatNaruka/aidentity | `npx aidentity add aidentity/agent-brain` |

## It's working if

- The retro names concrete repo improvements, not generalities.
- A handoff file lets another agent continue without asking.
- No assumption from the session is left unstated.

## Worked example: A retro that changes the repo

### Before

```text
Retro: 'Good session. Communication was clear.'
```

### After

```text
RETRO
- The store test missed a save() failure; add a failing-save case to the shared test helper.
- digestEmail defaults live in two files; move to one constant.
HANDOFF: tickets 2-4 remain; see tickets.md.
```

Concrete repo changes plus a handoff another agent can continue from.

## FAQ

### Is there a higher-graded skill for retro and hand off?

agent-brain grades A (2,267 tokens, MIT). retro and handoff are in progress and grade F. agent-brain grades A: it turns past sessions into reviewed improvements.
### How much context does retro and hand off cost?

The canonical skill costs 847 tokens; the higher-graded alternative costs 2,267. Costs are the measured total from the grader, not a marketing figure.

Previous: [Review the diff](https://akshatnaruka.github.io/aidentity/flow/review/)
Next: [The flow](https://akshatnaruka.github.io/aidentity/flow/)
