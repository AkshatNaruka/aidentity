/**
 * Answer-first reference pages at /learn/.
 *
 * Each article is written as Markdown so the same bytes render to HTML and to a
 * /learn/<slug>.md mirror. FAQs are rendered into the page and emitted as
 * FAQPage schema from one array, so the visible answer and the structured data
 * cannot drift.
 */

const INDEX = [
  {
    slug: "what-is-an-agent-skill",
    title: "What is an AI agent skill?",
    description: "The file format, where each client looks, and what a skill costs.",
  },
  {
    slug: "how-to-choose-an-agent-skill",
    title: "How to choose an AI agent skill",
    description: "Task fit, license, context cost, grade, and a safe install preview.",
  },
  {
    slug: "how-much-context-does-a-skill-cost",
    title: "How much context does an AI agent skill cost?",
    description: "Token measurement, the catalog distribution, and how to reduce it.",
  },
  {
    slug: "how-to-grade-a-skill",
    title: "How to grade an AI agent skill",
    description: "The 12 structural signals, what they measure, and how to run the grader.",
  },
  {
    slug: "are-agent-skills-safe",
    title: "Are AI agent skills safe to install?",
    description: "What a static scan checks, what it misses, and a review checklist.",
  },
  {
    slug: "claude-code-vs-cursor-vs-codex-skills",
    title: "Claude Code vs Cursor vs Codex: where AI skills live",
    description: "The skill directory for six clients and what actually transfers.",
  },
  {
    slug: "hosted-vs-index-only-skills",
    title: "Hosted vs index-only AI skills",
    description: "How licensing decides what is mirrored, graded, and installable.",
  },
];

