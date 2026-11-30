# Aidentity resource workbench

## Purpose and authorization

The user requested deep research into Copybook and similarly useful websites, a proper plan, and transformation of the entire website. This document records the design for that authorized implementation. Existing uncommitted catalog, CLI, MCP, and product work must be preserved. No deployment or commit is included.

## Product decision

Build a useful library that opens directly into discovery. The primary journey is search or choose a task, inspect a resource, read its usage and provenance, then copy a prompt or preview an installation. Keep the static, zero dependency architecture and shared catalog.

Three approaches were considered: a larger marketing site (explains the product but delays use), a flat directory (fast but hard to choose from), and a persistent library workspace with curated entry points. Choose the workspace: it combines Copybook's immediate utility with Aidentity's existing breadth and source evidence.

## Information architecture

- Shared navigation: Discover, All resources, Collections, Task guides, Saved resources; secondary links to setup, role playbooks, guides, sources, CLI/MCP, contribution.
- Discover: compact introduction, search, an immediately copyable first-party starter prompt, six selected resources, six practical collections, existing task guides, and a short connection panel.
- Library: text, type, category, source, availability and collection filters; relevance/name sorting; URL state; saved selections and exports. All entries remain in readable HTML without JavaScript.
- Collections: six editorial selections built from canonical IDs, with rationale, an ordered reading path, individual resource links, and a link to the filtered library. Collections are suggestions, not automatic task execution.
- Resource detail: purpose, how to use, exact source file, client-specific skill preview, copy native text where hosted, related resources, license, source, status, and explicitly scoped recorded scan evidence. Canonical skill pages receive this same experience. Reference-only entries never expose hosted text or installation controls.
- Existing setup, powers, source, role, guide and machine-readable routes remain supported and inherit the shared design.

## Presentation

Software / resource application. Retain the existing warm paper and terracotta brand and self-hosted Outfit font. Use dark ink, fine borders, restrained serif display text, compact cards, and a persistent desktop rail. Content is the visual: real resources, native text, commands and workflow steps. No stock photography or invented usage statistics. No shader or timed animation is needed for reading and comparison.

The user asked for a simple, useful site like Copybook. Content-driven section heights, compact navigation and a compact footer therefore take precedence over the design skill's marketing-only full-screen sections and decorative moments. Motion is limited to entry and pointer feedback, with reduced motion respected.

Voice: technical and direct; name the resource, explain the use, then state the actual action. Counts come from the live local catalog. Curated recommendations carry reasons, never popularity or benchmark claims.

## Data and boundaries

`registry/catalog.json` remains authoritative and is never edited by hand. Editorial collections are a small authored module referencing existing IDs. Browser filters read server-rendered attributes from this catalog. Saved state retains the existing `aidentity:selection:v1` public-ID format. The website has no project filesystem access, model execution, accounts or remote storage. Search and selection do not require network requests.

## Acceptance

1. Existing 640 catalog entries and all old skill URLs remain reachable, with no generated-registry edits.
2. Search, combined facets, sort, collection deep links, saved/share/export, copy and client previews work in a real browser.
3. Restricted entries remain reference-only across aliases and collections.
4. Mobile navigation supports keyboard, Escape, truthful expanded state and no obscured focus. Layout fits 320, 390, 768, 820, 1024 and 1440 pixels.
5. Repository gate, build, browser regression and design diagnostics run, and actual results are saved. No unsupported claim that the site is objectively the best.

## Research

Primary sources examined: [Copybook](https://copybook.page/), [Skills](https://skills.sh/), [Cursor Directory](https://cursor.directory/), [Curated](https://curated.design/), [TOOOLS](https://www.toools.design/), [Component Gallery](https://component.gallery/), [DevDocs](https://devdocs.io/). The companion research document records the broader comparison and evidence. Patterns are adapted; upstream copy, designs and resources are not copied.
