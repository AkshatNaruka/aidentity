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
  const { SITE, REPO, GENERATED, layout, write, esc } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const updated = GENERATED;

  const gradeTag = (grade) => `<span class="tag ${grade === "A" || grade === "B" ? "ok" : grade === "F" ? "bad" : "warn"}">${grade}</span>`;

  function comparisonRows(skills, prefix) {
    return skills
      .map(
        (skill, i) => `<tr>
<td class="mono">${String(i + 1).padStart(2, "0")}</td>
<td><a href="${prefix}skills/${esc(skill.id)}/index.html"><strong>${esc(skill.name)}</strong></a><div class="mono">${esc(
          skill.source || ""
        )} · ${esc(skill.license || "")}</div></td>
<td>${gradeTag(skill.grade)}</td>
<td class="mono">${(skill.tokens || 0).toLocaleString("en-US")}</td>
<td class="mono">${esc(skill.license || "")}</td>
<td class="mono">npx aidentity add ${esc(skill.id)}</td>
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
      )} Ten task paths across ${TASKS.length} categories. Each one lists hosted, graded skills with their licence and one-command install.</p></div></section>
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
    )}</p><div class="hero-actions" style="margin-top:22px"><a href="../library/index.html" class="btn btn-ghost">Browse all skills →</a><a href="index.html" class="btn btn-ghost">All tasks →</a></div></div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Compare ${esc(task.name.toLowerCase())} skills</h2>
<p>${esc(task.intent)} ${count(task)} hosted skills match this task. Top ${skills.length}: curated picks first, then best grade and cheapest context.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>#</th><th>Skill</th><th>Grade</th><th>Tokens</th><th>Licence</th><th>Install</th></tr></thead>
<tbody>${comparisonRows(skills, "../")}</tbody>
</table></div>
<p class="section-note">Grade: 12 structural signals, A-F. Tokens: total context cost. Every listed skill is hosted, statically scanned and carries a SHA-256 digest. Updated ${esc(
      updated
    )}.</p>

<h2>How to choose</h2>
<ol class="workflow-list">
<li><h3>Start with the A grades</h3><p>They satisfy 11 or 12 of the 12 structural signals. Fewer gaps means less work for your agent to fill in.</p></li>
<li><h3>Check the token cost</h3><p>Agents preload every skill's name and description. A cheaper skill leaves more room for your actual task.</p></li>
<li><h3>Preview before installing</h3><p>Run <code>npx aidentity add &lt;skill-id&gt; --agent claude --dry-run</code>. Read the proposed files before writing them.</p></li>
</ol>

<h2>FAQ</h2>
${faqHtml}

<h2>Install</h2>
<div class="product-command"><pre><code>npx aidentity add ${esc(skills[0] ? skills[0].id : "<skill-id>")} --agent claude --dry-run</code></pre></div>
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

  write("tasks.json", JSON.stringify(manifest, null, 2) + "\n");
  return { pages: TASKS.length + 1, tasks: manifest.tasks };
};
