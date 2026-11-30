# Unified Resource Discovery Implementation Plan

> **For agentic workers:** Use the executing-plans workflow task-by-task. This delivery executes inline under the user's “plan and proceed” instruction. Do not create commits or publish as part of this plan. Preserve pre-existing edits in `cli/mcp.js` and `.claude/skills/`.

**Goal:** Make the existing generated catalog a usable, unambiguous discovery surface across resource types.

**Architecture:** Reuse the skill registry and catalog builder. Extract catalog construction and semantic validation into a testable Node module; add read-only CLI resource commands over its generated output. Publish the same catalog through the existing site build.

**Tech stack:** CommonJS, Node.js >=18, node:test, static site generator. Zero new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-28-portable-agent-library-design.md`, milestone 1 only.

## Global constraints

- Retain native files and one generated inventory at `registry/catalog.json`.
- Derived files must never be hand-edited.
- A resource ID is globally unique.
- Index-only resources have `path: null`, `install: null`, and an upstream URL.
- Generic resource discovery does not execute scripts or install arbitrary files.
- Preserve existing skill search, install, role setup, recommendation, and MCP contracts.
- No dependencies, external writes, global installations, or unrelated file cleanup.

## Files and interfaces

- `scripts/lib/catalog.js`: export `buildCatalog(root)` and `validateCatalog(catalog, root)`; build source metadata and entries; validate IDs, paths, counts, and pointer behavior.
- `scripts/build-catalog.js`: invoke the shared builder and validator; serialize only generated output. During `--check`, compare content without requiring today's date to match.
- `registry/resources.json`: deliberate standalone-script and memory-template metadata. No recursive machine search.
- `registry/catalog.schema.json`: admit null pointer paths, bundles, scripts, and upstream metadata.
- `cli/lib/resources.js`: export `searchResources(entries, {query, type})` and `findResource(entries, id)` with deterministic results and explicit errors.
- `cli/index.js`: add `resources` and `resource`; preserve existing commands.
- `tests/catalog.test.js`, `tests/resources.test.js`: behavior and subprocess integration tests.
- `scripts/generate-notices.js`, `tests/notices.test.js`: distinguish hosted first-party content from restricted pointers when refreshing stale notices.
- `package.json`, `scripts/check-all.sh`, `.github/workflows/registry.yml`: wire tests and include referenced standalone resources in npm distribution.
- `README.md`, `CONTRIBUTING.md`, `docs/resources.md`, `.github/ISSUE_TEMPLATE/use-case.yml`: accurate entry and contribution paths, explicit proof boundary.

## Task 1: Catalog correctness and coverage

Consumes: current registry, sources, tools, bundles, and resource directories. Produces: unique typed entries, safe pointers, curated memory/scripts, and a reproducible catalog.

- [x] Write regression tests using `node:test` for globally unique IDs, distinct nested rule/template IDs, README exclusion, null-path pointers, curated script/memory coverage, bundle membership, and conservative imported-agent provenance.
- [x] Run `node --test tests/catalog.test.js` and confirm the existing generator fails these invariants.
- [x] Implement `buildCatalog(root)` with full relative paths for nested non-skill IDs. Prefer frontmatter descriptions; otherwise use a factual heading or resource filename. Exclude imported Fabric internals and README files from discovery. Curated standalone resources load from `registry/resources.json`.
- [x] Build bundles from `bundles/bundles.json`, preserving their skill references and CC-BY-4.0 writing license. Keep their `install` null because the generic CLI has no bundle install command.
- [x] Preserve skill provenance/upstream fields. Mark unreviewed imported and free-model agent files reference-only with null path/install and `LicenseRef-Unverified`, linking to the repository file. Do not infer verified safety.
- [x] Add `validateCatalog` checks for duplicate IDs, missing hosted files, path escapes/symlinks, counts, valid resource types, and index-only installation claims. Allow schema path null; require pointer upstream URL.
- [x] Update the CLI wrapper so check mode compares a newly built candidate with the current artifact while ignoring only `generated_at`; real metadata changes still fail. Regenerate with `node scripts/build-catalog.js`.
- [x] Run `node --test tests/catalog.test.js` and inspect generated entry counts and examples.

## Task 2: Read-only CLI discovery

Consumes: generated `catalog.entries`. Produces: `resources [query]` and `resource <id>` in terminal and JSON forms.

- [x] Add tests that spawn `node cli/index.js resources debugging --json`, `resources --type template --json`, and `resource template/expo/AGENTS --json`. Assert the selected entries and fields rather than terminal color output.
- [x] Add invalid-type, unknown-ID, multiword query, no-match, and index-only tests. JSON list shape is `{query, type, total, entries}`. JSON detail is the catalog entry. Empty searches return total 0. Invalid type or detail ID exits nonzero with a useful message.
- [x] Run `node --test tests/resources.test.js` to demonstrate missing commands.
- [x] Implement `searchResources` as case-insensitive all-token matching across ID, name, description, tags, category, and source. Prefer exact ID/name matches; break ties by stable ID order. Validate type against catalog schema.
- [x] Implement exact-ID `findResource`, with an explicit unknown-ID error. Do not guess an ambiguous suffix.
- [x] Wire commands and help into `cli/index.js`. Show type, ID, description, source, license, and reference/install status. Limit human list output to 20 entries and point to `--json` for the full result. No execution or writes.
- [x] Run both test files; smoke existing `search`, `info`, `recommend`, and setup dry-run behavior.

## Task 3: Distribution and contributor entry

Consumes: new discovery contract. Produces: npm includes referenced files, documented source workflow, and a task-feedback issue form.

- [x] Add `test: node --test tests/*.test.js`. Invoke it in the local gate, validation, prepublish checks, and relevant CI paths.
- [x] Include standalone scripts, memory template, and templates in package `files`; verify package contents rather than assuming local files ship.
- [x] Document development commands using `node cli/index.js` until a new release is actually published. Label proposed powers and lifecycle features as roadmap items.
- [x] Rewrite README first-use copy around a concrete setup preview and unified resource discovery. Remove hardcoded catalog/source counts and absolute safety or feature-parity claims. Keep source/license details linked to generated data.
- [x] Correct CONTRIBUTING: hosted skills come from `skills/<source>/...` with upstream license and manifest/source metadata; restricted sources use `registry/pointers/`. Never edit generated JSON. Bundles live in `bundles/bundles.json`.
- [x] Add a use-case form collecting task, agent, expected result, actual result, reproducible command, and optional scrubbed evidence. Do not collect secrets or private memory.

## Task 4: Final validation and evidence

- [x] Regenerate only through supported scripts: registry, security report, setup prompts if needed, catalog, tool docs, notices as required by freshness checks.
- [x] Run `npm test`, `bash scripts/check-all.sh`, and `node site/build.js`. Resolve failures from their root cause; preserve baseline evidence separately.
- [x] Inspect `npm pack --dry-run --json`: CLI modules and every non-null catalog path are present, except explicitly external reference resources. No new tarball or publish is required.
- [x] Confirm `site/dist/catalog.json` matches `registry/catalog.json`. This is artifact-level site proof; no browser UI changed in this milestone.
- [x] Run `git diff --check`, review changed-file scope, and confirm original MCP modifications are preserved.
- [x] Write `docs/validation/2026-11-28-resource-discovery.md` with command results, remaining warnings, and unrun browser/native/runtime checks.

## Follow-on work

Execution evidence: `docs/validation/2026-11-28-resource-discovery.md`. The added notices correction was validated with its own failing-then-passing regression test.

The design contains separate acceptance criteria for powers, recoverable installation, and app UI. They need their own implementation plans over the proven catalog and pilot evidence. This milestone makes no claim that the full portable setup manager has shipped.
