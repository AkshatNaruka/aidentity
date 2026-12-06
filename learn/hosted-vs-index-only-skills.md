# Hosted vs index-only AI skills

**Short answer:** Hosted means Aidentity stores a copy under a redistributable license, grades it, scans it, and can install it. Index-only means the license is missing, unverified, or prohibits copying, so Aidentity records metadata and links upstream. Index-only entries are never installable.

A catalog can grow by copying everything or by being honest about what it may copy. Aidentity uses the second model.

# The rule

- If the upstream license permits redistribution, Aidentity can host the content, grade it, scan it, and offer an install command.
- If the license is missing, unverified, proprietary, or prohibits copying, Aidentity records the name, description, source, and license, then links upstream.

There is no third category where content is copied without a license.

# The counts in this catalog

| Status | Resources |
|---|---|
| Hosted and graded | 531 skills |
| Index-only | 76 resources |
| Upstream sources | 52 |

The [not-hosted page](https://akshatnaruka.github.io/aidentity/not-hosted/) lists every index-only resource with the license and the reason it is not mirrored.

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

- Aidentity, [sources.json](https://akshatnaruka.github.io/aidentity/sources.json)
- Aidentity, [not-hosted page](https://akshatnaruka.github.io/aidentity/not-hosted/)
- Aidentity, [CONTRIBUTING.md](https://github.com/AkshatNaruka/aidentity/blob/main/CONTRIBUTING.md)

# Frequently asked questions

## Why can I see a skill but not install it?

The upstream license does not permit Aidentity to redistribute the content. The entry is a pointer: it records metadata and links to the upstream file. You can read and install it from the upstream source under its terms.

## Does index-only mean the skill is low quality?

No. It means the license is missing, unverified, or does not allow copying. Some index-only sources are official and high quality. The label is about redistribution, not quality.

## Can Aidentity grade an index-only skill?

It does not. Grading requires reading and storing the content, which the license may not permit. The page says the content was not scanned or graded instead of implying otherwise.

## How do I request a skill that is missing?

Open an issue with the upstream URL and the license. If the license permits redistribution, the skill can be hosted. If not, it can still be added as a pointer.

## Is the metadata free to reuse?

Yes. The registry metadata is CC0 1.0. The vendored skill content keeps its upstream license, and the original documentation is CC BY 4.0.

# Related

- [What is an AI agent skill?](https://akshatnaruka.github.io/aidentity/learn/what-is-an-agent-skill/)
- [Are agent skills safe?](https://akshatnaruka.github.io/aidentity/learn/are-agent-skills-safe/)
- [How to choose an agent skill](https://akshatnaruka.github.io/aidentity/learn/how-to-choose-an-agent-skill/)
