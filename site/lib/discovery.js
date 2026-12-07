const fs = require('node:fs');
const path = require('node:path');
const { collections, featured, getRelated, getUsage } = require('./editorial');
const { badgeMarkdown } = require('../../cli/lib/badge');
const positioning = require('./positioning');

module.exports = function discovery(ctx) {
  const { ROOT, SITE, REPO, catalog, registry, rolesData, layout, write, esc, renderMarkdown, schema } = ctx;
  const site = String(SITE).replace(/\/$/, '');
  const byId = new Map(catalog.entries.map(entry => [entry.id, entry]));
  const skillById = new Map((registry.skills || []).map(skill => [skill.id, skill]));
  const security = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry/security.json'), 'utf8'));
  const clean = value => String(value || '').replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').trim();
  const name = entry => entry.name === 'AGENTS' ? `${entry.id.split('/')[1]} project instructions` : entry.name.replace(/-/g, ' ');
  const href = (entry, prefix = '') => `${prefix}${entry.type === 'skill' ? 'skills' : 'library'}/${entry.id}/index.html`;
  const canonicalFor = (entry) => `${site}/${entry.type === 'skill' ? 'skills' : 'library'}/${entry.id}/`;
  const copy = (value, label) => `<button type="button" class="copy-control" data-copy="${esc(value)}">${label}</button>`;
  const command = value => `<div class="product-command"><pre><code>${esc(value)}</code></pre>${copy(value, 'Copy preview command')}</div>`;
  const types = Object.keys(catalog.by_type).sort();
  const sourceCount = new Set(catalog.entries.map(e => e.source.key)).size;
  const installableSkills = catalog.entries.filter(e => e.type === 'skill' && e.distributable).length;

  function page(file, title, body, depth = 1, current = 'library', description = '', canonical = null, extra = {}) {
    write(file, layout({
      title,
      body,
      depth,
      page: current,
      description,
      canonical: canonical || `${site}/${file.replace(/index\.html$/, '')}`,
      ...extra,
    }));
  }

  function card(entry, prefix = '', recommendation = null) {
    return `<article class="shelf-card"><a href="${href(entry, prefix)}"><div class="shelf-card-top"><span class="resource-kind">${esc(entry.type)}</span><span aria-hidden="true">↗</span></div><h3>${esc(recommendation?.title || name(entry))}</h3><p>${esc(recommendation?.note || clean(entry.description).split(/\.\s/)[0])}</p><div class="shelf-card-meta">${esc(entry.source.repo)}<span>${esc(entry.license)}${entry.distributable ? '' : ' · Reference only'}</span></div></a></article>`;
  }

  function collectionCard(collection, prefix = '') {
    return `<a class="collection-card" href="${prefix}collections/${collection.id}/index.html"><span class="collection-symbol" aria-hidden="true">${collection.symbol}</span><div><h3>${esc(collection.name)}</h3><p>${esc(collection.description)}</p><span>${collection.ids.length} resources <span aria-hidden="true">↗</span></span></div></a>`;
  }

  function sectionHead(title, label, url) {
    return `<div class="shelf-heading"><h2>${title}</h2>${url ? `<a href="${url}">${label} <span aria-hidden="true">→</span></a>` : ''}</div>`;
  }

  function home() {
    const { TASKS } = require("./tasks");
    const homePage = require("./home-page");
    const graded = registry.skills.filter((skill) => skill.quality);
    const passRate = (signal) =>
      Math.round((graded.filter((skill) => skill.quality.signals.includes(signal)).length / graded.length) * 1000) / 10;
    const licensePct = passRate("license");
    const reportUrl = `${REPO}/blob/main/docs/state-of-agent-skills.md`;
    const sourceCount = new Set(catalog.entries.map((entry) => entry.source.key)).size;
    const topGrade = registry.skills
      .filter((skill) => skill.distributable && skill.quality && skill.quality.grade === "A")
      .sort((a, b) => a.tokens - b.tokens || a.id.localeCompare(b.id))
      .slice(0, 10);
    page('index.html', null, homePage({ registry, catalog, tasks: TASKS, topSkills: topGrade, licensePct, reportUrl, sourceCount, esc, command }), 0, 'home', `${positioning.SHORT} Browse ${catalog.total} agent resources by task, role, agent or format.`, `${site}/`, { jsonld: schema.home() });
  }

  function resourceRow(entry, prefix) {
    const text = clean([entry.id, entry.name, entry.description, entry.type, entry.category, ...(entry.tags || []), entry.source.repo].join(' ')).toLowerCase();
    const collectionIds = collections.filter(c => c.ids.includes(entry.id)).map(c => c.id).join(' ');
    return `<article class="resource-row" data-resource-id="${esc(entry.id)}" data-type="${entry.type}" data-category="${esc(entry.category || '')}" data-source="${esc(entry.source.key)}" data-availability="${entry.distributable ? 'hosted' : 'reference'}" data-collections="${collectionIds}" data-search="${esc(text)}" data-license="${esc(entry.license)}"><a class="resource-main" href="${href(entry, prefix)}"><span class="resource-top"><span class="resource-kind">${entry.type}</span><span class="resource-name">${esc(name(entry))}</span><span class="row-arrow" aria-hidden="true">↗</span></span><span class="resource-description">${esc(clean(entry.description))}</span><span class="resource-meta">${esc(entry.source.repo)} <span aria-hidden="true">·</span> ${esc(entry.license)}${entry.distributable ? '' : ' · Reference only'}</span></a><button type="button" data-js-only data-save-resource="${esc(entry.id)}" aria-pressed="false" aria-label="Save ${esc(name(entry))}" class="save-resource">Save</button></article>`;
  }

  function library() {
    const categories = [...new Set(catalog.entries.map(e => e.category).filter(Boolean))].sort();
    const sources = [...new Map(catalog.entries.map(e => [e.source.key, e.source.repo])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
    const selected = featured.map(item => item.id);
    const listed = [...selected.map(id => byId.get(id)), ...catalog.entries.filter(e => !selected.includes(e.id))];
    const options = pairs => pairs.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
    page('library/index.html', 'Resource library', `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Directory</p><h1>Search all resources.</h1><p class="product-lead">${catalog.total} resources from ${sources.length} sources. Filter by type, topic, source, or availability.</p></div></section><section class="library-section"><div class="wrap"><form class="library-controls" id="resource-search" role="search"><div><label for="resource-query">Search resources <kbd>/</kbd></label><input id="resource-query" name="q" type="search" placeholder="Search a task, tool, or resource name" autocomplete="off"></div><div><label for="resource-type">Resource type</label><select id="resource-type" name="type"><option value="">All types</option>${options(types.map(t => [t, `${t[0].toUpperCase() + t.slice(1)} (${catalog.by_type[t]})`]))}</select></div><button type="submit" class="btn btn-primary">Search resources</button><details class="filter-details" id="more-filters"><summary>Refine your search</summary><div class="facet-fields"><label for="resource-category">Topic<select id="resource-category" name="category"><option value="">All topics</option>${options(categories.map(c => [c, c.replace(/-/g, ' ')]))}</select></label><label for="resource-source">Source<select id="resource-source" name="source"><option value="">All sources</option>${options(sources)}</select></label><label for="resource-availability">Availability<select id="resource-availability" name="availability"><option value="">All resources</option><option value="hosted">Hosted resources</option><option value="reference">Reference only</option></select></label><label for="resource-collection">Collection<select id="resource-collection" name="collection"><option value="">All collections</option>${options(collections.map(c => [c.id, c.name]))}</select></label></div></details></form><div class="library-viewbar" data-js-only><div class="view-switch"><button type="button" id="view-all" aria-pressed="true">All resources</button><button type="button" id="view-saved" aria-pressed="false">Saved <span id="selection-count">0</span></button></div><div class="selection-actions"><button type="button" id="selection-share">Copy selection link</button><button type="button" id="selection-export">Export selection</button></div></div><div class="results-line"><div class="results-status"><p class="library-status" id="library-status" role="status" aria-live="polite">${catalog.total} resources</p><button type="button" id="clear-library-filters" data-js-only hidden>Clear filters</button></div><label for="resource-sort">Sort by <select id="resource-sort" name="sort"><option value="recommended">Recommended</option><option value="name">Name A–Z</option></select></label></div><p class="selection-message" id="selection-message" role="status"></p><noscript><p>All resources are listed below. Enable browser JavaScript to filter or save a selection.</p></noscript><div class="resource-list" id="resource-list">${listed.map(e => resourceRow(e, '../')).join('')}</div><div id="resource-empty" class="resource-empty" hidden><h2>No resources match.</h2><p>Try fewer words or clear the filters. Your saved resources will stay saved.</p><button type="button" id="resource-reset" class="btn btn-secondary">Clear filters</button></div><button type="button" class="btn btn-secondary load-more" id="resources-more" data-js-only hidden>Show more resources</button></div></section>`, 1, 'library', `Search and filter all ${catalog.total} Aidentity AI agent resources by task, format, topic, source, and license.`, `${site}/library/`, {
      jsonld: schema.collectionPage({
        name: 'Aidentity AI Agent Resource Library',
        description: `Searchable directory of ${catalog.total} AI agent skills, agents, prompts, rules, templates, scripts, and tools.`,
        url: `${site}/library/`,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'Library', url: `${site}/library/` },
        ],
        items: listed.slice(0, 30).map(e => ({ name: name(e), url: canonicalFor(e) })),
      }),
    });
    for (const entry of catalog.entries) writeDetail(entry, false);
  }

  function detail(entry) {
    const depth = 1 + entry.id.split('/').length;
    const p = '../'.repeat(depth);
    const origin = entry.upstream?.url || entry.source.url;
    const usage = getUsage(entry);
    const scan = security.skills?.[entry.id];
    const scanNote = !entry.distributable ? 'Instructions not scanned; upstream reference only' : !scan || !scan.files_scanned ? 'No skill content scan recorded for this resource' : scan.verified ? `${scan.findings_count ?? 0} findings across ${scan.files_scanned} files in the recorded scan` : 'Review findings in the scan report';
    let raw = '';
    if (entry.distributable && entry.path && !['tool', 'bundle', 'power'].includes(entry.type)) raw = fs.readFileSync(path.join(ROOT, entry.path), 'utf8');
    const install = entry.distributable && entry.type === 'skill' && entry.install;
    const graded = entry.type === 'skill' && entry.distributable ? skillById.get(entry.id) : null;
    const firstSentence = (() => {
      const text = clean(entry.description);
      const match = text.match(/^(.{40,220}?[.!?])(?:\s|$)/);
      return match ? match[1] : text.slice(0, 220);
    })();
    const category = entry.category && entry.category !== 'skill' ? `${entry.category} ` : '';
    const answer = graded && graded.quality && graded.quality.grade
      ? `${name(entry)} is a ${category}skill from ${entry.source.repo}. It scores ${graded.quality.grade} on ${graded.quality.score}/12 structural signals and costs about ${graded.tokens.toLocaleString('en-US')} tokens of context. License: ${entry.license}. Install with ${entry.install}.`
      : entry.distributable
        ? `${name(entry)} is a ${entry.type} from ${entry.source.repo}. License: ${entry.license}.`
        : `${name(entry)} is a ${entry.type} from ${entry.source.repo}, indexed but not hosted by Aidentity. License: ${entry.license}. Read the instructions at the upstream source.`;
    const faqs = entry.type === 'skill'
      ? [
          { q: `What does ${name(entry)} do?`, a: firstSentence },
          {
            q: `How many tokens does ${name(entry)} cost?`,
            a: graded
              ? `About ${graded.tokens.toLocaleString('en-US')} tokens for the skill body, measured as UTF-8 bytes divided by four. Reference files add more when the agent opens them.`
              : 'Aidentity does not measure this entry because the content is not hosted. Read the upstream file for its size.',
          },
          {
            q: `Is ${name(entry)} free to use?`,
            a: /proprietary|unverified|unknown/i.test(entry.license || '')
              ? `The upstream license is recorded as ${entry.license}. Treat the content as not redistributable unless the author grants a license. Aidentity's registry metadata is CC0 1.0.`
              : `The upstream content is licensed ${entry.license}. Aidentity's registry metadata is CC0 1.0. Check the upstream license before copying the skill into your repository.`,
          },
          {
            q: `How do I install ${name(entry)}?`,
            a: entry.install
              ? `Run ${entry.install} --agent claude --dry-run, inspect the preview, then remove --dry-run.`
              : 'Aidentity does not host this entry, so there is no install command. Read it at the upstream source under its license.',
          },
        ]
      : [];
    const faqHtml = faqs.length
      ? `<div class="faq-block"><h2>Common questions</h2>${faqs.map((item) => `<h3>${esc(item.q)}</h3><p>${esc(item.a)}</p>`).join('')}</div>`
      : '';
    const badgeCta = graded && graded.quality && graded.quality.grade
      ? (() => {
          const markdown = badgeMarkdown(entry.id, { grade: graded.quality.grade, tokens: graded.tokens, site });
          const src = `${p}badge/${entry.id}.svg`;
          return `<div class="badge-cta"><div><p class="product-eyebrow">Quality badge</p><h2>Put this grade in your README.</h2><p>Scored <strong>${graded.quality.grade}</strong> on ${graded.quality.score}/12 signals, about ${graded.tokens.toLocaleString('en-US')} tokens. The badge is a static SVG on this origin with no tracking.</p><a class="product-text-link" href="${p}check/index.html">Grade a new version →</a></div><div><p><img src="${src}" alt="Aidentity badge: grade ${graded.quality.grade}, ${graded.tokens} tokens" height="20" loading="lazy"></p><div class="product-command"><pre><code>${esc(markdown)}</code></pre>${copy(markdown, 'Copy badge Markdown')}</div></div></div>`;
        })()
      : '';
    const body = `<section class="utility-hero resource-title"><div class="wrap"><a class="breadcrumb-link" href="${p}library/index.html">Library</a><span class="breadcrumb-divider" aria-hidden="true">/</span><a class="breadcrumb-link" href="${p}library/index.html?type=${entry.type}">${entry.type}</a><div class="detail-heading"><div><p class="product-eyebrow">${esc(entry.source.repo)}</p><h1>${esc(name(entry))}</h1><p class="answer-block"><strong>Short answer:</strong> ${esc(answer)}</p><p class="product-lead">${esc(clean(entry.description))}</p><div class="detail-tags"><span class="resource-kind">${entry.type}</span><span>${esc(entry.license)}</span><span>${entry.distributable ? 'Hosted resource' : 'Reference only'}</span></div></div><button data-js-only class="save-resource detail-save" type="button" data-detail-save="${esc(entry.id)}" aria-pressed="false">Save resource</button></div><p id="detail-save-status" class="selection-message" role="status"></p></div></section>
<section class="resource-detail"><div class="wrap resource-detail-grid"><div class="resource-content"><div class="usage-panel"><p class="product-eyebrow">How to use this ${entry.type}</p><h2>${esc(usage.title)}</h2><p>${esc(usage.action)}</p><dl class="usage-destination"><div><dt>Where it goes</dt><dd>${esc(usage.destination)}</dd></div><div><dt>What to check</dt><dd>${esc(usage.check)}</dd></div></dl>${install ? `<label class="client-label" for="resource-agent">Your agent<select id="resource-agent"><option value="claude">Claude Code</option><option value="codex">Codex</option><option value="cursor">Cursor</option><option value="gemini">Gemini CLI</option><option value="opencode">OpenCode</option><option value="copilot">GitHub Copilot</option></select></label><div id="resource-install" data-install-base="${esc(entry.install)}">${command(entry.install + ' --agent claude --dry-run')}</div><p class="section-note">Run in your project terminal. A file destination does not establish runtime compatibility.</p>` : `<a class="btn btn-secondary" href="${esc(origin)}" rel="noopener">Read upstream instructions ↗</a>`}${entry.type === 'power' ? `<p><a class="btn btn-primary" href="${p}powers/${entry.id.slice(6)}/index.html">Read task guide</a></p>` : ''}</div>
${badgeCta}
${raw ? `<div class="native-file-head"><div><h2>The native file</h2><p>${esc(entry.path)}</p></div><button type="button" class="copy-control" data-copy-target="#native-file">Copy native text</button></div><p class="section-note"><a href="source.txt">Read the native file →</a> · Review these instructions before using them.</p><pre id="native-file" hidden>${esc(raw)}</pre><details class="native-document" open><summary>Read resource instructions</summary><div class="prose native-content">${entry.type === 'script' || entry.type === 'hook' ? `<pre class="resource-source"><code>${esc(raw)}</code></pre>` : renderMarkdown(raw.replace(/^---[\s\S]*?\n---\s*\n?/, ''))}</div></details>` : !entry.distributable ? `<div class="reference-notice"><h2>Reference only</h2><p>Aidentity links to this resource. Its instructions and install commands are available only from the upstream source under its terms.</p></div>` : ''}
${entry.resources ? `<h2>Included resources</h2><div class="related-list">${entry.resources.map(id => { const e = byId.get(id); return e ? card(e, p) : ''; }).join('')}</div>` : ''}
${faqHtml}
<div class="related-section"><h2>Useful alongside this</h2><p>Related by collection, topic, or format.</p><div class="related-list">${getRelated(catalog.entries, entry).map(e => card(e, p)).join('')}</div></div></div>
<aside class="resource-facts"><h2>Source notes</h2><dl><div><dt>Author / source</dt><dd><a href="${esc(origin)}" rel="noopener">${esc(entry.source.author || entry.source.repo)} ↗</a></dd></div><div><dt>License</dt><dd>${esc(entry.license)}</dd></div><div><dt>Catalog status</dt><dd>${esc(entry.status)}</dd></div><div><dt>Resource ID</dt><dd><code>${esc(entry.id)}</code></dd></div>${entry.path && entry.distributable ? `<div><dt>Native path</dt><dd><code>${esc(entry.path)}</code></dd></div>` : ''}<div><dt>Recorded static scan</dt><dd>${esc(scanNote)}</dd></div></dl><p class="section-note">A static scan does not certify runtime safety or task quality.</p><a class="product-text-link" href="${p}security.json">Read scan evidence ↗</a><a class="product-text-link" href="${p}about/index.html">Understand the checks →</a><a class="product-text-link" href="${esc(origin)}" rel="noopener">View upstream ↗</a>${collections.filter(c => c.ids.includes(entry.id)).map(c => `<a class="in-collection" href="${p}collections/${c.id}/index.html"><span>In this collection</span>${esc(c.name)} ↗</a>`).join('')}</aside></div></section>`;
    return { body, depth, raw, scan, faqs, answer, canonical: canonicalFor(entry) };
  }

  function writeDetail(entry, canonicalSkill) {
    const result = detail(entry);
    const base = `${canonicalSkill ? 'skills' : 'library'}/${entry.id}`;
    if (result.raw) write(`${base}/source.txt`, result.raw);
    const isDuplicateSkillAlias = !canonicalSkill && entry.type === 'skill';
    const breadcrumbs = [
      { name: 'Home', url: `${site}/` },
      { name: entry.type === 'skill' ? 'Skills' : 'Library', url: `${site}/${entry.type === 'skill' ? 'skills' : 'library'}/` },
      { name: name(entry), url: result.canonical },
    ];
    const markdownAlt =
      entry.type === 'skill' && entry.distributable && entry.path
        ? `${site}/skills/${entry.id}/SKILL.md`
        : entry.distributable && result.raw
          ? `${site}/${base}/source.txt`
          : null;
    page(
      `${base}/index.html`,
      `${name(entry)} (${entry.type})`,
      result.body,
      result.depth,
      'library',
      clean(entry.description),
      result.canonical,
      {
        ogType: 'article',
        robots: isDuplicateSkillAlias ? 'noindex,follow' : undefined,
        markdownAlt,
        jsonld: schema.resourceDetail({
          entry,
          url: result.canonical,
          breadcrumbs,
          scan: result.scan,
          faqs: result.faqs,
          answer: result.answer,
        }),
      }
    );
  }

  function skillDetails() {
    for (const entry of catalog.entries.filter(e => e.type === 'skill')) writeDetail(entry, true);
  }

  function collectionsPage() {
    const indexUrl = `${site}/collections/`;
    page('collections/index.html', 'Practical resource collections', `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Curated paths through the library</p><h1>A small set for the task at hand.</h1><p class="product-lead">Six starting points, each with a reason for the resources it includes.</p></div></section><section class="utility-section"><div class="wrap"><h2>Choose a task</h2><div class="collections-grid">${collections.map(c => collectionCard(c, '../')).join('')}</div><p class="section-note">Editorial selections from the existing catalog. Choose the resources that apply to your project.</p></div></section>`, 1, 'collections', 'Curated AI agent collections for debugging, code review, project context, interface design, shipping, research, and writing.', indexUrl, {
      jsonld: schema.collectionPage({
        name: 'Practical AI Agent Resource Collections',
        description: 'Six curated resource paths for debugging, code review, project context, interface design, shipping, and research.',
        url: indexUrl,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'Collections', url: indexUrl },
        ],
        items: collections.map(c => ({ name: c.name, url: `${site}/collections/${c.id}/` })),
      }),
    });
    for (const collection of collections) {
      const colUrl = `${site}/collections/${collection.id}/`;
      page(`collections/${collection.id}/index.html`, collection.name, `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../index.html">← Collections</a><p class="product-eyebrow">${esc(collection.topic)} · ${collection.ids.length} resources</p><h1>${esc(collection.name)}</h1><p class="product-lead">${esc(collection.description)}</p><div class="product-actions"><a class="btn btn-primary" href="../../library/index.html?collection=${collection.id}">Browse this collection</a><a class="btn btn-secondary" href="../../library/index.html?view=saved">View saved resources</a></div></div></section><section class="utility-section"><div class="wrap"><div class="collection-rationale"><h2>Why these resources</h2><p>${esc(collection.reason)}</p></div><div class="collection-path">${collection.ids.map((id, index) => `<div><span class="path-marker" aria-hidden="true">${index === 0 ? 'Start' : 'Then'}</span>${card(byId.get(id), '../../')}</div>`).join('')}</div><div class="collection-next"><h2>Use a focused selection</h2><p>Open a resource, inspect its instructions, and save the ones you need. Share or export your selection from the library.</p><a class="product-text-link" href="../../setup/index.html">Preview your agent setup →</a></div></div></section>`, 2, 'collections', collection.description, colUrl, {
        jsonld: schema.collectionPage({
          name: collection.name,
          description: collection.description,
          url: colUrl,
          breadcrumbs: [
            { name: 'Home', url: `${site}/` },
            { name: 'Collections', url: indexUrl },
            { name: collection.name, url: colUrl },
          ],
          items: collection.ids.map(id => byId.get(id)).filter(Boolean).map(e => ({ name: name(e), url: canonicalFor(e) })),
        }),
      });
    }
    write('collections.json', JSON.stringify({ collections }, null, 2) + '\n');
  }

  return { home, library, skillDetails, collectionsPage };
};
