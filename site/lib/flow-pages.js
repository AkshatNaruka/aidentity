/**
 * Generate The Flow pages.
 *
 * /flow/            — the seven-step spine, with the canonical pick and the
 *                     higher-graded alternative for every step
 * /flow/<slug>/     — one step: install command, acceptance checks, alternatives
 * /flow.json        — the same data for agents and AI answer engines
 */

const { FLOW, FAQ, resolved } = require("./flow");
const { LINE } = require("./positioning");

module.exports = function buildFlowPages(ctx) {
  const { SITE, GENERATED, layout, write, esc } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const updated = GENERATED;
  const up = (depth) => "../".repeat(depth);

  const gradeTag = (grade) =>
    `<span class="tag ${grade === "A" || grade === "B" ? "ok" : grade === "F" ? "bad" : "warn"}">${grade}</span>`;
  const fmt = (n) => (n || 0).toLocaleString("en-US");
  const copy = (value, label) =>
    `<button type="button" class="copy-control" data-copy="${esc(value)}">${label}</button>`;
  const command = (value) =>
    `<div class="product-command"><pre><code>${esc(value)}</code></pre>${copy(value, "Copy install command")}</div>`;
  const skillHref = (prefix, skill) => `${prefix}skills/${skill.id}/index.html`;
  const skillUrl = (skill) => `${site}/skills/${skill.id}/`;
  const alternative = (step) =>
    step.alternatives.length ? step.alternatives[0] : null;
  const mdCell = (value) => String(value == null ? "" : value).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
  const mdSkillUrl = (skill) => `${site}/skills/${skill.id}/`;

  const steps = resolved();
  const indexUrl = `${site}/flow/`;

  const indexJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${indexUrl}#webpage`,
        url: indexUrl,
        name: "The flow: idea to ship, in seven steps",
        description: "An ordered path from a rough idea to a reviewed change. Each step names a hosted, graded AI agent skill and, where one exists, a higher-graded alternative.",
        isPartOf: { "@id": `${site}/#website` },
        dateModified: updated,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: "The flow", item: indexUrl },
        ],
      },
      {
        "@type": "ItemList",
        name: "The flow: idea to ship, in seven steps",
        numberOfItems: steps.length,
        itemListElement: steps.map((step, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${step.name}: ${step.primary ? step.primary.name : ""}`,
          url: `${site}/flow/${step.slug}/`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  }).replace(/</g, "\\u003c");

  const pathNodes = steps
    .map(
      (step, i) => `<li><span class="flow-path-num">${String(i + 1).padStart(2, "0")}</span><span class="flow-path-name">${esc(step.short || step.name)}</span></li>`
    )
    .join("");

  const spineRows = steps
    .map((step, i) => {
      const primary = step.primary;
      const alt = alternative(step);
      const receipt = primary
        ? `<span class="flow-chip">${gradeTag(primary.grade)} ${fmt(primary.tokens)} tok</span>`
        : `<span class="flow-chip flow-chip-muted">unscored</span>`;
      const higher = alt
        ? `<span class="flow-alt">Higher: <strong>${esc(alt.name)}</strong> ${gradeTag(alt.grade)}</span>`
        : `<span class="flow-alt">No higher-graded alternative</span>`;
      return `<li class="flow-step"><a class="flow-step-link" href="${step.slug}/index.html">
<span class="flow-step-number">${String(i + 1).padStart(2, "0")}</span>
<span class="flow-step-copy"><span class="flow-step-name">${esc(step.name)}</span><span class="flow-step-intent">${esc(step.intent)}</span></span>
<span class="flow-step-receipt">${receipt}${higher}</span>
<span class="flow-step-arrow" aria-hidden="true">→</span>
</a></li>`;
    })
    .join("\n");

  const comparisonRows = steps
    .map((step, i) => {
      const p = step.primary;
      const alt = alternative(step);
      return `<tr>
<td class="mono" data-label="Step">${String(i + 1).padStart(2, "0")}</td>
<td data-label="Step name"><a href="${step.slug}/index.html"><strong>${esc(step.name)}</strong></a></td>
<td data-label="Canonical">${p ? `<a href="${skillHref(up(1), p)}"><strong>${esc(p.name)}</strong></a><div class="mono">${esc(p.source || "")}</div>` : "unscored"}</td>
<td data-label="Grade">${p ? gradeTag(p.grade) : "—"}</td>
<td class="mono" data-label="Tokens">${p ? fmt(p.tokens) : "—"}</td>
<td data-label="Higher-graded alternative">${alt ? `<a href="${skillHref(up(1), alt)}">${esc(alt.name)}</a> ${gradeTag(alt.grade)}` : `<span class="section-note">none in the registry</span>`}</td>
</tr>`;
    })
    .join("\n");

  const indexMarkdown = [
    "# The flow: idea to ship, in seven steps",
    "",
    "**Short answer:** A rough idea becomes a reviewed change through seven ordered steps: frame, research, spec, tickets, implement, review, retro. Each step names a hosted, graded skill and, where one exists, the higher-graded alternative for the same job.",
    "",
    "## The seven steps",
    "",
    "| # | Step | Canonical skill | Grade | Tokens | Higher-graded alternative |",
    "|---|------|-----------------|-------|--------|---------------------------|",
    ...steps.map((step, i) => {
      const p = step.primary;
      const alt = alternative(step);
      return `| ${i + 1} | ${mdCell(step.name)} | ${p ? mdCell(p.name) : "—"} | ${p ? p.grade : "—"} | ${p ? fmt(p.tokens) : "—"} | ${alt ? mdCell(alt.name) : "none"} |`;
    }),
    "",
    ...steps.map((step, i) => {
      const p = step.primary;
      const alt = alternative(step);
      const lines = [
        `## ${i + 1}. ${step.name}`,
        "",
        step.intent,
        "",
        step.why,
        "",
        `- Canonical: ${p ? `${p.name} (grade ${p.grade}, ${fmt(p.tokens)} tokens, ${p.license || "licence unknown"})` : "unscored"}`,
        p && p.install ? `- Install: \`${p.install}\`` : null,
        p ? `- Page: ${mdSkillUrl(p)}` : null,
        alt ? `- Higher-graded alternative: ${alt.name} (grade ${alt.grade}, ${fmt(alt.tokens)} tokens) — ${mdSkillUrl(alt)}` : "- Higher-graded alternative: none in the registry",
        ...step.alternatives.slice(1).map((s) => `- Also: ${s.name} (grade ${s.grade}) — ${mdSkillUrl(s)}`),
        "- It's working if:",
        ...step.acceptance.map((line) => `  - ${line}`),
        "",
      ];
      return lines.filter((line) => line !== null).join("\n");
    }),
    "## FAQ",
    "",
    ...FAQ.map((f) => `### ${f.q}\n\n${f.a}`),
    "",
    `Source: ${indexUrl}`,
    "",
  ].join("\n");
  write("flow/index.md", indexMarkdown);

  write(
    "flow/index.html",
    layout({
      title: "The flow: idea to ship, in seven steps",
      description: `${LINE} An ordered path from a rough idea to a reviewed change, with a graded skill and a higher-graded alternative at every step. Updated ${updated}.`,
      depth: 1,
      page: "flow",
      canonical: indexUrl,
      markdownAlt: `${indexUrl}index.md`,
      jsonld: indexJsonLd,
      keywords: "AI agent workflow, idea to ship, agent skills flow, spec driven development, AI coding workflow",
      body: `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">The flow / Idea to ship</p>
<h1>Idea to ship,<br>in seven steps.</h1>
<p class="product-lead"><strong>Quick answer.</strong> A rough idea becomes a reviewed change through seven ordered steps: frame, research, spec, tickets, implement, review, retro. Each step names a hosted, graded skill and, where one exists, the higher-graded alternative for the same job.</p>
<div class="flow-path-wrap"><ol class="flow-path" aria-label="The seven steps, in order">${pathNodes}</ol></div>
<div class="hero-actions"><a class="btn btn-primary" href="frame/index.html">Start at frame →</a><a class="btn btn-ghost" href="flow.json">Download flow.json</a></div>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<dl class="flow-facts">
<div><dt>Steps</dt><dd>Seven, in order</dd></div>
<div><dt>Automatic runs</dt><dd>None</dd></div>
<div><dt>Grades</dt><dd>Every low grade shown</dd></div>
<div><dt>For agents</dt><dd><a href="flow.json">flow.json</a></dd></div>
</dl>

<h2>The spine</h2>
<p>Order matters. Each step feeds the next, and skipping one is how a change reaches review with nothing to check it against.</p>
<ol class="flow-spine">
${spineRows}
</ol>

<h2>Every step, and what grades higher</h2>
<p>The canonical pick is the skill this flow uses. Where a same-job skill grades higher, it is shown beside it rather than swapped in silently.</p>
<div class="table-scroll"><table class="table">
<caption class="mono">Grades, token costs and sources from this directory's grader and the upstream LICENSE.</caption>
<thead><tr><th scope="col">#</th><th scope="col">Step</th><th scope="col">Canonical</th><th scope="col">Grade</th><th scope="col">Tokens</th><th scope="col">Higher-graded alternative</th></tr></thead>
<tbody>${comparisonRows}</tbody>
</table></div>

<h2>FAQ</h2>
${FAQ.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n")}

<p class="section-note">A low grade is shown, not hidden. If a step's canonical skill grades below a same-job alternative, the alternative is listed. Nothing here runs automatically: each step is a guide and an install command you run yourself.</p>
</div></section>`,
    })
  );

  const stepPages = steps
    .map((step, i) => {
      const prefix = up(2);
      const pageUrl = `${site}/flow/${step.slug}/`;
      const prev = steps[i - 1] || null;
      const next = steps[i + 1] || null;
      const primary = step.primary;
      const alt = alternative(step);

      const stepFaq = [
        {
          q: `Is there a higher-graded skill for ${step.name.toLowerCase()}?`,
          a: alt
            ? `${alt.name} grades ${alt.grade} (${fmt(alt.tokens)} tokens, ${alt.license || "licence unknown"}). ${step.note || `The canonical pick, ${primary ? primary.name : "this step"}, grades ${primary ? primary.grade : "unscored"}.`}`
            : step.note && /^No same-job skill/.test(step.note)
              ? step.note
              : `No same-job skill in the registry grades higher than the canonical pick today. ${step.note || ""}`.trim(),
        },
        {
          q: `How much context does ${step.name.toLowerCase()} cost?`,
          a: primary
            ? `The canonical skill costs ${fmt(primary.tokens)} tokens${alt ? `; the higher-graded alternative costs ${fmt(alt.tokens)}` : ""}. Costs are the measured total from the grader, not a marketing figure.`
            : "This step has no scored skill yet.",
        },
      ];

      const alternativesBlock = step.alternatives.length
        ? `<div class="table-scroll"><table class="table">
<caption class="mono">Same job, higher grade, different source.</caption>
<thead><tr><th scope="col">Skill</th><th scope="col">Grade</th><th scope="col">Tokens</th><th scope="col">Source</th><th scope="col">Install</th></tr></thead>
<tbody>${step.alternatives
            .map(
              (s) => `<tr>
<td data-label="Skill"><a href="${skillHref(prefix, s)}"><strong>${esc(s.name)}</strong></a><div class="mono">${esc(s.license || "")}</div></td>
<td data-label="Grade">${gradeTag(s.grade)}</td>
<td class="mono" data-label="Tokens">${fmt(s.tokens)}</td>
<td class="mono" data-label="Source">${esc(s.source || "")}</td>
<td class="mono" data-label="Install">${s.install ? esc(s.install) : "index only"}</td>
</tr>`
            )
            .join("\n")}</tbody>
</table></div>`
        : `<p class="section-note">No same-job skill in the registry grades higher than the canonical pick today. That is the honest answer, not a missing row.</p>`;

      const stepJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${pageUrl}#webpage`,
            url: pageUrl,
            name: `${step.name}: ${primary ? primary.name : "The flow"}`,
            description: step.why,
            isPartOf: { "@id": `${site}/#website` },
            dateModified: updated,
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
              { "@type": "ListItem", position: 2, name: "The flow", item: indexUrl },
              { "@type": "ListItem", position: 3, name: step.name, item: pageUrl },
            ],
          },
          {
            "@type": "ItemList",
            name: `Skills for the ${step.name.toLowerCase()} step`,
            numberOfItems: (primary ? 1 : 0) + (step.entrySkill ? 1 : 0) + step.alternatives.length,
            itemListElement: [primary, step.entrySkill, ...step.alternatives]
              .filter(Boolean)
              .map((s, j) => ({
                "@type": "ListItem",
                position: j + 1,
                name: s.name,
                url: skillUrl(s),
              })),
          },
          {
            "@type": "FAQPage",
            mainEntity: stepFaq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ],
      }).replace(/</g, "\\u003c");

      const nav = `<nav class="flow-nav" aria-label="Step navigation">${prev ? `<a href="../${prev.slug}/index.html"><span>Previous · step ${i}</span><strong>← ${esc(prev.name)}</strong></a>` : `<a href="../index.html"><span>The flow</span><strong>← All seven steps</strong></a>`}${next ? `<a class="is-next" href="../${next.slug}/index.html"><span>Next · step ${i + 2}</span><strong>${esc(next.name)} →</strong></a>` : `<a class="is-next" href="../index.html"><span>Done</span><strong>Back to the flow →</strong></a>`}</nav>`;

      const stepMarkdown = [
        `# ${step.name}`,
        "",
        `**Use this step when** ${step.intent}`,
        "",
        step.why,
        "",
        "## Use this step",
        "",
        primary
          ? `- Canonical: ${primary.name} (grade ${primary.grade}, ${fmt(primary.tokens)} tokens, ${primary.license || "licence unknown"}, ${primary.source || "source unknown"})`
          : "- Canonical: unscored",
        primary && primary.install ? `- Install: \`${primary.install}\`` : null,
        primary ? `- Page: ${mdSkillUrl(primary)}` : null,
        step.entrySkill
          ? `- Entry point: ${step.entrySkill.name} (grade ${step.entrySkill.grade}, ${fmt(step.entrySkill.tokens)} tokens)${step.entrySkill.install ? ` — install \`${step.entrySkill.install}\`` : ""}`
          : null,
        step.note ? `- Note: ${step.note}` : null,
        step.task ? `- Task path: ${site}/tasks/${step.task}/` : null,
        "",
        "## Higher-graded alternatives",
        "",
        ...(step.alternatives.length
          ? [
              "| Skill | Grade | Tokens | Licence | Source | Install |",
              "|-------|-------|--------|---------|--------|---------|",
              ...step.alternatives.map(
                (s) => `| ${mdCell(s.name)} | ${s.grade} | ${fmt(s.tokens)} | ${mdCell(s.license || "unknown")} | ${mdCell(s.source || "")} | ${s.install ? `\`${s.install}\`` : "index only"} |`
              ),
            ]
          : ["No same-job skill in the registry grades higher than the canonical pick today."]),
        "",
        "## It's working if",
        "",
        ...step.acceptance.map((line) => `- ${line}`),
        "",
        ...(step.example
          ? [
              `## Worked example: ${step.example.title}`,
              "",
              "### Before",
              "",
              "```text",
              step.example.before,
              "```",
              "",
              "### After",
              "",
              "```text",
              step.example.after,
              "```",
              "",
              step.example.note,
              "",
            ]
          : []),
        "## FAQ",
        "",
        ...stepFaq.map((f) => `### ${f.q}\n\n${f.a}`),
        "",
        `Previous: ${prev ? `[${prev.name}](${site}/flow/${prev.slug}/)` : `[The flow](${indexUrl})`}`,
        `Next: ${next ? `[${next.name}](${site}/flow/${next.slug}/)` : `[The flow](${indexUrl})`}`,
        "",
      ]
        .filter((line) => line !== null)
        .join("\n");
      write(`flow/${step.slug}/index.md`, stepMarkdown);

      write(
        `flow/${step.slug}/index.html`,
        layout({
          title: `${step.name}: the flow, step ${i + 1} of ${steps.length}`,
          description: `${step.intent} ${step.why} Updated ${updated}.`,
          depth: 2,
          page: "flow",
          canonical: pageUrl,
          markdownAlt: `${pageUrl}index.md`,
          jsonld: stepJsonLd,
          ogType: "article",
          keywords: `AI agent ${step.name.toLowerCase()}, agent skill workflow, ${primary ? primary.name : "agent skills"}`,
          body: `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">The flow / Step ${i + 1} of ${steps.length}</p>
<h1>${esc(step.name)}.</h1>
<p class="product-lead"><strong>Use this step when</strong> ${esc(step.intent)} ${esc(step.why)}</p>
<p class="breadcrumb"><a href="../../index.html">Home</a> / <a href="../index.html">The flow</a> / ${esc(step.name)}</p>
</div></section>

<section class="flow-progress"><div class="wrap flow-progress-wrap"><ol aria-label="The seven steps">${steps
            .map(
              (s, j) =>
                `<li${j === i ? ' class="is-current"' : ""}><a href="../${s.slug}/index.html"${j === i ? ' aria-current="step"' : ""}><span class="flow-progress-name">${j + 1}. ${esc(s.short || s.name)}</span></a></li>`
            )
            .join("")}</ol></div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Use this step</h2>
<div class="answer-block">
<p class="product-eyebrow">Canonical pick</p>
<h3>${primary ? `<a href="${skillHref(prefix, primary)}">${esc(primary.name)}</a>` : esc(step.name)}</h3>
<p>${primary ? esc(primary.description) : "This step has no scored skill yet."}</p>
${primary ? `<p class="mono">${gradeTag(primary.grade)} grade · ${fmt(primary.tokens)} tokens · ${esc(primary.license || "licence unknown")} · ${esc(primary.source || "")}</p>` : ""}
${primary && primary.install ? command(primary.install) : ""}
${primary ? `<p><a class="product-text-link" href="${skillHref(prefix, primary)}">Read the skill page →</a></p>` : ""}
</div>
${
  step.entrySkill
    ? `<div class="answer-block">
<p class="product-eyebrow">Entry point</p>
<h3><a href="${skillHref(prefix, step.entrySkill)}">${esc(step.entrySkill.name)}</a></h3>
<p>${esc(step.entrySkill.description)}</p>
<p class="mono">${gradeTag(step.entrySkill.grade)} grade · ${fmt(step.entrySkill.tokens)} tokens · ${esc(step.entrySkill.license || "licence unknown")}</p>
${step.entrySkill.install ? command(step.entrySkill.install) : ""}
</div>`
    : ""
}
${step.note ? `<p class="section-note">${esc(step.note)}</p>` : ""}
${step.task ? `<p class="section-note">This step maps to the <a class="product-text-link" href="${prefix}tasks/${step.task}/index.html">${step.task.charAt(0).toUpperCase() + step.task.slice(1)} task path</a>, a generated comparison of every skill that does this job.</p>` : ""}

<h2>Higher-graded alternatives</h2>
${alternativesBlock}

<h2>It's working if</h2>
<ol>
${step.acceptance.map((line) => `<li>${esc(line)}</li>`).join("\n")}
</ol>

${
  step.example
    ? `<h2>Worked example: ${esc(step.example.title)}</h2>
<p class="product-eyebrow">Before</p>
<div class="product-command"><pre><code>${esc(step.example.before)}</code></pre></div>
<p class="product-eyebrow">After</p>
<div class="product-command"><pre><code>${esc(step.example.after)}</code></pre></div>
<p class="section-note">${esc(step.example.note)}</p>`
    : ""
}

<h2>FAQ</h2>
${stepFaq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n")}

${nav}
</div></section>`,
        })
      );

      return step;
    });

  const manifest = {
    name: "The flow: idea to ship",
    description:
      "An ordered path from a rough idea to a reviewed change. Each step names a hosted, graded AI agent skill and, where one exists, a higher-graded alternative.",
    url: indexUrl,
    updated,
    steps: stepPages.map((step, i) => ({
      position: i + 1,
      slug: step.slug,
      name: step.name,
      intent: step.intent,
      why: step.why,
      url: `${site}/flow/${step.slug}/`,
      acceptance: step.acceptance,
      example: step.example,
      task: step.task,
      task_url: step.task ? `${site}/tasks/${step.task}/` : null,
      skill: step.primary
        ? {
            id: step.primary.id,
            name: step.primary.name,
            grade: step.primary.grade,
            score: step.primary.score,
            tokens: step.primary.tokens,
            license: step.primary.license,
            source: step.primary.source,
            install: step.primary.install,
            url: skillUrl(step.primary),
          }
        : null,
      entry: step.entrySkill
        ? { id: step.entrySkill.id, name: step.entrySkill.name, grade: step.entrySkill.grade, tokens: step.entrySkill.tokens, install: step.entrySkill.install }
        : null,
      alternatives: step.alternatives.map((s) => ({
        id: s.id,
        name: s.name,
        grade: s.grade,
        tokens: s.tokens,
        license: s.license,
        source: s.source,
        install: s.install,
        url: skillUrl(s),
      })),
    })),
  };

  write("flow.json", JSON.stringify(manifest, null, 2) + "\n");

  return { pages: steps.length + 1, steps: steps.length };
};
