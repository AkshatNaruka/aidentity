# Unified resource discovery

These commands are available in this checkout. npm availability depends on publishing a release containing them.

```bash
node cli/index.js resources
node cli/index.js resources debugging
node cli/index.js resources --type template --json
node cli/index.js resource template/expo/AGENTS --json
```

Supported types: `skill`, `agent`, `rule`, `template`, `prompt`, `command`, `hook`, `script`, `memory`, `tool`, and `bundle`, plus `power` for guided task compositions.

Queries match all supplied words, case-insensitively, across ID, name, description, category, tags, and source repository. Exact ID or name matches sort first; ties sort by ID. Human output shows at most 20 entries. `--json` returns every match:

```json
{
  "query": "no-matching-resource",
  "type": "memory",
  "total": 0,
  "entries": []
}
```

The example above shows an empty result. Each matching entry has an exact ID, type, description, status, source, license, distribution status, nullable path, and nullable install reference. Bundles also include `resources`, an array of skill IDs. Detail JSON is the entry itself. Use the exact ID for `resource`; ambiguous filename suffixes are not resolved.

No matches is a successful response with `total: 0` and `entries: []`. An unknown type, missing detail ID, or unknown exact ID exits with status 1 and a message on stderr.

Discovery only reads metadata. A null install command means no generic installer is offered for that entry. A standalone script is a reference to automation for this repository, not a script that has been run. Tool install references configure external software and need their own review.

Index-only resources have null paths and install commands plus an upstream URL. Unreviewed imported agents use `LicenseRef-Unverified` and are reference-only until their rights evidence is documented. Existing legacy setup/install paths are separate from this read-only interface; this milestone does not certify their complete lifecycle behavior.

## Data and generated output

`registry/catalog.json` is generated from the skill registry, source metadata, resource directories, tools, bundles, and `registry/resources.json`. The static site publishes that same artifact as `catalog.json`. The CLI and the site endpoint therefore share the inventory. The website's unified library and the read-only MCP resource tools now use this inventory too. Existing skill-specific endpoints and commands retain their contracts.

Run `node scripts/build-catalog.js` after changing an input. `--check` validates IDs, paths, composition references, distribution metadata, counts, and content freshness. The generation date alone does not make this catalog stale. Other existing generators may still require regeneration when their embedded date changes.

The catalog version is 2.0.0 because nested non-skill IDs change. Root-level non-skill IDs remain unchanged. Nested IDs now include the directory to resolve existing collisions. Consumers holding old IDs such as `template/AGENTS`, `rule/coding-style`, or `prompt/analysis` must search for and select the intended scoped ID. Restricted skill pointers now retain upstream metadata. The CLI's existing skill-specific `search`, `list`, `info`, `add`, `recommend`, role setup, and MCP commands keep their contracts.
