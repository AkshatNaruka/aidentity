/**
 * Quality leaderboard and badge pages.
 *
 * These are the public surface of the quality grade: a ranking that ignores
 * install counts, and a static SVG publishers can put in their own README.
 */

module.exports = function qualityPages(ctx) {
  const { SITE, layout, write, esc, registry, verified, GENERATED } = ctx;
  const { renderBadge, badgeMarkdown } = require("../../cli/lib/badge");
  const site = String(SITE).replace(/\/$/, "");

  const checkedAt = (verified && verified.checked_at ? String(verified.checked_at) : "").slice(0, 10);
  const ageDays = checkedAt ? Math.max(0, Math.round((Date.parse(GENERATED) - Date.parse(checkedAt)) / 86400000)) : null;
  const verifyOk = verified && Number.isFinite(verified.ok) ? verified.ok : null;
  const verifyTotal = verified && Number.isFinite(verified.total_sources) ? verified.total_sources : null;
  const verifyDead = verified && Number.isFinite(verified.dead) ? verified.dead : null;
  const sourceMeta = new Map();
  for (const skill of registry.skills) {
    if (skill.source && skill.source.key && !sourceMeta.has(skill.source.key)) sourceMeta.set(skill.source.key, skill.source);
  }
  const verificationRows = Object.entries((verified && verified.sources) || {})
    .map(([key, entry]) => ({
      key,
      url: entry.url || (sourceMeta.get(key) || {}).url || "",
      repo: (sourceMeta.get(key) || {}).repo || key,
      ok: entry.ok !== false,
      status: entry.status,
      checked: String(entry.checked_at || checkedAt || "").slice(0, 10),
    }))
    .sort((a, b) => a.checked.localeCompare(b.checked) || a.repo.localeCompare(b.repo));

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
<p class="product-eyebrow">Quality / Measured, not counted</p>
<h1>Ranked by what is in the file.</h1>
<p class="product-lead"><strong>Why not rank by installs?</strong> Install counts are gameable. Seven different repositories named <code>superpowers</code>, several with fewer than 35 GitHub stars, captured roughly one in five weekly installs in late 2026. Eight of the fifteen fastest-growing repositories had fewer than 50 stars. So this ranking ignores installs and uses two properties you can verify yourself: a twelve-signal structural grade, and the context cost in tokens.</p>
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
<p class="section-note">The grade is computed from the skill file at build time. It is not a judgement of taste and it is not a benchmark of task outcomes.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Best value: A-grade, cheapest context first</h2>
<p>An A grade means the skill scored 11 or 12 of 12 on structural signals: a valid name that matches its directory, a specific description, trigger language, steps, examples, a verification method, failure modes, a context budget, progressive disclosure, and a declared license.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>#</th><th>Skill</th><th>Grade</th><th>Tokens</th><th>Always loaded</th></tr></thead>
<tbody>${skillRows(bestValue)}</tbody>
</table></div>
<a class="product-text-link" href="../guides/index.html">What the checks establish →</a>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Largest context cost</h2>
<p>A skill only helps if it fits. These are the ten largest hosted skills in the index, measured in tokens. The median skill is ${registry.context.median_tokens.toLocaleString(
      "en-US"
    )} tokens in total.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>#</th><th>Skill</th><th>Grade</th><th>Tokens</th><th>Always loaded</th></tr></thead>
<tbody>${skillRows(heaviest)}</tbody>
</table></div>
</div></section>

${
      verifyTotal
        ? `<section class="utility-section"><div class="wrap">
<h2>Checked against the upstream, not against stars</h2>
<p>There is no install counter on this site. The freshness signal is a real HTTP request: <code>node scripts/verify-sources.js</code> re-checks every source URL and writes <a href="../verified.json">verified.json</a>.</p>
<div class="catalog-strip"><span><strong>${verifyOk}</strong> reachable</span><span><strong>${verifyDead}</strong> dead</span><span><strong>${verificationRows.length}</strong> checked</span>${ageDays != null ? `<span><strong>${ageDays}</strong> days since check</span>` : ""}</div>
${ageDays != null && ageDays > 30 ? `<p class="section-note">⚠ The last recorded run is more than 30 days old. Treat source status as stale until it is re-run.</p>` : ""}
<details class="verification-list"><summary>Show the ${verificationRows.length} checked sources</summary><div class="table-scroll"><table class="table"><thead><tr><th>Source</th><th>Last check</th><th>Status</th></tr></thead><tbody>${verificationRows
            .map(
              (row) => `<tr><td><a href="${esc(row.url)}" rel="noopener">${esc(row.repo)} ↗</a><div class="mono">${esc(row.key)}</div></td><td class="mono">${esc(row.checked)}</td><td>${row.ok ? `<span class="tag ok">${esc(row.status || 200)}</span>` : `<span class="tag bad">${esc(row.status || "error")}</span>`}</td></tr>`
            )
            .join("")}</tbody></table></div></details>
<p class="section-note">A 200 response means the URL resolved. It does not mean the content is unchanged or safe; the SHA-256 digest and scan record cover that separately.</p>
</div></section>`
        : ""
    }

<section class="utility-section"><div class="wrap">
<h2>How the twelve signals work</h2>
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
<p class="product-eyebrow">Badges / Publisher surface</p>
<h1>Put the grade in your README.</h1>
<p class="product-lead"><strong>What does the badge claim?</strong> That a specific version of your skill scored a grade on twelve structural signals and costs a measured number of tokens. It is a static SVG on this origin: no JavaScript, no tracking, no third-party service.</p>
${sample ? `<p><img src="../badge/${esc(sample.id)}.svg" alt="Example Aidentity quality badge" height="20"></p>` : ""}
</div></section>

<section class="utility-section"><div class="wrap">
<h2>Markdown</h2>
<div class="product-command"><pre><code>${esc(sampleMarkdown)}</code></pre></div>
<p>Or generate it yourself:</p>
<div class="product-command"><pre><code>npx aidentity badge &lt;skill-id&gt; --markdown</code></pre></div>
<p class="section-note">A badge describes the file at the time it was graded. If you change your <code>SKILL.md</code>, re-run <code>npx aidentity info &lt;skill-id&gt;</code> to see whether the grade moved.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<h2>A-grade skills with a badge</h2>
<p>Each badge is a static SVG. Copy the Markdown into your skill's README.</p>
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
