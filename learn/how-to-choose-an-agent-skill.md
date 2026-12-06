# How to choose an AI agent skill

**Short answer:** Choose by task fit first, then license, then context cost, then structural grade. A high grade measures documentation quality, not task accuracy, so read the instructions and test the skill on a branch before you rely on it.

Most skill lists rank by installs. That tells you what is popular, not what fits your task, your license policy, or your context window. Use this order instead.

# 1. Define the task in one sentence

Write the job the agent must do: "review a Postgres migration for locking and index coverage" is usable. "Help with databases" is not. The task sentence becomes your search query and your acceptance test.

# 2. Shortlist three skills, not thirty

Search the [task pages](https://akshatnaruka.github.io/aidentity/tasks/) or the [library](https://akshatnaruka.github.io/aidentity/library/) and keep three candidates. Compare them on the same page. A short list forces a decision and keeps the context cost visible.

# 3. Check the license and the provenance

Open the source notes. You need to know:

- The upstream repository and author.
- The license, and whether it permits copying into your repository.
- Whether Aidentity hosts the content or only links it.

An index-only entry is still useful. It is not installable from Aidentity, and you must read it under the upstream terms.

# 4. Measure the context cost

A skill competes for the same window as your code, logs, and instructions. In this catalog the median hosted skill is **2,173 tokens**; the 90th percentile is **5,233 tokens**. A 5,000-token skill is not automatically bad, but it should earn the space.

# 5. Read the instructions and the scripts

Check four things:

1. Does the description say when to use it?
2. Are the steps specific enough to follow without guessing?
3. Does it say how to verify the result?
4. Does it ship scripts, and what do those scripts do?

If the skill includes a script that pipes a remote download into a shell, stop. That is a review finding, not a convenience.

# 6. Preview the install, then test on a branch

Every Aidentity install defaults to a dry run:

```bash
npx aidentity add <skill-id> --agent claude --dry-run
```

Inspect the destination and the diff. Remove `--dry-run` only after the preview matches what you expect. Then run the task on a branch and compare the result with the same task without the skill.

# What to ignore

- **Install counts**: popularity is not task fit.
- **A single letter grade**: the grade measures structure, not accuracy.
- **A long description**: length is not specificity.
- **A badge with no method**: ask what the badge measures before you trust it.

# A comparison you can reuse

| Question | Good answer | Warning sign |
|---|---|---|
| What task does it cover? | One named workflow | "Everything for developers" |
| When should it load? | Explicit trigger sentence | No trigger |
| How much context? | Measured token count | No number |
| Can I copy it? | Clear license | No license or "contact us" |
| Can I verify it? | Steps and expected output | No verification |
| Is it safe? | Readable scripts and scan record | Obfuscated or remote scripts |

# Sources

- This catalog, [registry.json](https://akshatnaruka.github.io/aidentity/registry.json) and [security.json](https://akshatnaruka.github.io/aidentity/security.json)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
- Agent Skills, [specification](https://agentskills.io/specification)

# Frequently asked questions

## Should I choose the highest-graded skill?

Not automatically. The grade measures 12 structural signals such as a specific description, steps, examples, verification, and a context budget. It does not measure whether the skill solves your task. Use the grade to filter out poorly formed skills, then test the shortlist.

## Is a lower token count always better?

No. A skill that is too short may omit verification or failure modes. The goal is the smallest skill that still changes the agent's behavior correctly. In this catalog the median is 2,173 tokens, which is a useful reference point rather than a target.

## Can I use a skill with an unclear license?

You can read it, but do not copy it into a repository or redistribute it. Aidentity keeps those entries index-only and links upstream. If you need to vendor it, ask the author for a license first.

## How do I test a skill without changing my project?

Install with --dry-run, inspect the preview, then apply it on a branch. Run the same task with and without the skill and compare the diff, the tests, and the time. Revert the branch if the skill does not improve the result.

## Do install counts matter at all?

They are a weak signal of popularity, not quality or fit. A skill with a million installs can still be wrong for your stack. Prefer task fit, a clear license, a measured token cost, and a readable procedure.

# Related

- [What is an AI agent skill?](https://akshatnaruka.github.io/aidentity/learn/what-is-an-agent-skill/)
- [How much context a skill costs](https://akshatnaruka.github.io/aidentity/learn/how-much-context-does-a-skill-cost/)
- [Are agent skills safe?](https://akshatnaruka.github.io/aidentity/learn/are-agent-skills-safe/)
