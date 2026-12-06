# How much context does an AI agent skill cost?

**Short answer:** A skill costs the tokens in its `SKILL.md` body plus any reference files the agent loads. In this catalog the median hosted skill is 2,173 tokens and 90% are under 5,233 tokens. The cheapest A-grade skills start at 643 tokens.

Context is the budget every skill spends. A skill that costs 4,000 tokens is not free just because it is a Markdown file.

# How the token count is measured

Aidentity counts the UTF-8 bytes of the skill body and divides by four. That is a deterministic estimate, not a model tokenizer. It is close enough to compare skills and stable enough to track a budget.

The count excludes the YAML frontmatter and excludes reference files. When an agent opens `references/advanced.md`, that file adds its own tokens.

# The distribution in this catalog

| Measure | Tokens |
|---|---|
| Median hosted skill | 2,173 |
| 90th percentile | 5,233 |
| Cheapest A-grade skill | 643 |
| Most expensive of the five cheapest A-grade skills | 1,403 |

The five cheapest A-grade skills:

| Skill | Grade | Tokens | License |
|---|---|---|---|
| [verification-loop](https://akshatnaruka.github.io/aidentity/skills/everything-claude-code/verification-loop/) | A | 643 | undefined |
| [ingest-to-sqlite](https://akshatnaruka.github.io/aidentity/skills/emmapbingham-agentic-newsroom/ingest-to-sqlite/) | A | 1,100 | undefined |
| [eas-workflows](https://akshatnaruka.github.io/aidentity/skills/expo/eas-workflows/) | A | 1,214 | undefined |
| [dev-pr-description](https://akshatnaruka.github.io/aidentity/skills/abrahamferga-scrum-skills/dev-pr-description/) | A | 1,277 | undefined |
| [eval-harness](https://akshatnaruka.github.io/aidentity/skills/everything-claude-code/eval-harness/) | A | 1,403 | undefined |

A low number is not a quality score. A 300-token skill can be precise; a 3,000-token skill can be padded. The useful question is whether each section changes the agent's behavior.

# Always loaded versus on demand

There are three costs to separate:

1. **Discovery cost**: the name and description the client indexes. Usually small.
2. **Body cost**: the `SKILL.md` instructions loaded when the skill is selected.
3. **Reference cost**: files the agent opens only when a step calls for them.

Progressive disclosure moves detail from cost 2 to cost 3. That is why a skill with a large reference folder can still be cheap for a simple task.

# How to measure your own skill

Use the same grader the catalog uses:

```bash
npx aidentity check path/to/SKILL.md
```

Or paste the file into the [browser grader](https://akshatnaruka.github.io/aidentity/check/). Both return the token estimate and the 12-signal score. The browser grader never uploads the file.

# How to reduce a skill's cost

- Move long examples into `references/` and point to them from the step that needs them.
- Delete background the agent already knows.
- Replace repeated prose with a table or a checklist.
- Put stable project conventions in `AGENTS.md` once, not in every skill.
- Split a skill that covers two unrelated tasks.

Do not cut verification or failure modes to hit a number. Those sections are what make the skill useful.

# Sources

- This catalog, [registry.json](https://akshatnaruka.github.io/aidentity/registry.json) and [catalog.json](https://akshatnaruka.github.io/aidentity/catalog.json)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
- Agent Skills, [specification](https://agentskills.io/specification)

# Frequently asked questions

## Does the skill description count toward the token cost?

The body count on this page excludes frontmatter. In practice the client also indexes the name and description for routing, which is a small additional cost. The body is the large, variable part.

## Is dividing bytes by four accurate?

It is a deterministic estimate. Real tokenizers vary by model and by content, especially with code and non-English text. Use it to compare skills and set a budget, not to predict a provider invoice.

## How many tokens should a skill use?

There is no universal limit. In this catalog the median is 2,173 tokens and 90% are under 5,233. A focused workflow usually fits well below 2,000 tokens. A larger skill should justify the space with detail the agent cannot infer.

## Do reference files count?

Only when the agent opens them. That is the point of progressive disclosure: the body stays small and the reference cost is paid on the branch of the task that needs it.

## Can I see the token count before installing?

Yes. Every hosted skill page shows a measured count, and the CLI and browser grader return one for any SKILL.md. Use the dry-run install to inspect the files before applying them.

# Related

- [How the 12-signal grade works](https://akshatnaruka.github.io/aidentity/learn/how-to-grade-a-skill/)
- [How to choose an agent skill](https://akshatnaruka.github.io/aidentity/learn/how-to-choose-an-agent-skill/)
- [What is an AI agent skill?](https://akshatnaruka.github.io/aidentity/learn/what-is-an-agent-skill/)
