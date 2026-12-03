/**
 * Quality leaderboard and badge pages.
 *
 * These are the public surface of the quality grade: a ranking that ignores
 * install counts, and a static SVG publishers can put in their own README.
 */

module.exports = function qualityPages(ctx) {
  const { SITE, layout, write, esc, registry } = ctx;
  const { renderBadge, badgeMarkdown } = require("../../cli/lib/badge");
  const site = String(SITE).replace(/\/$/, "");

  const hosted = registry.skills.filter((skill) => skill.distributable && skill.quality);
  const grade = registry.by_grade;
  const bestValue = hosted
    .filter((skill) => skill.quality.grade === "A")
    .sort((a, b) => a.tokens - b.tokens || a.id.localeCompare(b.id))
    .slice(0, 25);
  const heaviest = [...hosted].sort((a, b) => b.tokens - a.tokens || a.id.localeCompare(b.id)).slice(0, 10);

  const gradeTag = (value) => {
    if (!value) return `<span class="tag">indexed</span>`;
    const cls = value === "A" || value === "B" ? "ok" : value === "F" ? "bad" : "warn";
    return `<span class="tag ${cls}">${esc(value)}</span>`;
  };

  const skillRows = (skills) =>
    skills
      .map(
        (skill, index) => `<tr>
<td class="mono">${String(index + 1).padStart(2, "0")}</td>
<td><a href="../skills/${esc(skill.id)}/index.html"><strong>${esc(skill.name)}</strong></a><div class="mono">${esc(
          skill.source.repo
        )} · ${esc(skill.source.license)}</div></td>
<td>${gradeTag(skill.quality.grade)}</td>
<td class="mono">${skill.tokens.toLocaleString("en-US")}</td>
<td class="mono">${skill.context.always_tokens.toLocaleString("en-US")}</td>
</tr>`
      )
      .join("");

  function leaderboard() {
    const url = `${site}/leaderboard/`;
    const body = `
<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Quality / Graded, not counted</p>
<h1>Ranked by what<br>is in the file.</h1>
<p class="product-lead">Install counts get gamed. Seven repos named <code>superpowers</code> took ~1 in 5 weekly installs. We rank on grade and token cost.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Distribution</h2>
<div class="catalog-strip">
<span><strong>${grade.A}</strong> A</span>
<span><strong>${grade.B}</strong> B</span>
<span><strong>${grade.C}</strong> C</span>
<span><strong>${grade.D}</strong> D</span>
<span><strong>${grade.F}</strong> F</span>
<span><strong>${grade.unscored}</strong> index-only, ungraded</span>
</div>
<p class="section-note">Grade comes from file bytes. Not taste. Not a benchmark.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Best value</h2>
<p>A = 11 or 12 of 12 signals. Cheapest context first.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>#</th><th>Skill</th><th>Grade</th><th>Tokens</th><th>Always loaded</th></tr></thead>
<tbody>${skillRows(bestValue)}</tbody>
</table></div>
<a class="product-text-link" href="../guides/index.html">What the checks establish →</a>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Largest</h2>
<p>Ten largest hosted skills. Median: ${registry.context.median_tokens.toLocaleString("en-US")} tokens.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>#</th><th>Skill</th><th>Grade</th><th>Tokens</th><th>Always loaded</th></tr></thead>
<tbody>${skillRows(heaviest)}</tbody>
</table></div>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Signals</h2>
<div class="table-scroll"><table class="table">
<thead><tr><th>Signal</th><th>What it checks</th></tr></thead>
<tbody>
<tr><td class="mono">name</td><td>Frontmatter declares a name.</td></tr>
<tr><td class="mono">name_valid</td><td>1–64 characters, <code>[a-z0-9-]</code>, no leading, trailing, or consecutive hyphen, and matches the directory.</td></tr>
<tr><td class="mono">description</td><td>A non-empty description.</td></tr>
<tr><td class="mono">description_specific</td><td>At least 120 characters.</td></tr>
<tr><td class="mono">trigger</td><td>Says when to use it: "use when", "load it before", "when working on".</td></tr>
<tr><td class="mono">steps</td><td>An ordered list, <code>Step N</code>, or a steps/process/workflow section.</td></tr>
<tr><td class="mono">examples</td><td>A fenced code block or an example heading.</td></tr>
<tr><td class="mono">verification</td><td>Tells the agent how to verify the result.</td></tr>
<tr><td class="mono">edge_cases</td><td>Covers failure modes, errors, or troubleshooting.</td></tr>
<tr><td class="mono">context_budget</td><td>Body at or below 6,000 tokens, or detail moved into <code>references/</code>.</td></tr>
<tr><td class="mono">disclosure</td><td>Uses progressive disclosure: companion files, or a short body.</td></tr>
<tr><td class="mono">license</td><td>Frontmatter declares a license.</td></tr>
</tbody>
</table></div>
<p class="section-note">A: 11–12 · B: 10 · C: 8–9 · D: 6–7 · F: 0–5. Index-only entries are not graded: their content was never read.</p>
<div class="product-command"><pre><code>npx aidentity info &lt;skill-id&gt;
npx aidentity audit</code></pre></div>
</div></section>
`;

    write(
      "leaderboard/index.html",
      layout({
        title: "Skill Quality Leaderboard",
        description:
          "AI agent skills ranked by a twelve-signal structural grade and context cost in tokens, not by install counts.",
        depth: 1,
        body,
        page: "leaderboard",
        canonical: url,
        keywords: "agent skill quality, SKILL.md grading, context tokens, AI agent skills leaderboard",
      })
    );
  }

  function badges() {
    const url = `${site}/badges/`;
    const examples = hosted
      .filter((skill) => skill.quality.grade === "A")
      .sort((a, b) => a.tokens - b.tokens || a.id.localeCompare(b.id))
      .slice(0, 40);
    const sample = examples[0];
    const sampleMarkdown = sample
      ? badgeMarkdown(sample.id, { grade: sample.quality.grade, tokens: sample.tokens, site })
      : "";

    const rows = examples
      .map((skill) => {
        const markdown = badgeMarkdown(skill.id, { grade: skill.quality.grade, tokens: skill.tokens, site });
        return `<tr>
<td><a href="../skills/${esc(skill.id)}/index.html"><strong>${esc(skill.name)}</strong></a><div class="mono">${esc(
          skill.source.repo
        )}</div></td>
<td>${gradeTag(skill.quality.grade)}</td>
<td><img src="../badge/${esc(skill.id)}.svg" alt="Aidentity badge: ${esc(skill.quality.grade)}, ${
          skill.tokens
        } tokens" height="20" loading="lazy"></td>
<td><button type="button" class="copy-control" data-copy="${esc(markdown)}">Copy Markdown</button></td>
</tr>`;
      })
      .join("");

    const body = `
<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Badges / Publishers</p>
<h1>Put the grade<br>in your README.</h1>
<p class="product-lead">One img tag. Grade and token cost. Static SVG. No JS. No tracking.</p>
${sample ? `<p><img src="../badge/${esc(sample.id)}.svg" alt="Example Aidentity quality badge" height="20"></p>` : ""}
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Markdown</h2>
<div class="product-command"><pre><code>${esc(sampleMarkdown)}</code></pre></div>
<p>Or:</p>
<div class="product-command"><pre><code>npx aidentity badge &lt;skill-id&gt; --markdown</code></pre></div>
<p class="section-note">Badge reflects the grade at build time. Edit <code>SKILL.md</code> → re-run <code>npx aidentity info &lt;skill-id&gt;</code>.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>A-grade skills</h2>
<p>Copy the Markdown into your README.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>Skill</th><th>Grade</th><th>Badge</th><th></th></tr></thead>
<tbody>${rows}</tbody>
</table></div>
<a class="product-text-link" href="../leaderboard/index.html">Why these ranks →</a>
</div></section>
`;

    write(
      "badges/index.html",
      layout({
        title: "Quality Badges for Agent Skills",
        description:
          "Embed a static Aidentity grade badge in your agent skill's README. No JavaScript, no tracking.",
        depth: 1,
        body,
        page: "badges",
        canonical: url,
        keywords: "agent skill badge, SKILL.md badge, quality badge, README badge",
      })
    );
  }

  function badgeFiles() {
    let count = 0;
    for (const skill of hosted) {
      write(`badge/${skill.id}.svg`, renderBadge({ grade: skill.quality.grade, tokens: skill.tokens, site }));
      count += 1;
    }
    return count;
  }

  return { leaderboard, badges, badgeFiles };
};
