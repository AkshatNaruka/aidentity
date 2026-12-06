# How to grade an AI agent skill

**Short answer:** Aidentity grades a skill on 12 deterministic structural signals, one point each. The grade checks whether the instructions declare a name, a specific description, a trigger, steps, examples, verification, failure modes, a context budget, progressive disclosure, and a license. It does not measure task accuracy.

A grade is useful only if you know what it measures. This one measures structure. It is deterministic: the same bytes produce the same score.

# The 12 signals

| Signal | What it checks |
|---|---|
| Declares a name | Frontmatter has a `name` |
| Name matches the spec | Lowercase letters, digits, and single hyphens |
| Has a description | Frontmatter has a `description` |
| Description is specific | The description says what the skill does, not just a topic |
| Says when to use it | A trigger phrase such as "use when" or "use before" |
| Has step-by-step instructions | Numbered steps or a named procedure section |
| Includes examples | A fenced block or an example section |
| Tells the agent how to verify | Tests, expected output, or an explicit check |
| Covers failure modes | Edge cases, common mistakes, or troubleshooting |
| Fits a context budget | Body stays under 6,000 tokens |
| Uses progressive disclosure | Long detail lives in references or companion files |
| Declares a license | The skill or its source states a license |

# How the score becomes a grade

| Score | Grade |
|---|---|
| 11 to 12 | A |
| 10 | B |
| 8 to 9 | C |
| 6 to 7 | D |
| 0 to 5 | F |

In this catalog, 79 hosted skills have an A, 162 a B, 175 a C, 70 a D, and 45 an F.

# What the grade does not measure

- **Task accuracy**: the skill is not executed.
- **Runtime safety**: a separate static scan records evidence, but it is not a sandbox.
- **Model compatibility**: a skill can be well formed and still fail on a specific client.
- **Upstream freshness**: a checked date is recorded separately.
- **Your fit**: a well-formed skill can be wrong for your stack.

# How to run the grader

1. **Browser**: open the [grader](https://akshatnaruka.github.io/aidentity/check/) and paste a `SKILL.md`. Nothing is uploaded.
2. **CLI**: run `npx aidentity check path/to/SKILL.md` for a file or a directory.
3. **CI**: use the composite action to grade a `skills.lock` project or one skill and fail below a threshold.

The browser and CLI share the same rubric, so the score does not change between surfaces.

# How to improve a weak score

- Add a trigger sentence to the description.
- Turn prose into numbered steps.
- Add one realistic example and one verification step.
- Add a short failure-modes section.
- Move long background into `references/`.
- Add a license to the frontmatter or the source repository.

Do not add sections just to move the number. The point is a skill an agent can route to and follow.

# Sources

- Aidentity, [quality-core.js](https://github.com/AkshatNaruka/aidentity/blob/main/scripts/lib/quality-core.js)
- Aidentity, [check page](https://akshatnaruka.github.io/aidentity/check/)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)

# Frequently asked questions

## Is the grade a benchmark of task quality?

No. It is a structural review of the instructions. A high grade means the skill is well formed and easy to route to. It does not prove the skill produces a correct result on your task.

## Why 12 signals?

The scale mirrors the 12-point SkillsBench structure so the score is comparable to published work, and each signal is deterministic. No model opinion is involved, so two runs on the same bytes agree.

## Can a skill get an A without a license?

Technically yes. Declaring a license is one of the 12 signals, so a skill with the other 11 and no license scores 11, which is an A. Aidentity still will not host the content without a redistribution license, so the entry stays index-only.

## Does the browser grader upload my file?

No. The grader runs in the browser and does not send the text to a server. The CLI runs locally for the same reason.

## How do I grade a whole project?

Use the composite action with a skills.lock file, or run the CLI check against each skill directory. The action can fail the job when a grade or token budget is below the threshold you set.

# Related

- [How much context a skill costs](https://akshatnaruka.github.io/aidentity/learn/how-much-context-does-a-skill-cost/)
- [Are agent skills safe?](https://akshatnaruka.github.io/aidentity/learn/are-agent-skills-safe/)
- [How to choose an agent skill](https://akshatnaruka.github.io/aidentity/learn/how-to-choose-an-agent-skill/)
