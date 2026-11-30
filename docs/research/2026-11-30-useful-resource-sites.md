# Useful resource websites for Aidentity

Research date: 2026-11-30. Audience: developers choosing resources for more than one coding agent. Scope: 13 primary-source website comparisons. This extends [the agent ecosystem research](2026-11-28-agent-ecosystem.md) from repository strategy into discovery and reading interactions.

## Recommendation

Make Aidentity a useful shelf people can use immediately: find a resource by the problem it solves, read the actual material, and take one clear next action. Preserve a shared catalog for the web, CLI, and MCP. Use Copybook's problem-led reading experience, Component Gallery's vocabulary and comparisons, DevDocs' focused search, and Raycast's explicit selection before handoff.

The distinctive opportunity is a library across resource types with clear source, rights, compatibility, and action boundaries. A prompt can be copied, a redistributable skill can expose an install command, a pointer can open upstream, and a power can explain a guided task. These actions should remain visibly different. This is a design recommendation, not evidence of demand or a claim that managed installation exists.

## Method and evidence limits

All external links below were inspected on 2026-11-30 using web search and text retrieval of public pages, primary documentation, repositories, and licenses. Observation means the retrieved page exposed a control or content, or the maintainer documented the feature. It does not mean that control was clicked or its effect tested. Recommendations are explicitly marked.

No browser automation, account creation, authentication, clipboard test, installation, offline test, accessibility audit, performance benchmark, or user study was performed. Text retrieval cannot establish visual quality at a viewport, animation behavior, keyboard correctness, or responsive layout. Some JavaScript applications exposed little content; their documented capabilities are attributed to their maintainers. Counts, prices, popularity figures, and statuses can change. The report does not treat popularity as quality or quote traffic as independently measured adoption.

No third-party code, prompts, images, or datasets were imported. Rights notes identify evidence and conservative implementation boundaries, not a legal clearance for ingestion. A permissive application license does not automatically cover everything the application indexes. No new skill was installed.

## Website observations and recommendations

### Copybook: a problem, a useful excerpt, a copy action

