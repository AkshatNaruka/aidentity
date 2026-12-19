# aidentity | Registry discovery

## Inputs

- [registry/catalog.json](<registry/catalog.json>)
- [cli/lib/resources.js](<cli/lib/resources.js>)
- [powers/powers.json](<powers/powers.json>)

## Process and check

Follow a resource through CLI resolution. Compare returned IDs with the canonical catalog and run npm test.

## Output

Keep the change in the owning source tree. Report the changed paths and evidence for **registry discovery**. Identify any check that could not run.
