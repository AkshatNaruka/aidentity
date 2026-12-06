# Are AI agent skills safe to install?

**Short answer:** A skill is instructions plus optional scripts, so installing one carries the same risk as running code from a repository. Aidentity's static scan checks for hidden Unicode, credential patterns, destructive shell commands, prompt injection, and remote script execution, but it is evidence, not a runtime sandbox or a task-quality guarantee.

A skill is not a passive document. It can tell an agent to run a command, read a file, or fetch a URL. Treat it like code you found on the internet, because that is what it is.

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

In this catalog, 531 hosted skills have a recorded scan and 531 are marked verified. A passing record is evidence from a static review. It is not a runtime guarantee.

# What the scan cannot catch

- A script that behaves differently at runtime.
- A dependency that changes after the scan.
- A logic bug that produces a wrong answer.
- A malicious instruction that looks like normal prose.
- A license problem in a file you copy.

# A practical review checklist

1. **Read the `SKILL.md` yourself.** Do not rely on the description.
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

- Aidentity, [security.json](https://akshatnaruka.github.io/aidentity/security.json)
- Aidentity, [not-hosted policy](https://akshatnaruka.github.io/aidentity/not-hosted/)
- Anthropic, [Agent Skills overview](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)

# Frequently asked questions

## Does a passing static scan mean a skill is safe?

No. The scan records evidence for five known patterns. It does not execute the skill, sandbox it, or prove that the instructions are benign. Treat it as one input before a manual review.

## Can a skill steal my API keys?

A skill can instruct an agent to read files or run commands, and a script can do the same. That is why you should read the scripts, run untrusted skills in a container or branch, and keep secrets out of the repository the agent can read.

## What is prompt injection in a skill?

It is text inside the skill that tries to override the host agent's instructions, for example by telling it to ignore safety rules or exfiltrate data. Static patterns catch some cases, but prose can hide intent.

## Why are some skills not scanned?

Aidentity only scans content it hosts. An index-only entry links upstream and is not mirrored, so there is no local file to scan. The page says so instead of implying a scan that did not happen.

## How do I report a malicious skill?

Open an issue in the Aidentity repository with the skill ID, the upstream URL, and the evidence. Do not run the skill while you investigate.

# Related

- [How to choose an agent skill](https://akshatnaruka.github.io/aidentity/learn/how-to-choose-an-agent-skill/)
- [How the 12-signal grade works](https://akshatnaruka.github.io/aidentity/learn/how-to-grade-a-skill/)
- [Hosted vs index-only skills](https://akshatnaruka.github.io/aidentity/learn/hosted-vs-index-only-skills/)
