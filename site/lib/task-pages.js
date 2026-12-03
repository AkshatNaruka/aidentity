/**
 * Generate the task-directory pages.
 *
 * /tasks/            — all task categories
 * /tasks/<slug>/     — answer block, comparison table, FAQ, install command
 * /tasks.json        — the same data for agents and AI answer engines
 */

const path = require("path");
const { TASKS, picks, count, answer, faq } = require("./tasks");
const { LINE, SHORT } = require("./positioning");

module.exports = function buildTaskPages(ctx) {
  const { SITE, REPO, GENERATED, layout, write, esc, registry } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const updated = GENERATED;

  const gradeTag = (grade) => `<span class="tag ${grade === "A" || grade === "B" ? "ok" : grade === "F" ? "bad" : "warn"}">${grade}</span>`;

  function comparisonRows(skills, prefix) {
    return skills
      .map(
        (skill, i) => `<tr>
<td class="mono" data-label="Rank">${String(i + 1).padStart(2, "0")}</td>
<td data-label="Skill"><a href="${prefix}skills/${esc(skill.id)}/index.html"><strong>${esc(skill.name)}</strong></a><div class="mono">${esc(
          skill.source || ""
        )} · ${esc(skill.license || "")}</div></td>
<td data-label="Grade">${gradeTag(skill.grade)}</td>
<td class="mono" data-label="Tokens">${(skill.tokens || 0).toLocaleString("en-US")}</td>
<td class="mono" data-label="Install">npx aidentity add ${esc(skill.id)}</td>
</tr>`
      )
      .join("");
  }

  function jsonLd(task, skills, url, indexUrl) {
    const graph = [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: `${task.name} skills | Aidentity`,
        description: `${LINE} ${task.name} skills, compared by grade, token cost and licence.`,
        dateModified: updated,
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: "Tasks", item: indexUrl },
          { "@type": "ListItem", position: 3, name: task.name, item: url },
        ],
      },
      {
        "@type": "ItemList",
        name: `Best ${task.name.toLowerCase()} skills`,
        numberOfItems: skills.length,
        itemListElement: skills.map((skill, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: skill.name,
          url: `${site}/skills/${skill.id}/`,
          description: `${skill.grade} grade, ${(skill.tokens || 0).toLocaleString("en-US")} tokens, ${skill.license || "licence not declared"} licence. ${skill.description ? skill.description.slice(0, 160) : ""}`,
          additionalProperty: [
            { "@type": "PropertyValue", name: "quality_grade", value: skill.grade },
            { "@type": "PropertyValue", name: "tokens", value: skill.tokens || 0 },
            { "@type": "PropertyValue", name: "license", value: skill.license || "unknown" },
          ],
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faq(task, skills).map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ];
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  }

  // --- index -------------------------------------------------------------
  const indexUrl = `${site}/tasks/`;
  const cards = TASKS.map(
    (task) => `<a class="collection-card" href="${task.slug}/index.html"><span class="collection-symbol" aria-hidden="true">${esc(
      task.icon
    )}</span><div><h3>${esc(task.name)}</h3><p>${esc(task.intent)}</p><span>${count(task)} skills · browse <span aria-hidden="true">→</span></span></div></a>`
  ).join("");

  write(
    "tasks/index.html",
    layout({
      title: "Browse skills by task",
      description: `${LINE} Pick a task and compare the best skills by grade, token cost and licence.`,
      depth: 1,
      page: "tasks",
      canonical: indexUrl,
      body: `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Directory / By task</p><h1>Start with<br>what you need.</h1><p class="product-lead">${esc(
        LINE
      )} ${TASKS.length} task paths, each with a comparison of hosted, graded skills. Each one lists hosted, graded skills with their licence and one-command install.</p></div></section>
<section class="utility-section"><div class="wrap"><h2>Tasks</h2><div class="collections-grid">${cards}</div><p class="section-note">Lists are generated from the registry's search index, sorted by quality grade then lowest context cost. Updated ${esc(
        updated
      )}.</p></div></section>`,
    })
  );

  // --- one page per task -------------------------------------------------
  const manifest = {
    name: "Aidentity task directory",
    description: `${LINE} Task-based skill picks with grade, token cost, licence and install command.`,
    version: 1,
    updated,
    url: indexUrl,
    source: `${REPO}/blob/main/registry/skills.json`,
    tasks: [],
  };

  for (const task of TASKS) {
    const skills = picks(task, 8);
    const url = `${site}/tasks/${task.slug}/`;
    const faqItems = faq(task, skills);
    const faqHtml = faqItems
      .map((item) => `<h3>${esc(item.q)}</h3><p>${esc(item.a)}</p>`)
      .join("");

    const body = `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Directory / ${esc(
      task.name
    )}</p><h1>${esc(task.name)}<br>skills.</h1><p class="product-lead"><strong>Quick answer.</strong> ${esc(
      answer(task, skills)
    )}</p><p class="breadcrumb"><a href="../../index.html">Home</a> / <a href="../index.html">Tasks</a> / ${esc(task.name)}</p><div class="hero-actions" style="margin-top:22px"><a href="../../library/index.html" class="btn btn-ghost">Browse all skills →</a><a href="../index.html" class="btn btn-ghost">All tasks →</a></div></div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Compare ${esc(task.name.toLowerCase())} skills</h2>
<p>${esc(task.intent)} ${count(task)} hosted skills match this task. Top ${skills.length}: curated picks first, then best grade and cheapest context.</p>
<div class="table-scroll"><table class="table">
<caption class="mono">Hosted ${esc(task.name.toLowerCase())} skills, curated picks first, then highest grade and lowest token cost.</caption>
<thead><tr><th scope="col">#</th><th scope="col">Skill</th><th scope="col">Grade</th><th scope="col">Tokens</th><th scope="col">Install</th></tr></thead>
<tbody>${comparisonRows(skills, "../../")}</tbody>
</table></div>
<p><a class="product-text-link" href="../../library/index.html?q=${encodeURIComponent(task.query)}">View all ${count(task)} matching skills →</a></p>
<p class="section-note">Grade: 12 structural signals, A-F. Tokens: total context cost. Every listed skill is hosted, statically scanned and carries a SHA-256 digest. Updated ${esc(
      updated
    )}.</p>

<h2>How to choose</h2>
<ol class="workflow-list">
<li><h3>Start at the top of the table</h3><p>Curated picks for this task come first, ordered by grade. An A grade satisfies 11 or 12 of the 12 structural signals.</p></li>
<li><h3>Check the token cost</h3><p>Agents preload every skill's name and description. A cheaper skill leaves more room for your actual task.</p></li>
<li><h3>Preview before installing</h3><p>Run <code>npx aidentity add &lt;skill-id&gt; --agent claude --dry-run</code>. Read the proposed files before writing them.</p></li>
</ol>

<h2>FAQ</h2>
${faqHtml}

<h2>Install</h2>
<div class="product-command"><pre><code>npx aidentity add ${esc(skills[0] ? skills[0].id : "<skill-id>")} --agent claude --dry-run</code></pre><button type="button" class="copy-control" data-copy="npx aidentity add ${esc(skills[0] ? skills[0].id : "<skill-id>")} --agent claude --dry-run">Copy</button></div>
<p class="section-note">Supported agents: Claude Code, Cursor, Codex, Gemini CLI, OpenCode, GitHub Copilot. Code MIT · data CC0 · no tracking.</p>
<a class="product-text-link" href="../index.html">Back to all tasks →</a>
</div></section>`;

    write(
      `tasks/${task.slug}/index.html`,
      layout({
        title: `${task.name} skills`,
        description: `${LINE} Compare the best ${task.name.toLowerCase()} skills by grade, token cost and licence. ${count(
          task
        )} hosted skills, updated ${updated}.`,
        depth: 2,
        page: "tasks",
        canonical: url,
        body,
        jsonld: jsonLd(task, skills, url, indexUrl),
        keywords: `${task.name.toLowerCase()} skills, agent skills, ${task.slug} SKILL.md, best ${task.name.toLowerCase()} skills`,
      })
    );

    manifest.tasks.push({
      id: task.slug,
      name: task.name,
      intent: task.intent,
      query: task.query,
      count: count(task),
      url,
      answer: answer(task, skills),
      skills: skills.map((s) => ({
        id: s.id,
        name: s.name,
        grade: s.grade,
        tokens: s.tokens,
        license: s.license,
        install: `npx aidentity add ${s.id}`,
      })),
      faq: faqItems,
    });
  }

  // --- head-term answer page ---------------------------------------------
  const bestUrl = `${site}/best-agent-skills/`;
  const bestSkills = registry.skills
    .filter((skill) => skill.distributable && skill.quality && skill.quality.grade === "A")
    .sort((a, b) => a.tokens - b.tokens || a.id.localeCompare(b.id))
    .slice(0, 10)
    .map((skill) => ({
      id: skill.id,
      name: skill.name,
      grade: skill.quality.grade,
      tokens: skill.tokens,
      license: skill.source.license,
      source: skill.source.repo,
      description: skill.description,
    }));

  const bestAnswer =
    `There is no single "best" AI agent skill: the right one depends on the task. Aidentity indexes ` +
    `${registry.total} skills from ${Object.keys(registry.by_source).length} attributed sources and grades ` +
    `${registry.distributable} hosted skills A-F on twelve structural signals. ${registry.by_grade.A} carry an A grade. ` +
    `The table below lists the ten cheapest A-grade skills by context cost. Larger public directories claim ` +
    `1.5M-4M skills, but those counts are self-reported and include heavy duplication.`;

  const bestFaq = [
    { q: "What are the best AI agent skills in 2026?", a: "Pick by task, not by a global ranking. The ten skills below are A-grade (11 or 12 of 12 structural signals) and cheapest in context cost. For a specific job, use one of the ten task pages, which compare relevant skills by grade, token cost and licence." },
    { q: "What is a good skills.sh alternative?", a: "Aidentity is a smaller, curated directory: 580 skills with canonical IDs, upstream licences, SHA-256 digests, published grades and task-based comparison pages. Public counts for larger directories are self-reported and do not reconcile; roughly 47% of public SKILL.md files are byte-identical duplicates." },
    { q: "How many AI agent skills are there?", a: "Public directories claim between 1.5 million and 4 million entries, but those figures are each site's own self-reported counts, conflict across sources, and include large numbers of duplicates. Aidentity indexes 580 skills with 531 hosted and graded." },
    { q: "Are AI agent skills safe to install?", a: "A passing static scan is evidence, not a guarantee. Snyk's ToxicSkills research found flaws in 36.8% of 3,984 audited skills. Every hosted Aidentity skill carries a static scan record, SHA-256 digest and licence; read the SKILL.md before installing." },
    { q: "How do I install an AI agent skill?", a: "Run npx aidentity add <skill-id> --agent claude --dry-run to preview the files, then omit --dry-run. Claude Code, Cursor, Codex, Gemini CLI, OpenCode and GitHub Copilot are supported." },
  ];

  const bestRows = bestSkills
    .map(
      (skill, i) => `<tr>
<td class="mono" data-label="Rank">${String(i + 1).padStart(2, "0")}</td>
<td data-label="Skill"><a href="../skills/${esc(skill.id)}/index.html"><strong>${esc(skill.name)}</strong></a><div class="mono">${esc(
        skill.source
      )} · ${esc(skill.license)}</div></td>
<td data-label="Grade"><span class="tag ok">A</span></td>
<td class="mono" data-label="Tokens">${skill.tokens.toLocaleString("en-US")}</td>
<td class="mono" data-label="Install">npx aidentity add ${esc(skill.id)}</td>
</tr>`
    )
    .join("");

  const bestJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", url: bestUrl, name: "Best AI agent skills in 2026", description: bestAnswer, dateModified: updated },
      { "@type": "ItemList", name: "Best AI agent skills by grade and context cost", numberOfItems: bestSkills.length,
        itemListElement: bestSkills.map((skill, i) => ({ "@type": "ListItem", position: i + 1, name: skill.name, url: `${site}/skills/${skill.id}/` })) },
      { "@type": "FAQPage", mainEntity: bestFaq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  }).replace(/</g, "\\u003c");

  write(
    "best-agent-skills/index.html",
    layout({
      title: "Best AI agent skills in 2026",
      description: `${LINE} Ten cheapest A-grade skills, plus how this directory compares to the large public catalogs. Updated ${updated}.`,
      depth: 1,
      page: "best",
      canonical: bestUrl,
      jsonld: bestJsonLd,
      keywords: "best AI agent skills, top agent skills 2026, skills.sh alternative, agent skill directory",
      body: `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Directory / Best of</p><h1>Best AI agent<br>skills.</h1><p class="product-lead"><strong>Quick answer.</strong> ${esc(
        bestAnswer
      )}</p><p class="breadcrumb"><a href="../index.html">Home</a> / <a href="../tasks/index.html">Tasks</a> / Best skills</p></div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Ten cheapest A-grade skills</h2>
<p>11 or 12 of 12 structural signals, ordered by lowest total context cost. Every entry is hosted, statically scanned and installable.</p>
<div class="table-scroll"><table class="table">
<caption class="mono">A-grade skills, cheapest context first.</caption>
<thead><tr><th scope="col">#</th><th scope="col">Skill</th><th scope="col">Grade</th><th scope="col">Tokens</th><th scope="col">Install</th></tr></thead>
<tbody>${bestRows}</tbody>
</table></div>

<h2>How this directory compares</h2>
<div class="table-scroll"><table class="table">
<caption class="mono">Self-reported public counts; treat as claims, not measurements.</caption>
<thead><tr><th scope="col">Directory</th><th scope="col">Claimed size</th><th scope="col">Provenance</th><th scope="col">Task curation</th></tr></thead>
<tbody>
<tr><td data-label="Directory">Aidentity</td><td data-label="Size" class="mono">${registry.total} indexed</td><td data-label="Provenance">Licence, upstream URL, SHA-256, A-F grade on every hosted skill</td><td data-label="Curation">Ten generated task pages with comparison tables</td></tr>
<tr><td data-label="Directory">skills.sh</td><td data-label="Size" class="mono">1.5M (self-reported)</td><td data-label="Provenance">Install leaderboard, security audits per listing</td><td data-label="Curation">Search and install ranks; 13.7% of top-600 listings no longer install</td></tr>
<tr><td data-label="Directory">SkillsMP</td><td data-label="Size" class="mono">4M (self-reported)</td><td data-label="Provenance">Crawled SKILL.md; licences unchecked</td><td data-label="Curation">Keyword, category and occupation browse</td></tr>
</tbody>
</table></div>
<p class="section-note">Counts conflict across sources and include heavy duplication (~47% of public SKILL.md files are byte-identical). See the <a href="${REPO}/blob/main/docs/research/2026-12-03-skills-directory-market.md">market research with sources and caveats</a>.</p>

<h2>FAQ</h2>
${bestFaq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}

<h2>Browse by task</h2>
<p>Pick the job instead of a global ranking. <a class="product-text-link" href="../tasks/index.html">All ten task paths →</a></p>
</div></section>`,
    })
  );

  manifest.best_page = bestUrl;
  write("tasks.json", JSON.stringify(manifest, null, 2) + "\n");
  return { pages: TASKS.length + 2, tasks: manifest.tasks };
};
