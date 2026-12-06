/**
 * Open data page at /data/ and the catalog CSV at /catalog.csv.
 *
 * The registry metadata is CC0. The page exists so a person, a journalist, or
 * an AI engine can download one table, read the method, and cite the dataset
 * without scraping 1,400 HTML pages.
 */

function csvCell(value) {
  const text = String(value == null ? "" : value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

module.exports = function buildData(ctx) {
  const { SITE, registry, catalog, security, layout, write, esc, schema } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const url = `${site}/data/`;
  const skillById = new Map(registry.skills.map((skill) => [skill.id, skill]));
  const entries = catalog.entries;

  const rows = [
    [
      "id",
      "type",
      "name",
      "description",
      "category",
      "tags",
      "source_key",
      "source_repo",
      "source_url",
      "license",
      "distributable",
      "grade",
      "tokens",
      "url",
    ],
    ...entries.map((entry) => {
      const skill = skillById.get(entry.id);
      return [
        entry.id,
        entry.type,
        entry.name,
        entry.description,
        entry.category || "",
        (entry.tags || []).join(";"),
        entry.source?.key || "",
        entry.source?.repo || "",
        entry.source?.url || "",
        entry.license || "",
        entry.distributable ? "true" : "false",
        skill?.quality?.grade || "",
        skill?.tokens || "",
        `${site}/${entry.type === "skill" ? "skills" : "library"}/${entry.id}/`,
      ];
    }),
  ];
  write("catalog.csv", toCsv(rows));

  const hosted = registry.skills.filter((skill) => skill.distributable);
  const graded = hosted.filter((skill) => skill.quality);
  const scanned = Object.values(security.skills || {}).filter((record) => record.files_scanned).length;
  const fmt = (value) => Number(value || 0).toLocaleString("en-US");
  const grade = registry.by_grade || {};
  const licenseCounts = new Map();
  for (const entry of entries) {
    const key = entry.license || "unrecorded";
    licenseCounts.set(key, (licenseCounts.get(key) || 0) + 1);
  }
  const topLicenses = [...licenseCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const downloads = [
    {
      name: "Unified catalog CSV",
      href: "catalog.csv",
      type: "text/csv",
      note: `${fmt(entries.length)} rows, one per resource, with grade and token columns where available.`,
    },
    {
      name: "Unified catalog JSON",
      href: "catalog.json",
      type: "application/json",
      note: "Every resource type with source, license, and distribution metadata.",
    },
    {
      name: "Skill registry JSON",
      href: "registry.json",
      type: "application/json",
      note: `${fmt(registry.total)} skills with the 12-signal score, token count, and grade.`,
    },
    {
      name: "Security scan JSON",
      href: "security.json",
      type: "application/json",
      note: `${fmt(scanned)} recorded scans with findings and SHA-256 digests.`,
    },
    {
      name: "Sources and licenses",
      href: "sources.json",
      type: "application/json",
      note: "Provenance and redistribution rights for every upstream repository.",
    },
    {
      name: "LLMs full index",
      href: "llms-full.txt",
      type: "text/plain",
      note: "Every resource in one plain-text file for agent ingestion.",
    },
  ];

  const licenseRows = topLicenses
    .map(([license, count]) => `<tr><td class="mono">${esc(license)}</td><td>${fmt(count)}</td></tr>`)
    .join("");

  const body = `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Open data · CC0 metadata</p>
<h1>Download the catalog.<br>Cite the method.</h1>
<p class="answer-block"><strong>Short answer:</strong> Aidentity publishes ${fmt(entries.length)} catalogued AI agent resources as CSV and JSON under CC0 1.0. The dataset includes source, license, distribution status, the 12-signal grade, and a measured token count for ${fmt(graded.length)} hosted skills. Vendored skill content keeps its upstream license.</p>
<p class="product-lead">One table, no scraping. The same files power the website, the CLI, and the MCP server.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<div class="catalog-strip">
<span><strong>${fmt(entries.length)}</strong> resources</span>
<span><strong>${fmt(registry.total)}</strong> skills</span>
<span><strong>${fmt(graded.length)}</strong> graded</span>
<span><strong>${fmt(scanned)}</strong> scanned</span>
<span><strong>CC0</strong> metadata</span>
</div>
<h2>Download</h2>
<div class="table-scroll"><table class="table">
<thead><tr><th>File</th><th>Format</th><th>What is inside</th></tr></thead>
<tbody>${downloads
    .map(
      (download) => `<tr><td><a href="../${download.href}">${esc(download.name)}</a></td><td class="mono">${esc(download.type)}</td><td>${esc(download.note)}</td></tr>`
    )
    .join("")}</tbody>
</table></div>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>What is in the CSV</h2>
<p>One row per resource. Empty cells mean the field does not apply, for example a grade for an index-only entry.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>Column</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td class="mono">id</td><td>Stable scoped ID, for example <code>mattpocock/engineering/code-review</code>.</td></tr>
<tr><td class="mono">type</td><td>skill, agent, rule, prompt, template, command, hook, script, memory, tool, bundle, or power.</td></tr>
<tr><td class="mono">source_key / source_repo / source_url</td><td>Provenance. The upstream repository and its canonical URL.</td></tr>
<tr><td class="mono">license</td><td>The recorded upstream license. <code>LicenseRef-Proprietary</code> means no redistribution.</td></tr>
<tr><td class="mono">distributable</td><td><code>true</code> when Aidentity hosts a copy, <code>false</code> for an index-only pointer.</td></tr>
<tr><td class="mono">grade / tokens</td><td>Hosted skills only. Grade is the 12-signal structural score; tokens is the body estimate.</td></tr>
<tr><td class="mono">url</td><td>Canonical Aidentity page for the resource.</td></tr>
</tbody>
</table></div>

<h2>Method</h2>
<p>The catalog is generated from <code>registry/skills.json</code> and <code>registry/catalog.json</code>, not hand-written. The grade is deterministic: 12 structural signals, one point each, mapped to A-F. The token count is the UTF-8 byte length of the skill body divided by four. The static scan records findings and SHA-256 digests for hosted files. None of these steps calls a model or reads network state at query time.</p>
<p>Two limits matter. The grade measures structure, not task accuracy. The scan is evidence, not a runtime sandbox. The <a href="../learn/how-to-grade-a-skill/">grading guide</a> and the <a href="../learn/are-agent-skills-safe/">safety guide</a> explain both.</p>

<h2>License distribution</h2>
<div class="table-scroll"><table class="table">
<thead><tr><th>License</th><th>Resources</th></tr></thead>
<tbody>${licenseRows}</tbody>
</table></div>

<h2>Grade distribution</h2>
<div class="table-scroll"><table class="table">
<thead><tr><th>Grade</th><th>Hosted skills</th></tr></thead>
<tbody>
<tr><td class="mono">A</td><td>${fmt(grade.A || 0)}</td></tr>
<tr><td class="mono">B</td><td>${fmt(grade.B || 0)}</td></tr>
<tr><td class="mono">C</td><td>${fmt(grade.C || 0)}</td></tr>
<tr><td class="mono">D</td><td>${fmt(grade.D || 0)}</td></tr>
<tr><td class="mono">F</td><td>${fmt(grade.F || 0)}</td></tr>
<tr><td class="mono">unscored</td><td>${fmt(grade.unscored || 0)}</td></tr>
</tbody>
</table></div>

<h2>Cite this dataset</h2>
<div class="citation-block">
<p>Aidentity contributors. <em>Aidentity Open AI Agent Resource Registry</em>. ${new Date().toISOString().slice(0, 10)}. ${site}/catalog.json. CC0 1.0.</p>
<button type="button" class="copy-control" data-copy="Aidentity contributors. Aidentity Open AI Agent Resource Registry. ${new Date().toISOString().slice(0, 10)}. ${site}/catalog.json. CC0 1.0.">Copy citation</button>
</div>
<p class="section-note">Metadata is CC0 1.0. Vendored skill content keeps its upstream license. Original documentation is CC BY 4.0.</p>
</div></section>`;

  write(
    "data/index.html",
    layout({
      title: "Open AI agent skill dataset (CSV and JSON, CC0)",
      description:
        "Download the Aidentity catalog as CSV or JSON: 686 AI agent resources with source, license, distribution status, 12-signal grade, and token cost. CC0 metadata.",
      depth: 1,
      body,
      page: "data",
      canonical: url,
      jsonld: schema.datasetPage({
        url,
        breadcrumbs: [
          { name: "Home", url: `${site}/` },
          { name: "Data", url },
        ],
        name: "Aidentity Open AI Agent Resource Registry",
        description: `CC0-licensed metadata for ${entries.length} AI agent resources across ${Object.keys(catalog.sources || {}).length} upstream sources, including license provenance, distribution status, 12-signal grades, and token costs.`,
        downloads: downloads.map((download) => ({
          name: download.name,
          encodingFormat: download.type,
          url: `${site}/${download.href}`,
        })),
        keywords: [
          "AI agent skills",
          "agent skill dataset",
          "SKILL.md",
          "Claude Code",
          "Cursor",
          "Codex",
          "MCP",
          "open dataset",
        ],
        variableMeasured: [
          "quality grade",
          "token count",
          "license",
          "distribution status",
          "static scan findings",
          "upstream source",
        ],
      }),
    })
  );
};