**Observed.** The [home page](https://copybook.page/) presents an actual two-line resource near the introduction, with a copy control and a destination instruction. The library exposes search, recent additions, topic navigation, agent filters, resource types, short problem statements, excerpts, and copy controls. Navigation includes a personal copies area; settings expose motion and shortcuts. These are visible affordances, not tested persistence or clipboard behavior.

The [example detail page](https://copybook.page/t/two-agents-md-lines-for-vibecoders) separates individual copyable rules, usage instructions, source post, posting date, supported agents, a model/date check, and playbook membership. Its check is Copybook's assertion. The [about page](https://copybook.page/about) explains its editorial position: keep a small rules file and consult a wider shelf when needed, with obsolete tips identified on their pages.

**What is distinctive.** The selection unit is an immediately recognizable problem and a small usable piece of text. Type labels support that reading experience instead of requiring users to understand the taxonomy first.

**Adopt.** Give Aidentity rows a concrete “Use when” line, a real excerpt, and an action whose label names what will be copied. Show source and check dates in details. Offer a few useful first-party examples before asking for setup.

**Boundary.** Do not copy Copybook's identity, copy, or entire layout. Its [terms, updated 2026-11-30](https://copybook.page/terms) state CC-BY-4.0 for original prompts/rules/instructions, MIT for repository code, exclusions for others' quotations, and separate marks. Any later import needs item-level scope review, attribution, source/license links, and modification notices. The terms also set service-access limits. The repeated paid promotion and urgency treatment are unnecessary for Aidentity's initial discovery task.

### skills.sh: searchable inventory with an obvious installation path

**Observed.** The [directory](https://www.skills.sh/) foregrounds a CLI command and compact skill rows with owner/repository and installation counts. It exposes all-time, trending, and hot views, plus topics, packs, official sources, audits, and documentation. The [FAQ](https://www.skills.sh/docs/faq) attributes ranking to aggregated CLI installation telemetry and says pack installation does not require sign-in. These are publisher descriptions, not independently verified measurement practices.

The [find-skills page](https://www.skills.sh/vercel-labs/skills/find-skills) combines the install command, summary, readable SKILL.md, related resources, repository, first-seen date, and separate audit-provider results. The [audit table](https://www.skills.sh/audits) preserves differences between providers instead of presenting one universal safe badge.

**What is distinctive.** A large index remains connected to a predictable developer action and inspectable source text.

**Adopt.** Put a copyable, resource-specific command next to inspectable content when installation is supported. Keep browse ranking and evidence of checks separate. Explain the origin and window of every usage metric Aidentity eventually displays.

**Boundary.** The [Skills CLI license](https://raw.githubusercontent.com/vercel-labs/skills/main/LICENSE) is MIT; indexed repositories need their own licenses checked. Neither a rank nor a successful scan establishes runtime safety, task quality, or client compatibility. Do not add artificial popularity or equate stars with recommendations.

### Cursor Directory: ecosystem specificity and inline rules

**Observed.** The current [home page](https://cursor.directory/) describes community plugins, with search and Trending/Top/New controls. This is broader than an older description of a rules-only directory. The [Next.js page](https://cursor.directory/plugins/nextjs) groups nine rules, shows technology tags, exposes rule text inline, and provides an Add to Cursor affordance. The handoff was not exercised.

**What is distinctive.** One known destination lets the site make the next step unusually specific. A framework page also acts as a container for alternatives rather than pretending every rule is a separate product.

**Adopt.** Let people choose their agent and retain that context in the resource detail view. Group similarly named alternatives under source and technology context. Preview the actual instruction rather than repeating a description.

**Boundary.** Cursor specificity cannot be generalized into a cross-agent guarantee. The retrieved pages did not establish a blanket redistribution license for all submitted rules. Keep unreviewed material as an upstream pointer. Do not inherit unlabeled popularity figures as proof of quality.

### prompts.chat: templates, community discovery, and agent access

**Observed.** The [prompt library](https://prompts.chat/prompts) exposes search, type/category/sort controls, trending selection, tag search, and a create-prompt entry point. The [home page](https://prompts.chat/) includes a fill-in-the-blanks example, making inputs visible before use. The [API documentation](https://prompts.chat/docs/api) describes an MCP-first interface, client-specific connection examples, and an authentication distinction: discovery mostly works without authentication, while saving or private access requires it.

**What is distinctive.** A resource can be useful both as a human-readable template and as a structured agent lookup. Search and use need not force a community account.

**Adopt.** For first-party templates, show required inputs and expected output. Keep public browse/read available before account or environment configuration. Reuse canonical IDs between web and MCP rather than maintaining separate copies.

**Boundary.** The [repository license](https://raw.githubusercontent.com/f/prompts.chat/main/LICENSE) distinguishes MIT source/site-authored content from CC0-1.0 prompt content/data, including user-submitted prompt text. Preserve that distinction in any future import review. The enormous tag inventory is a caution: offer a small relevant set first and search the remainder. Self-hosting and privacy are publisher claims here, not audited properties.

### Smithery: useful discovery must survive service changes

**Observed.** The [current home page](https://www.smithery.ai/) leads with a service-change notice. The [maintainer's transition notice](https://www.smithery.ai/future) says MCP proxy and managed identity shut down on 2026-10-31, while a public, non-proxied registry remains under Arcade. It says curated registry pages use direct vendor MCP URLs, and the Smithery API, Connect, Toolbox, accounts/keys, CLI, and SDKs stop or become deprecated.

**What is distinctive.** This comparison reveals a lifecycle requirement as much as a discovery pattern: a directory listing and a functioning connection service have different lifetimes.

**Adopt.** Show upstream destinations and lifecycle status. Make moved, deprecated, unavailable, and replaced resources intelligible. Record “last checked” separately from “last updated upstream.”

**Boundary.** Do not recommend an old Smithery proxy URL or connection workflow based on historic descriptions. The notice does not grant rights to mirror the registry or listed servers; inspect individual sources if importing. Aidentity should not imply it manages remote connections because it lists their metadata.

### Glama MCP directory: attributes that answer operational questions

**Observed.** The [server index](https://glama.ai/mcp/servers) exposes search, sort choices including update dates and package downloads, language and local/remote/hybrid attributes, and category filters. Listings separate license, quality, and maintenance grades, show upstream/update information, and distinguish official entries. The [attributes page](https://glama.ai/mcp/attributes) describes a large filter vocabulary across servers and hosted connectors. The displayed grades are Glama's assessments, not this report's evaluations.

**What is distinctive.** Discovery goes beyond topic to questions that change how a resource can be used. Server code, hosted connectors, tools, and clients have separate navigation.

**Adopt.** Expose consequential facets first: resource type, compatible client, local versus remote where relevant, distribution rights, and maintenance status. Keep separate evidence for license review, static checks, and runtime testing.

**Boundary.** Do not replace those dimensions with one broad “verified” label. The retrieved pages did not establish a reusable license for Glama's whole dataset or grading work. Link to upstream sources; do not reproduce grades as Aidentity's own. Do not show every available facet on the initial screen.

### Official MCP Registry: versioned identity with a small public interface

**Observed.** The [registry page](https://registry.modelcontextprotocol.io/) exposes name search, a latest-version control, and API/documentation links. Its retrieved body remained in a loading state, so no server-result behavior was verified. The [repository README](https://github.com/modelcontextprotocol/registry) documents namespace ownership verification through GitHub or domain ownership, and publishing with its CLI rather than adding entries by pull request.

**What is distinctive.** Namespaced identity and versioning are foundational concerns, separated from richer directory presentation.

**Adopt.** Preserve source-scoped canonical IDs and versions. Explain what author verification establishes. A claimed namespace and a security review are separate facts. Put advanced API/environment configuration outside ordinary resource selection.

**Boundary.** Official registry inclusion is not a permission to redistribute server implementation or a runtime-quality guarantee. Check implementation and data terms before integrating. The README still contains older preview/API-freeze notices; their dates should not be rewritten as a newly verified availability promise.

### Uiverse: preview the artifact, then reveal code

**Observed.** The [home page](https://uiverse.io/) exposes component/style/creator search and repeated Get code actions. It groups discovery by what people are building, such as forms or loading UI. The [example element page](https://uiverse.io/TaniaDou/witty-rabbit-59) provides creator attribution, tags, related items, variations, and the element's MIT notice. The home page describes output formats including HTML/CSS, Tailwind, React, and Figma. Preview rendering and code export were not tested.

**What is distinctive.** The reusable artifact carries the browsing experience. Creator credit and code access remain close to it.

**Adopt.** Show the real payload for Aidentity's resource type: an excerpt for instructions, an invocation and sample output for a script, and inputs/artifacts/checks for a power. Keep creator/source visible beside the action.

**Boundary.** The site states UI elements are MIT; retain copyright and permission notices if reusing eligible code. That does not license brand assets or unrelated dependencies. Do not adopt animated decorative card treatments as a substitute for a useful preview, or run arbitrary contributed scripts in previews.

### Component Gallery: compare solutions to the same problem

**Observed.** The [index](https://component.gallery/) separates components and design systems, with shared search and technology/features metadata. Its [accordion page](https://component.gallery/components/accordion/) records alternative names, a definition, examples across systems, technology/feature filters, URL copying, and sections covering markup, behavior, usage, and resources. Features include research, accessibility, known issues, and unmaintained status. The [about page](https://component.gallery/about/) explicitly distinguishes a reference collection from ready-to-use components and warns against treating popularity as correctness.

**What is distinctive.** One concept can have many implementations and names. The site makes that relationship navigable without claiming all examples are interchangeable.

**Adopt.** Create task/topic landing pages that compare relevant resources by approach and source. Add aliases so “project instructions,” AGENTS.md, and rules searches can meet. Present known limitations alongside positive capabilities.

**Boundary.** Linking to a design-system example does not grant its license to Aidentity. Keep examples attributed and linked unless reviewed for redistribution. Use an authored comparison only when there is meaningful evidence; avoid generating hundreds of thin topic pages.

### DevDocs: a consistent reading environment and fast retrieval

**Observed.** The [site's text response](https://devdocs.io/) exposed only a JavaScript requirement, search, and Docs/Settings controls. The [maintainer README](https://raw.githubusercontent.com/freeCodeCamp/devdocs/main/README.md) documents combined documentation, instant search, offline support, keyboard navigation, and consistent typography. Its usage section documents keyboard search/result navigation and pinning documentation sets. These features were documented, not exercised.

**What is distinctive.** Repeated reference work benefits from one reading environment instead of a different layout for every source.

**Adopt.** Keep list, search, and reading panes stable across resource types. Make full text readable, linkable, and keyboard reachable. Retain search/filter state when returning from a detail page. Consider optional local saved resources after basic discovery works.

**Boundary.** The README specifies MPL-2.0 for the application and attribution expectations. Individual upstream documentation has its own rights. Aidentity cannot claim offline support merely because a static site is cached. Avoid an offline-download promise until storage, refresh, expiry, and rights behavior are implemented and verified.

### roadmap.sh: a useful order through a broad subject

**Observed.** The [home page](https://roadmap.sh/) offers role-based and skill-based paths and dated maintenance updates. The [frontend page](https://roadmap.sh/frontend) has a specific learning goal and links to projects; the [maintainer repository](https://github.com/nilbuild/developer-roadmap) describes clickable topic nodes. Graph behavior and progress tracking were not tested.

**What is distinctive.** A path answers what to do next, a different question from what exists in a catalog.

**Adopt.** Give a few first-party powers a short readable sequence: prerequisites, selected resources, expected artifacts, and acceptance checks. Let users inspect each linked resource before following the sequence. A plain list is adequate before considering a graph.

**Boundary.** The [repository license](https://github.com/nilbuild/developer-roadmap/blob/master/license) reserves content rights and limits reuse beyond personal use, while allowing links. Treat this as inspiration and a pointer, not a redistributable roadmap dataset. The older kamranahmedse repository URL redirects to nilbuild; old raw URLs returned 404 in this research. Preserve canonical destinations and link-change evidence.

### Ray.so and Raycast Prompt Explorer: one tool per outcome

**Observed.** [Ray.so](https://ray.so/) yielded a minimal Code Images/Export shell in text retrieval. The [repository](https://github.com/raycast/ray-so) describes a collection of separate focused utilities, including code images, icons, prompts, presets, quicklinks, snippets, and themes. The [maintainer's extension page](https://www.raycast.com/Garrett/ray-so) documents theme/padding/background defaults, per-snippet overrides, and export from the browser editor. Image generation/export was not tested.

The [Prompt Explorer](https://ray.so/prompts) shows full prompt content, categories, author credits, and explicit single/multiple selection before Add to Raycast. Its templates expose context inputs such as selected text and named arguments.

**What is distinctive.** A collection can be broad while each tool has a narrow outcome. The import action applies to an explicit selection.

**Adopt.** Keep Copy text, View source, and Preview setup as focused actions. A selected-resources area should explain what is selected and where it will go. Show variable inputs plainly before handing a template to an agent.

**Boundary.** The repository is MIT, with attribution conditions; review individual assets and partner marks separately. Do not show an import success state before destination confirmation. Aidentity's current guided resources must not imply automatic execution or managed restore.

### Claude prompting documentation: the old library URL now teaches techniques

**Observed.** The former [Anthropic prompt-library URL](https://docs.anthropic.com/en/prompt-library/library) redirects to [current prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices). The destination groups guidance by model, general techniques, and migration; it includes contrasting examples and copy controls. This is a reference/guidance comparator, not a currently verified standalone prompt directory.

**What is distinctive.** Guidance explains where a technique applies and what should change across generations instead of treating instructions as timeless.

**Adopt.** Add an authored “Why use this” explanation and a compact input/output example for a few selected resources. Track model-specific applicability and dated evidence where available. Show “not checked” when evidence is missing.

**Boundary.** No redistribution grant for this documentation was established in this research. Link to guidance, do not import its examples or assert equivalent performance across models. Model-specific claims here remain the publisher's claims.

## Proposed Aidentity interaction model

These are recommendations inferred from the comparisons, not observations of existing Aidentity behavior.

1. **Enter through a task or search.** Use a short factual introduction and a working resource immediately below it. Offer a small number of task entry points such as reviewing a change, fixing a bug, and understanding a project. Keep Browse all available. Do not make a visitor choose an agent before reading.
2. **Scan useful rows.** Each result shows title, factual purpose, type, source, and a short real excerpt where rights allow. Avoid decorative thumbnails for text resources. Keep compatible client and the appropriate next action close. Use counts only when generated from the canonical catalog, with clear meaning.
3. **Inspect without losing place.** Open a stable detail page with full text or an upstream pointer, a concrete example when available, compatibility, limitations, license, provenance, and dated evidence. Return to the same query and filters. Give every resource a durable shareable URL.
4. **Take one truthful action.** Use Copy text for eligible instructions; Copy command for supported installable resources; Open upstream for pointers; Read steps for discovery-only powers. Preview setup must say what the preview contains. Copying or selecting is not installation or successful runtime use.
5. **Retain useful selections later.** A lightweight saved shelf can hold stable IDs and explicit local-only state. Consider export/share after it works. Do not require accounts to browse or add a social feed, ratings, or a marketplace before user evidence supports them.

### Priority and acceptance evidence

| Priority | Proposed change | Reference pattern | Evidence needed before claiming it works |
|---|---|---|---|
| First | A real first-party resource people can read and copy on arrival | Copybook | Clipboard contents exactly match the selected text; visible success only after clipboard API success; fallback is usable. |
| First | Unified search with a few consequential filters | DevDocs, Glama | A small fixed task-query set finds relevant canonical resources; aliases work; search state survives detail/back navigation. |
| First | Detail view with source, rights, payload, and exact next action | skills.sh, Uiverse | Pointer entries never expose install/copy-full-content actions; source/license links are correct; long text remains readable. |
| First | Three short first-party task compositions | roadmap.sh, Component Gallery | Resources resolve by canonical ID; prerequisites, outputs, and checks are explicit; no unimplemented execution or recovery claim. |
| Next | Local saved shelf and explicit selection review | Copybook, Raycast | Reload persistence, clear/remove behavior, and unavailable-resource state are verified; scope is labeled. |
| Next | Dated maintenance and evidence details | Smithery, skills.sh | Distinct published/updated/checked dates; moved/deprecated states; scan scope and unknowns visible. |
| Later | Rich comparisons, exports, optional offline reading | Component Gallery, DevDocs | Authored comparisons have evidence; export preserves rights and metadata; offline refresh and expiry behavior tested. |

The implementation should draw from existing `registry/catalog.json` and `powers/powers.json` through their generators. The earlier research describes the intended shared inventory; current data, contracts, and supported actions must be checked before building. Do not create a second hand-maintained web catalog.

## What to avoid

- A homepage dominated by counts, generic AI artwork, or a large feature pitch before a usable resource.
- Unlabeled trending metrics, duplicated social proof, and popularity presented as safety evidence.
- A giant tag cloud or every filter exposed at once.
- Broad safe/verified badges that conflate provenance, rights, static scans, runtime checks, and task outcomes.
- Installing an entire bundle as the default response to reading one small resource.
- A copied reference-site layout or imported assets without explicit rights.
- Treating discontinued services, moved repositories, or redirected libraries as unchanged competitors.

## Validation record

The deliverable is this research document only. External checks are the linked primary-source retrievals above; no browser or product behavior has been accepted.

- `bash scripts/check-all.sh`: 34 behavioral/page-contract tests passed, then the gate exited 1 at the registry freshness step with `registry/skills.json is stale. Run: node scripts/build-registry.js`. Later gate steps did not run. This research document does not change the registry; no generated files were regenerated in this task.
- `git diff --check -- docs/research/2026-11-30-useful-resource-sites.md`: passed. A separate content check confirmed 13 website comparison sections and no em-dash characters. This does not validate links beyond the primary-page retrievals described above.
- No site changes, browser validation, install, import, commit, or publication were performed.
