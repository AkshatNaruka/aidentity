# Contributing to Aidentity

Contribute a resource with documented provenance, a reproducible use case, or an adapter fix. Manual submissions are welcome through the [submit-a-skill form](https://github.com/AkshatNaruka/aidentity/issues/new?template=submit-a-skill.yml). A maintainer can run the same checks locally.

## Add one hosted skill

1. Check the upstream license and the specific files being imported. Record the source URL and revision. A repository's popularity does not establish permission to redistribute it.
2. Put the skill at `skills/<source-key>/<skill-name>/SKILL.md`. Preserve its frontmatter, required references/scripts, attribution, and upstream license notices. Place the upstream `LICENSE` at `skills/<source-key>/LICENSE`.
3. If it is a new source, add its provenance and SPDX license to `registry/sources.json`. Existing source keys must keep their identity. For a curated import, record the selected files and revision under `registry/manifests/`, following a neighboring manifest.
4. Generate and validate:

   ```bash
   node scripts/build-registry.js
   node scripts/scan-skills-security.js
   node scripts/build-catalog.js
   node scripts/generate-notices.js
   bash scripts/check-all.sh
   ```

5. Open a PR for one skill. Explain its use case, source revision, license, and relevant check results. Keep unrelated records and formatting out of the change.

`registry/skills.json`, `registry/catalog.json`, `registry/security.json`, `registry/verified.json`, `THIRD_PARTY_NOTICES.md`, and generated tool/setup documentation are outputs. Change their source inputs and regenerate them with the corresponding script. Never append a hand-written record to a generated registry.

## Index a restricted or unclear source

Add metadata under `registry/pointers/`, following `registry/pointers/anthropic-official.json`. Use `distributable: false`, `path: null`, `install: null`, and an exact upstream URL. Register its source if new. Do not copy restricted instructions into the repository. Run the registry builder, static scanner, catalog builder, notices generator, and full gate.

Missing, proprietary, or unclear licenses do not authorize redistribution. Preserve the distinction between a reference and installable content.

## Add another resource type

The unified catalog is built by `scripts/build-catalog.js` using `scripts/lib/catalog.js`:

- Agents, rules, hooks, commands, prompts, and AGENTS.md/CLAUDE.md templates are discovered from their repository directories.
- Standalone scripts and the project memory template use deliberate metadata in `registry/resources.json`.
- Tool references live in `registry/tools.json`; run `node scripts/build-tools-doc.js` after changing them.
- Bundles live in **`bundles/bundles.json`**. Each references 5–15 existing skill IDs. Explain the intended task and overlap with existing bundles before adding one.
- Powers live in `powers/powers.json`: guided task workflows with catalog references and acceptance checks, validated by `cli/lib/powers.js`. They do not run an autonomous workflow or add a generic install command.

Non-skill IDs retain the full path below their resource directory, for example `rule/python/coding-style` and `template/expo/AGENTS`. IDs are globally unique. Names are allowed to repeat. A catalog listing does not establish runtime support in every agent.

Imported agent definitions need explicit source and rights evidence before the catalog can label them distributable. Existing unreviewed imports remain references. Do not resolve uncertain provenance by assigning a local MIT label.

## Code changes

Keep the dependency-free Node stack unless the change justifies a dependency. Behavioral changes need focused tests using `node:test`. Run:

```bash
npm test
bash scripts/check-all.sh
node site/build.js
```

Regenerate stale outputs through their builders. The full gate checks source/registry consistency, static scan results, licensing, generated documents, and catalog validity. UI changes also need real browser and responsive checks. State what you tested and what you did not test.

## Report a useful task

Use the [use-case form](https://github.com/AkshatNaruka/aidentity/issues/new?template=use-case.yml) for an actual workflow: task, agent/version, resource ID, expected artifact, observed result, and reproducible command. Scrub private paths, prompts, memory, and credentials. Use the broken-entry form for a dead link or incorrect metadata.

We aim to keep contributions small enough to review and reproduce. No response-time guarantee is implied. Be direct about the work and considerate toward the person.