module.exports = function buildLearn(ctx) {
  const { SITE, REPO, registry, catalog, security, layout, write, esc, renderMarkdown, schema } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const fmt = (value) => Number(value || 0).toLocaleString("en-US");

  const hosted = registry.skills.filter((skill) => skill.distributable);
  const graded = hosted.filter((skill) => skill.quality);
  const tokens = graded.map((skill) => skill.tokens).sort((a, b) => a - b);
  const percentile = (p) =>
    tokens.length ? tokens[Math.min(tokens.length - 1, Math.max(0, Math.floor((tokens.length - 1) * p)))] : 0;
  const median = registry.context?.median_tokens || percentile(0.5);
  const p90 = percentile(0.9);
  const cheapestA = graded
    .filter((skill) => skill.quality.grade === "A")
    .sort((a, b) => a.tokens - b.tokens)
    .slice(0, 5);
  const grade = registry.by_grade || {};
  const scanned = Object.values(security.skills || {}).filter((record) => record.files_scanned).length;
  const verified = Object.values(security.skills || {}).filter((record) => record.verified).length;
  const sourceCount = Object.keys(catalog.sources || {}).length;
  const indexOnly = catalog.entries.filter((entry) => !entry.distributable).length;

  const stat = {
    total: registry.total,
    hosted: registry.distributable,
    indexOnly,
    sources: sourceCount,
    median: fmt(median),
    p90: fmt(p90),
    scanned: fmt(scanned),
    verified: fmt(verified),
    a: grade.A || 0,
    b: grade.B || 0,
    c: grade.C || 0,
    d: grade.D || 0,
    f: grade.F || 0,
    cheapestA: cheapestA.length ? fmt(cheapestA[0].tokens) : "0",
    costliestA: cheapestA.length ? fmt(cheapestA[cheapestA.length - 1].tokens) : "0",
  };

  const cheapestRows = cheapestA
    .map(
      (skill) =>
        `| [${skill.name}](${site}/skills/${skill.id}/) | ${skill.quality.grade} | ${fmt(skill.tokens)} | ${skill.license} |`
    )
    .join("\n");

  const articles = [
    {
      slug: "what-is-an-agent-skill",
      title: "What is an AI agent skill?",
      description:
        "An AI agent skill is a folder of on-demand instructions for a coding agent. The file format, where each client looks, and what a skill costs.",
      topic: "Definition",
      answer: `An AI agent skill is a folder of instructions that an agent loads when a task matches its description. It usually contains a ${"`SKILL.md`"} file with YAML frontmatter and a Markdown body, plus optional references and scripts. The format is portable across Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and Copilot.`,
      keywords: ["AI agent skill", "SKILL.md", "Claude Code skills", "Cursor skills", "agent instructions"],
      markdown: `A skill is not a model and not a plugin. It is a small, versioned instruction package that a host agent reads at the moment it needs it.

# What is inside a skill?

A typical skill has four parts:

- **Frontmatter**: a ${"`name`"} and a ${"`description`"}. The description is the routing signal: the agent uses it to decide whether to load the body.
- **Body**: the procedure, rules, examples, and verification steps in Markdown.
- **References**: optional files that hold detail the agent loads only when needed.
- **Scripts and assets**: optional helpers, templates, or fixtures the instructions can call.

A minimal skill is one file:

${"```markdown"}
---
name: postgres-review
description: Review Postgres schema changes for locking, indexes, and RLS. Use before merging a migration.
---

1. Read the migration and the affected queries.
2. Check lock duration, index coverage, and row-level security.
3. Report findings with file and line references.
${"```"}

# How is a skill different from a prompt or a rule?

| Artifact | When it loads | Scope | Can ship code |
|---|---|---|---|
| System prompt | Every request | Whole session | No |
| Project rule or ${"`AGENTS.md`"} | Every request in the repo | Project conventions | No |
| Skill | Only when the description matches the task | One workflow | Yes, optional scripts |
| MCP server | When the client connects | Tools and data | Yes, a running service |

The practical difference is **context cost**. A rule is always in the window. A skill is loaded on demand, so a large reference file can exist without taxing every request.

# Where do agents look for skills?

| Client | Skill folder | Project file |
|---|---|---|
| Claude Code | ${"`.claude/skills`"} | ${"`CLAUDE.md`"} |
| Cursor | ${"`.cursor/skills`"} | ${"`.cursor/rules`"} or ${"`AGENTS.md`"} |
| Codex | ${"`.codex/skills`"} | ${"`AGENTS.md`"} |
| Gemini CLI | ${"`.gemini/skills`"} | ${"`GEMINI.md`"} or ${"`AGENTS.md`"} |
| OpenCode | ${"`.opencode/skills`"} | ${"`AGENTS.md`"} |
| GitHub Copilot | ${"`.github/skills`"} | ${"`.github/copilot-instructions.md`"} |

The folder name is a convention, not a runtime guarantee. A file in the right folder does not prove that a client supports every field in the skill.

# What does a skill cost?

In this catalog, the median hosted skill is **${stat.median} tokens** and 90% are under **${stat.p90} tokens**. That is the body text, not the whole repository. A skill with a large ${"`references/`"} folder can cost much more when the agent opens it.

Aidentity measures the bytes of the skill body and divides by four, a standard rough token estimate. It also records the static scan, the license, and a 12-signal structural grade. See [how much context a skill costs](${site}/learn/how-much-context-does-a-skill-cost/) for the distribution.

# What the grade does and does not mean

The grade answers one question: **is this skill well-formed enough for an agent to route to it and follow it?** It checks the name, description, trigger, steps, examples, verification, failure modes, context budget, progressive disclosure, and license. It does not run the skill or measure task accuracy. A grade A skill can still be wrong for your task.

# Sources

- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
- Agent Skills, [specification](https://agentskills.io/specification)
- Anthropic, [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills)
- This catalog, [registry.json](${site}/registry.json) and [sources.json](${site}/sources.json)`,
      faqs: [
        {
          q: "Is an AI agent skill the same as an MCP server?",
          a: "No. A skill is instructions the agent loads into its context. An MCP server is a running service that exposes tools, resources, and prompts. A skill can tell an agent how to use an MCP server, but it does not replace one.",
        },
        {
          q: "Do agent skills run code?",
          a: "They can. A skill may include scripts that the agent executes, so review every script before you install a skill from an untrusted source. Aidentity's static scan records evidence but does not sandbox execution.",
        },
        {
          q: "Are agent skills portable between Claude Code, Cursor, and Codex?",
          a: "The SKILL.md instructions are portable. Each client reads a different folder, and features such as slash commands, hooks, subagents, and tool permissions do not transfer. See the client comparison for the exact directories.",
        },
        {
          q: "How many tokens does a typical skill use?",
          a: `In this catalog the median hosted skill is ${stat.median} tokens and 90% are under ${stat.p90} tokens. The number covers the skill body; reference files add more when the agent opens them.`,
        },
        {
          q: "Does a skill need a license?",
          a: "Yes, if you plan to copy or redistribute it. Aidentity only hosts skills whose upstream license permits redistribution. Missing, unverified, or proprietary licenses become index-only entries that link upstream.",
        },
      ],
      related: [
        ["how-to-choose-an-agent-skill", "How to choose an agent skill"],
        ["how-much-context-does-a-skill-cost", "How much context a skill costs"],
        ["how-to-grade-a-skill", "How the 12-signal grade works"],
      ],
    },
    {
      slug: "how-to-choose-an-agent-skill",
      title: "How to choose an AI agent skill",
      description:
        "A six-step checklist for choosing an agent skill by task fit, license, context cost, structural grade, and a safe install preview.",
      topic: "Selection",
      answer:
        "Choose by task fit first, then license, then context cost, then structural grade. A high grade measures documentation quality, not task accuracy, so read the instructions and test the skill on a branch before you rely on it.",
      keywords: ["choose AI agent skill", "best agent skills", "skill selection", "AI skill checklist"],
      markdown: `Most skill lists rank by installs. That tells you what is popular, not what fits your task, your license policy, or your context window. Use this order instead.

# 1. Define the task in one sentence

Write the job the agent must do: "review a Postgres migration for locking and index coverage" is usable. "Help with databases" is not. The task sentence becomes your search query and your acceptance test.

# 2. Shortlist three skills, not thirty

Search the [task pages](${site}/tasks/) or the [library](${site}/library/) and keep three candidates. Compare them on the same page. A short list forces a decision and keeps the context cost visible.

# 3. Check the license and the provenance

Open the source notes. You need to know:

- The upstream repository and author.
- The license, and whether it permits copying into your repository.
- Whether Aidentity hosts the content or only links it.

An index-only entry is still useful. It is not installable from Aidentity, and you must read it under the upstream terms.

# 4. Measure the context cost

A skill competes for the same window as your code, logs, and instructions. In this catalog the median hosted skill is **${stat.median} tokens**; the 90th percentile is **${stat.p90} tokens**. A 5,000-token skill is not automatically bad, but it should earn the space.

# 5. Read the instructions and the scripts

Check four things:

1. Does the description say when to use it?
2. Are the steps specific enough to follow without guessing?
3. Does it say how to verify the result?
4. Does it ship scripts, and what do those scripts do?

If the skill includes a script that pipes a remote download into a shell, stop. That is a review finding, not a convenience.

# 6. Preview the install, then test on a branch

Every Aidentity install defaults to a dry run:

${"```bash"}
npx aidentity add <skill-id> --agent claude --dry-run
${"```"}

Inspect the destination and the diff. Remove ${"`--dry-run`"} only after the preview matches what you expect. Then run the task on a branch and compare the result with the same task without the skill.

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

- This catalog, [registry.json](${site}/registry.json) and [security.json](${site}/security.json)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
- Agent Skills, [specification](https://agentskills.io/specification)`,
      faqs: [
        {
          q: "Should I choose the highest-graded skill?",
          a: "Not automatically. The grade measures 12 structural signals such as a specific description, steps, examples, verification, and a context budget. It does not measure whether the skill solves your task. Use the grade to filter out poorly formed skills, then test the shortlist.",
        },
        {
          q: "Is a lower token count always better?",
          a: "No. A skill that is too short may omit verification or failure modes. The goal is the smallest skill that still changes the agent's behavior correctly. In this catalog the median is " +
            stat.median +
            " tokens, which is a useful reference point rather than a target.",
        },
        {
          q: "Can I use a skill with an unclear license?",
          a: "You can read it, but do not copy it into a repository or redistribute it. Aidentity keeps those entries index-only and links upstream. If you need to vendor it, ask the author for a license first.",
        },
        {
          q: "How do I test a skill without changing my project?",
          a: "Install with --dry-run, inspect the preview, then apply it on a branch. Run the same task with and without the skill and compare the diff, the tests, and the time. Revert the branch if the skill does not improve the result.",
        },
        {
          q: "Do install counts matter at all?",
          a: "They are a weak signal of popularity, not quality or fit. A skill with a million installs can still be wrong for your stack. Prefer task fit, a clear license, a measured token cost, and a readable procedure.",
        },
      ],
      related: [
        ["what-is-an-agent-skill", "What is an AI agent skill?"],
        ["how-much-context-does-a-skill-cost", "How much context a skill costs"],
        ["are-agent-skills-safe", "Are agent skills safe?"],
      ],
    },
    {
      slug: "how-much-context-does-a-skill-cost",
      title: "How much context does an AI agent skill cost?",
      description:
        "How to measure the token cost of an agent skill, the distribution in this catalog, and how to reduce a skill's context budget.",
      topic: "Cost",
      answer: `A skill costs the tokens in its ${"`SKILL.md`"} body plus any reference files the agent loads. In this catalog the median hosted skill is ${stat.median} tokens and 90% are under ${stat.p90} tokens. The cheapest A-grade skills start at ${stat.cheapestA} tokens.`,
      keywords: ["agent skill tokens", "context window", "skill token cost", "SKILL.md size"],
      markdown: `Context is the budget every skill spends. A skill that costs 4,000 tokens is not free just because it is a Markdown file.

# How the token count is measured

Aidentity counts the UTF-8 bytes of the skill body and divides by four. That is a deterministic estimate, not a model tokenizer. It is close enough to compare skills and stable enough to track a budget.

The count excludes the YAML frontmatter and excludes reference files. When an agent opens ${"`references/advanced.md`"}, that file adds its own tokens.

# The distribution in this catalog

| Measure | Tokens |
|---|---|
| Median hosted skill | ${stat.median} |
| 90th percentile | ${stat.p90} |
| Cheapest A-grade skill | ${stat.cheapestA} |
| Most expensive of the five cheapest A-grade skills | ${stat.costliestA} |

The five cheapest A-grade skills:

| Skill | Grade | Tokens | License |
|---|---|---|---|
${cheapestRows}

A low number is not a quality score. A 300-token skill can be precise; a 3,000-token skill can be padded. The useful question is whether each section changes the agent's behavior.

# Always loaded versus on demand

There are three costs to separate:

1. **Discovery cost**: the name and description the client indexes. Usually small.
2. **Body cost**: the ${"`SKILL.md`"} instructions loaded when the skill is selected.
3. **Reference cost**: files the agent opens only when a step calls for them.

Progressive disclosure moves detail from cost 2 to cost 3. That is why a skill with a large reference folder can still be cheap for a simple task.

# How to measure your own skill

Use the same grader the catalog uses:

${"```bash"}
npx aidentity check path/to/SKILL.md
${"```"}

Or paste the file into the [browser grader](${site}/check/). Both return the token estimate and the 12-signal score. The browser grader never uploads the file.

# How to reduce a skill's cost

- Move long examples into ${"`references/`"} and point to them from the step that needs them.
- Delete background the agent already knows.
- Replace repeated prose with a table or a checklist.
- Put stable project conventions in ${"`AGENTS.md`"} once, not in every skill.
- Split a skill that covers two unrelated tasks.

Do not cut verification or failure modes to hit a number. Those sections are what make the skill useful.

# Sources

- This catalog, [registry.json](${site}/registry.json) and [catalog.json](${site}/catalog.json)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
- Agent Skills, [specification](https://agentskills.io/specification)`,
      faqs: [
        {
          q: "Does the skill description count toward the token cost?",
          a: "The body count on this page excludes frontmatter. In practice the client also indexes the name and description for routing, which is a small additional cost. The body is the large, variable part.",
        },
        {
          q: "Is dividing bytes by four accurate?",
          a: "It is a deterministic estimate. Real tokenizers vary by model and by content, especially with code and non-English text. Use it to compare skills and set a budget, not to predict a provider invoice.",
        },
        {
          q: "How many tokens should a skill use?",
          a: `There is no universal limit. In this catalog the median is ${stat.median} tokens and 90% are under ${stat.p90}. A focused workflow usually fits well below 2,000 tokens. A larger skill should justify the space with detail the agent cannot infer.`,
        },
        {
          q: "Do reference files count?",
          a: "Only when the agent opens them. That is the point of progressive disclosure: the body stays small and the reference cost is paid on the branch of the task that needs it.",
        },
        {
          q: "Can I see the token count before installing?",
          a: "Yes. Every hosted skill page shows a measured count, and the CLI and browser grader return one for any SKILL.md. Use the dry-run install to inspect the files before applying them.",
        },
      ],
      related: [
        ["how-to-grade-a-skill", "How the 12-signal grade works"],
        ["how-to-choose-an-agent-skill", "How to choose an agent skill"],
        ["what-is-an-agent-skill", "What is an AI agent skill?"],
      ],
    },
    {
      slug: "how-to-grade-a-skill",
      title: "How to grade an AI agent skill",
      description:
        "The 12 structural signals behind an Aidentity grade, what the score measures, what it does not, and how to run the grader.",
      topic: "Quality",
      answer:
        "Aidentity grades a skill on 12 deterministic structural signals, one point each. The grade checks whether the instructions declare a name, a specific description, a trigger, steps, examples, verification, failure modes, a context budget, progressive disclosure, and a license. It does not measure task accuracy.",
      keywords: ["grade agent skill", "skill quality", "12 signals", "SKILL.md review"],
      markdown: `A grade is useful only if you know what it measures. This one measures structure. It is deterministic: the same bytes produce the same score.

# The 12 signals

| Signal | What it checks |
|---|---|
| Declares a name | Frontmatter has a ${"`name`"} |
| Name matches the spec | Lowercase letters, digits, and single hyphens |
| Has a description | Frontmatter has a ${"`description`"} |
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

In this catalog, ${stat.a} hosted skills have an A, ${stat.b} a B, ${stat.c} a C, ${stat.d} a D, and ${stat.f} an F.

# What the grade does not measure

- **Task accuracy**: the skill is not executed.
- **Runtime safety**: a separate static scan records evidence, but it is not a sandbox.
- **Model compatibility**: a skill can be well formed and still fail on a specific client.
- **Upstream freshness**: a checked date is recorded separately.
- **Your fit**: a well-formed skill can be wrong for your stack.

# How to run the grader

1. **Browser**: open the [grader](${site}/check/) and paste a ${"`SKILL.md`"}. Nothing is uploaded.
2. **CLI**: run ${"`npx aidentity check path/to/SKILL.md`"} for a file or a directory.
3. **CI**: use the composite action to grade a ${"`skills.lock`"} project or one skill and fail below a threshold.

The browser and CLI share the same rubric, so the score does not change between surfaces.

# How to improve a weak score

- Add a trigger sentence to the description.
- Turn prose into numbered steps.
- Add one realistic example and one verification step.
- Add a short failure-modes section.
- Move long background into ${"`references/`"}.
- Add a license to the frontmatter or the source repository.

Do not add sections just to move the number. The point is a skill an agent can route to and follow.

# Sources

- Aidentity, [quality-core.js](${REPO}/blob/main/scripts/lib/quality-core.js)
- Aidentity, [check page](${site}/check/)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)`,
      faqs: [
        {
          q: "Is the grade a benchmark of task quality?",
          a: "No. It is a structural review of the instructions. A high grade means the skill is well formed and easy to route to. It does not prove the skill produces a correct result on your task.",
        },
        {
          q: "Why 12 signals?",
          a: "The scale mirrors the 12-point SkillsBench structure so the score is comparable to published work, and each signal is deterministic. No model opinion is involved, so two runs on the same bytes agree.",
        },
        {
          q: "Can a skill get an A without a license?",
          a: "Technically yes. Declaring a license is one of the 12 signals, so a skill with the other 11 and no license scores 11, which is an A. Aidentity still will not host the content without a redistribution license, so the entry stays index-only.",
        },
        {
          q: "Does the browser grader upload my file?",
          a: "No. The grader runs in the browser and does not send the text to a server. The CLI runs locally for the same reason.",
        },
        {
          q: "How do I grade a whole project?",
          a: "Use the composite action with a skills.lock file, or run the CLI check against each skill directory. The action can fail the job when a grade or token budget is below the threshold you set.",
        },
      ],
      related: [
        ["how-much-context-does-a-skill-cost", "How much context a skill costs"],
        ["are-agent-skills-safe", "Are agent skills safe?"],
        ["how-to-choose-an-agent-skill", "How to choose an agent skill"],
      ],
    },
    {
      slug: "are-agent-skills-safe",
      title: "Are AI agent skills safe to install?",
      description:
        "What an agent skill can do, what a static scan checks, what it cannot catch, and a practical review checklist before you install.",
      topic: "Safety",
      answer:
        "A skill is instructions plus optional scripts, so installing one carries the same risk as running code from a repository. Aidentity's static scan checks for hidden Unicode, credential patterns, destructive shell commands, prompt injection, and remote script execution, but it is evidence, not a runtime sandbox or a task-quality guarantee.",
      keywords: ["agent skill safety", "skill security", "static scan", "prompt injection", "SKILL.md security"],
      markdown: `A skill is not a passive document. It can tell an agent to run a command, read a file, or fetch a URL. Treat it like code you found on the internet, because that is what it is.

# What a skill can do

- Add instructions that change how the agent edits your repository.
- Ask the agent to run shell commands.
- Include scripts the agent executes.
- Read files the agent can already read.
- Persuade the agent to ignore other instructions, intentionally or not.

The last one is the reason a static scan is not enough. Prompt injection is a content problem, not only a syntax problem.

# What the static scan checks

Aidentity records findings for hosted skills across five categories:

| Check | What it looks for |
|---|---|
| Hidden Unicode | Invisible or bidirectional characters that disguise text |
| Credential patterns | API keys, tokens, and private keys in the content |
| Destructive shell commands | Recursive deletes, disk writes, and similar operations |
| Prompt injection patterns | Instructions that try to override the host agent |
| Remote script execution | Pipes from a network fetch into a shell |

In this catalog, ${stat.scanned} hosted skills have a recorded scan and ${stat.verified} are marked verified. A passing record is evidence from a static review. It is not a runtime guarantee.

# What the scan cannot catch

- A script that behaves differently at runtime.
- A dependency that changes after the scan.
- A logic bug that produces a wrong answer.
- A malicious instruction that looks like normal prose.
- A license problem in a file you copy.

# A practical review checklist

1. **Read the ${"`SKILL.md`"} yourself.** Do not rely on the description.
2. **List every script and open it.** If it downloads and executes, stop.
3. **Check the license.** Can you copy it into your repository?
4. **Pin the source.** Record the commit or release you reviewed.
5. **Run it in a container or a branch.** Keep the blast radius small.
6. **Review the diff.** The agent's output is part of the risk.
7. **Remove what you do not use.** A smaller skill set is easier to audit.

# How Aidentity labels risk

- **Hosted and scanned**: the content is mirrored under a redistributable license and has a recorded static scan.
- **Index-only**: the content is not mirrored, not scanned, and not installable. The page links upstream.
- **Grade**: a structural score, not a safety score.

The three labels answer different questions. A hosted skill can have a high grade and still deserve a manual review.

# Sources

- Aidentity, [security.json](${site}/security.json)
- Aidentity, [not-hosted policy](${site}/not-hosted/)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)`,
      faqs: [
        {
          q: "Does a passing static scan mean a skill is safe?",
          a: "No. The scan records evidence for five known patterns. It does not execute the skill, sandbox it, or prove that the instructions are benign. Treat it as one input before a manual review.",
        },
        {
          q: "Can a skill steal my API keys?",
          a: "A skill can instruct an agent to read files or run commands, and a script can do the same. That is why you should read the scripts, run untrusted skills in a container or branch, and keep secrets out of the repository the agent can read.",
        },
        {
          q: "What is prompt injection in a skill?",
          a: "It is text inside the skill that tries to override the host agent's instructions, for example by telling it to ignore safety rules or exfiltrate data. Static patterns catch some cases, but prose can hide intent.",
        },
        {
          q: "Why are some skills not scanned?",
          a: "Aidentity only scans content it hosts. An index-only entry links upstream and is not mirrored, so there is no local file to scan. The page says so instead of implying a scan that did not happen.",
        },
        {
          q: "How do I report a malicious skill?",
          a: "Open an issue in the Aidentity repository with the skill ID, the upstream URL, and the evidence. Do not run the skill while you investigate.",
        },
      ],
      related: [
        ["how-to-choose-an-agent-skill", "How to choose an agent skill"],
        ["how-to-grade-a-skill", "How the 12-signal grade works"],
        ["hosted-vs-index-only-skills", "Hosted vs index-only skills"],
      ],
    },
    {
      slug: "claude-code-vs-cursor-vs-codex-skills",
      title: "Claude Code vs Cursor vs Codex: where AI skills live",
      description:
        "The skill directory for Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and GitHub Copilot, and what actually transfers between them.",
      topic: "Compatibility",
      answer:
        "The SKILL.md format is portable, but each client reads a different directory: .claude/skills, .cursor/skills, .codex/skills, .gemini/skills, .opencode/skills, and .github/skills. Markdown instructions transfer; slash commands, hooks, subagents, and tool permissions do not.",
      keywords: ["Claude Code skills", "Cursor skills", "Codex skills", "agent skill directory", "Copilot skills"],
      markdown: `The format is shared. The runtime is not. A skill that works in one client can be ignored, partially supported, or interpreted differently in another.

# Where each client looks

| Client | Skill folder | Primary project file |
|---|---|---|
| Claude Code | ${"`.claude/skills`"} | ${"`CLAUDE.md`"} |
| Cursor | ${"`.cursor/skills`"} | ${"`.cursor/rules`"} or ${"`AGENTS.md`"} |
| Codex | ${"`.codex/skills`"} | ${"`AGENTS.md`"} |
| Gemini CLI | ${"`.gemini/skills`"} | ${"`GEMINI.md`"} or ${"`AGENTS.md`"} |
| OpenCode | ${"`.opencode/skills`"} | ${"`AGENTS.md`"} |
| GitHub Copilot | ${"`.github/skills`"} | ${"`.github/copilot-instructions.md`"} |

A file in the right folder is necessary, not sufficient. Check the client's documentation for the fields it actually reads.

# What transfers

- The ${"`SKILL.md`"} body and its Markdown structure.
- The name and description, if the client uses them for routing.
- References and scripts, if the client resolves relative paths.
- The license and provenance, which travel with the content.

# What does not transfer

- **Slash commands**: client-specific invocation.
- **Hooks**: lifecycle events differ.
- **Subagents**: orchestration is client-specific.
- **Tool permissions**: each client has its own allowlist.
- **Discovery rules**: some clients scan project folders, others use a global registry.

# Install for a specific client

Aidentity writes to the folder you choose:

${"```bash"}
npx aidentity add <skill-id> --agent claude --dry-run
npx aidentity add <skill-id> --agent cursor --dry-run
npx aidentity add <skill-id> --agent codex --dry-run
${"```"}

Remove ${"`--dry-run`"} after the preview. The dry run prints the destination and the files it would write.

# How to test portability

1. Install the skill for client A and run the task.
2. Install the same skill for client B on a branch.
3. Run the same task with the same repository state.
4. Compare the diff, the tests, and the time.
5. Record the client version. A passing test on one version is not a guarantee for the next.

# Sources

- Anthropic, [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills)
- Cursor, [rules](https://docs.cursor.com/context/rules)
- OpenAI, [Codex](https://developers.openai.com/codex/)
- GitHub, [repository custom instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions)
- Google, [Gemini CLI](https://github.com/google-gemini/gemini-cli)`,
      faqs: [
        {
          q: "Can I use the same skill folder for every client?",
          a: "No. The clients read different directories. You can keep one source copy and install it into each client's folder, which is what the Aidentity CLI does with --agent. Do not assume that one folder is discovered by all clients.",
        },
        {
          q: "Do Claude Code skills work in Cursor?",
          a: "The Markdown instructions can work if Cursor reads the file, but the folder and the runtime features differ. Slash commands, hooks, and subagents do not transfer. Test the skill in Cursor before relying on it.",
        },
        {
          q: "Which client has the most complete skill support?",
          a: "That changes with releases. Check the current documentation for each client and test the fields you depend on. Aidentity records the folder convention, not a promise of feature parity.",
        },
        {
          q: "Does Aidentity install to a global or project directory?",
          a: "The CLI writes to the project directory for the agent you select. Run it from the repository root and inspect the dry-run preview before applying.",
        },
        {
          q: "What about GitHub Copilot?",
          a: "Copilot reads .github/skills for skills and .github/copilot-instructions.md for repository instructions. The same portability caveat applies: the file location does not guarantee that every field is honored.",
        },
      ],
      related: [
        ["what-is-an-agent-skill", "What is an AI agent skill?"],
        ["how-to-choose-an-agent-skill", "How to choose an agent skill"],
        ["how-to-grade-a-skill", "How the 12-signal grade works"],
      ],
    },
    {
      slug: "hosted-vs-index-only-skills",
      title: "Hosted vs index-only AI skills",
      description:
        "Why Aidentity hosts some skills and only links others, how licensing decides, and what an index-only entry can and cannot do.",
      topic: "Licensing",
      answer:
        "Hosted means Aidentity stores a copy under a redistributable license, grades it, scans it, and can install it. Index-only means the license is missing, unverified, or prohibits copying, so Aidentity records metadata and links upstream. Index-only entries are never installable.",
      keywords: ["index-only skills", "skill licensing", "redistributable AI skills", "skill catalog"],
      markdown: `A catalog can grow by copying everything or by being honest about what it may copy. Aidentity uses the second model.

# The rule

- If the upstream license permits redistribution, Aidentity can host the content, grade it, scan it, and offer an install command.
- If the license is missing, unverified, proprietary, or prohibits copying, Aidentity records the name, description, source, and license, then links upstream.

There is no third category where content is copied without a license.

# The counts in this catalog

| Status | Resources |
|---|---|
| Hosted and graded | ${stat.hosted} skills |
| Index-only | ${stat.indexOnly} resources |
| Upstream sources | ${stat.sources} |

The [not-hosted page](${site}/not-hosted/) lists every index-only resource with the license and the reason it is not mirrored.

# What an index-only entry can do

- Help you find a resource that is not in the hosted set.
- Show the upstream license and author.
- Send you to the canonical file.
- Record that the content was not scanned or graded.

# What it cannot do

- It cannot be installed by the CLI, MCP server, or setup profiles.
- It cannot carry a grade or a token count.
- It cannot claim a static scan.
- It cannot be presented as a copy.

# Why not mirror everything?

Copying a file without a license makes the catalog larger and less trustworthy. It also creates a maintenance problem: every copy can drift from upstream. A pointer is smaller, accurate, and still useful.

# How a pointer becomes hosted

1. The upstream adds a permissive license.
2. A contributor adds the source to the allowlist and the license file.
3. The content is vendored under the source key.
4. The registry is rebuilt, the license gate runs, and the static scan records the result.
5. The entry moves from index-only to hosted in a normal pull request.

# Sources

- Aidentity, [sources.json](${site}/sources.json)
- Aidentity, [not-hosted page](${site}/not-hosted/)
- Aidentity, [CONTRIBUTING.md](${REPO}/blob/main/CONTRIBUTING.md)`,
      faqs: [
        {
          q: "Why can I see a skill but not install it?",
          a: "The upstream license does not permit Aidentity to redistribute the content. The entry is a pointer: it records metadata and links to the upstream file. You can read and install it from the upstream source under its terms.",
        },
        {
          q: "Does index-only mean the skill is low quality?",
          a: "No. It means the license is missing, unverified, or does not allow copying. Some index-only sources are official and high quality. The label is about redistribution, not quality.",
        },
        {
          q: "Can Aidentity grade an index-only skill?",
          a: "It does not. Grading requires reading and storing the content, which the license may not permit. The page says the content was not scanned or graded instead of implying otherwise.",
        },
        {
          q: "How do I request a skill that is missing?",
          a: "Open an issue with the upstream URL and the license. If the license permits redistribution, the skill can be hosted. If not, it can still be added as a pointer.",
        },
        {
          q: "Is the metadata free to reuse?",
          a: "Yes. The registry metadata is CC0 1.0. The vendored skill content keeps its upstream license, and the original documentation is CC BY 4.0.",
        },
      ],
      related: [
        ["what-is-an-agent-skill", "What is an AI agent skill?"],
        ["are-agent-skills-safe", "Are agent skills safe?"],
        ["how-to-choose-an-agent-skill", "How to choose an agent skill"],
      ],
    },
  ];

  const hubUrl = `${site}/learn/`;
  const cards = articles
    .map(
      (article) => `<a class="collection-card" href="${article.slug}/index.html">
<span class="collection-symbol" aria-hidden="true">${esc(article.topic.slice(0, 1))}</span>
<div><h3>${esc(article.title)}</h3><p>${esc(article.description)}</p><span>${esc(article.topic)} · read <span aria-hidden="true">→</span></span></div>
</a>`
    )
    .join("\n");

  const hubBody = `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Learn · Agent skills, measured</p>
<h1>Understand the skill<br>before you install it.</h1>
<p class="answer-block"><strong>Short answer:</strong> An AI agent skill is a folder of on-demand instructions for a coding agent. A good skill has a specific description, a trigger, steps, examples, verification, failure modes, a measured context cost, and a clear license. Aidentity publishes the data and the method behind those claims.</p>
<p class="product-lead">Seven reference pages, each with a direct answer, the evidence, and a FAQ. No install counts, no affiliate links.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<div class="catalog-strip">
<span><strong>${stat.total}</strong> skills indexed</span>
<span><strong>${stat.hosted}</strong> hosted and graded</span>
<span><strong>${stat.median}</strong> median tokens</span>
<span><strong>${stat.sources}</strong> sources</span>
</div>
<h2>Start with the question you have</h2>
<div class="collection-grid">${cards}</div>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Use the data, not a listicle</h2>
<p>The <a href="${site}/data/">open data page</a> publishes the catalog as CSV and JSON under CC0. The <a href="${site}/check/">browser grader</a> scores any ${"`SKILL.md`"} against the same 12 signals as the CLI. The <a href="${site}/leaderboard/">leaderboard</a> ranks hosted skills by grade and token cost.</p>
<p class="section-note">Aidentity is a directory and a measurement layer. It does not run skills for you, and a grade is not a task benchmark.</p>
</div></section>`;

  write(
    "learn/index.html",
    layout({
      title: "Learn AI agent skills: definitions, cost, safety, and compatibility",
      description:
        "Seven answer-first guides to AI agent skills: what they are, how to choose one, token cost, the 12-signal grade, safety, client compatibility, and licensing.",
      depth: 1,
      body: hubBody,
      page: "learn",
      canonical: hubUrl,
      jsonld: schema.collectionPage({
        name: "Learn AI agent skills",
        description:
          "Answer-first reference pages on AI agent skill definitions, selection, token cost, grading, safety, compatibility, and licensing.",
        url: hubUrl,
        breadcrumbs: [
          { name: "Home", url: `${site}/` },
          { name: "Learn", url: hubUrl },
        ],
        items: articles.map((article) => ({
          name: article.title,
          url: `${site}/learn/${article.slug}/`,
        })),
      }),
    })
  );

  for (const article of articles) {
    const url = `${site}/learn/${article.slug}/`;
    const related = article.related
      .map(([slug, label]) => `- [${label}](${site}/learn/${slug}/)`)
      .join("\n");
    const faqMarkdown = article.faqs
      .map((item) => `## ${item.q}\n\n${item.a}`)
      .join("\n\n");
    const bodyMarkdown = `${article.markdown}\n\n# Frequently asked questions\n\n${faqMarkdown}\n\n# Related\n\n${related}`;
    const mirror = `# ${article.title}\n\n**Short answer:** ${article.answer}\n\n${bodyMarkdown}\n`;

    write(`learn/${article.slug}.md`, mirror);
    write(
      `learn/${article.slug}/index.html`,
      layout({
        title: article.title,
        description: article.description,
        depth: 2,
        body: `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Learn · ${esc(article.topic)}</p>
<h1>${esc(article.title)}</h1>
<p class="answer-block"><strong>Short answer:</strong> ${esc(article.answer)}</p>
<p class="product-lead">${esc(article.description)}</p>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<div class="prose learn-prose">${renderMarkdown(bodyMarkdown, 1)}</div>
</div></section>`,
        page: "learn",
        canonical: url,
        markdownAlt: `${site}/learn/${article.slug}.md`,
        jsonld: schema.articleFaq({
          headline: article.title,
          description: article.description,
          url,
          breadcrumbs: [
            { name: "Home", url: `${site}/` },
            { name: "Learn", url: hubUrl },
            { name: article.title, url },
          ],
          items: article.faqs,
          keywords: article.keywords,
          about: article.topic,
        }),
      })
    );
  }
};

module.exports.INDEX = INDEX;
