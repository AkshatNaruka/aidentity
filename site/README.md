# Aidentity website

A static web app with no npm dependencies, accounts, or project filesystem access.

```bash
node site/build.js            # build site/dist
node site/serve.js            # http://localhost:4173
SITE_URL=https://example.com node site/build.js
```

## Product surfaces

| Route | What it does |
|---|---|
| `/` | Search, copy a first-party starter prompt, and browse selected resources and practical collections |
| `/library/` | Filter by text, type, topic, source, availability and collection; sort, save, share and export |
| `/library/<id>/` | Usage, destination, native-text copy, selected-client install preview, provenance and related resources |
| `/collections/`, `/collections/<id>/` | Six authored resource paths with reasons and canonical resource links |
| `/powers/` | Three guided workflows with resource references and acceptance checks |
| `/setup/` | Generates the current role/client/profile dry-run command |
| `/sources/`, `/about/`, `/guides/` | Provenance, check boundaries, and practical instructions |
| `/for-agents/` | CLI/MCP and machine-readable discovery instructions |
| `/skills/<id>/` | Canonical skill URLs use the same detailed reading experience; raw `SKILL.md` URLs remain available |
| `/share/` | Noindex source page for the 1200 × 630 social preview image |

## Shared sources

`registry/catalog.json` is generated from the skill registry, curated resource metadata, native files, bundles, and `powers/powers.json`. `site/lib/discovery.js` renders discovery, collections and resource details; `site/lib/editorial.js` holds authored recommendations referencing exact catalog IDs. `site/lib/product.js` retains task/setup/trust/guidance surfaces. `site/lib/shell.js` renders shared navigation and footer. `site/build.js` composes the site, existing role pages and machine endpoints. Canonical MCP tool definitions live in `cli/lib/mcp-tools.js`.

Do not edit generated registries or `site/dist`. A site build publishes `catalog.json`, `powers.json`, `search.json`, `agent.json`, `llms.txt`, OpenAPI, sitemaps, and discovery manifests. `SITE_URL` controls canonical URLs and project-site deployment paths.

## Browser behavior

`product.js` progressively adds filters, sorting, URL state, saved selections, setup/client previews, keyboard search and mobile navigation. `/` or Cmd/Ctrl+K focuses search outside editable fields. Without JavaScript, all catalog rows and guides remain readable. Saved selections use `aidentity:selection:v1`; skill preview client choice uses `aidentity:agent:v1`, with a visit-only fallback when storage is unavailable. Shared links contain known public IDs, not private files. Exports are metadata, not an installation manifest. No account, analytics, or remote storage is used. The font is self-hosted with its SIL OFL license in `assets/fonts/`.

The desktop rail, compact reading layout and content-driven section heights follow the user's request for a simple resource site. The marketing design checker's full-screen sections and decorative moments are not product requirements for this reading application. Run its diagnostics and report their findings alongside functional checks.

## Verification

```bash
bash scripts/check-all.sh
node site/build.js
npm run test:browser
```

The optional browser check requires Node 22+ and Chrome. It opens an isolated headless profile, checks search/facets/sort, collections, exact copy/share/export payloads, saved selection and client persistence, responsive layouts, keyboard focus, reduced motion, and no-JavaScript rendering, then closes its own process. Set `AIDENTITY_QA_CHROME` for a custom executable. It writes evidence to `docs/validation/2026-11-30-web-browser.json`, screenshots to `docs/assets/`, and renders `site/social.html` to `assets/og.png`. Rebuild afterward to publish the refreshed social image.

The functional test intercepts clipboard/export payloads; it does not prove the operating system clipboard, a downloaded file, a real model outcome, or production hosting. See `docs/validation/2026-11-28-web-product-launch.md` for release findings and design-check limitations.
