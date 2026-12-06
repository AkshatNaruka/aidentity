/**
 * Static page at /not-hosted/ — what we link but never copy.
 *
 * Every entry here has `distributable: false`. The page exists so a reader can
 * see the full set, the upstream license, and the reason we did not mirror it,
 * instead of discovering the gap one search at a time.
 */

function reasonFor(source) {
  const license = String(source.license || "");
  const note = String(source.note || "");
  if (/unverified/i.test(license)) return "License is missing or unverified, so the content is not mirrored.";
  if (/proprietary/i.test(license) || /not redistribut|prohibit/i.test(note)) {
    return "Upstream license does not permit redistribution.";
  }
  if (/index-only by choice|link rather than mirror/i.test(note)) {
    return "Permissive license, linked by choice: the upstream tree is large.";
  }
  return "Indexed for discovery; the instructions stay at the upstream source.";
}

module.exports = function buildNotHosted(ctx) {
  const { SITE, REPO, catalog, layout, write, esc, schema } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const url = `${site}/not-hosted/`;

  const indexOnly = catalog.entries.filter((entry) => !entry.distributable);
  const groups = new Map();
  for (const entry of indexOnly) {
    const key = (entry.source && entry.source.key) || "unknown";
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        repo: (entry.source && entry.source.repo) || key,
        url: (entry.source && entry.source.url) || "",
        license: (entry.source && entry.source.license) || "unrecorded",
        note: (entry.source && entry.source.note) || "",
        skills: 0,
        agents: 0,
        entries: [],
      });
    }
    const group = groups.get(key);
    if (entry.type === "skill") group.skills += 1;
    if (entry.type === "agent") group.agents += 1;
    group.entries.push(entry);
  }
  const ordered = [...groups.values()].sort(
    (a, b) => b.entries.length - a.entries.length || a.repo.localeCompare(b.repo)
  );

  const countLabel = (group) =>
    [group.skills ? `${group.skills} skill${group.skills === 1 ? "" : "s"}` : "", group.agents ? `${group.agents} agent${group.agents === 1 ? "" : "s"}` : ""]
      .filter(Boolean)
      .join(" · ");

  const rows = ordered
    .map(
      (group) => `<tr>
<td><a href="${esc(group.url)}" rel="noopener">${esc(group.repo)} ↗</a><div class="mono">${esc(group.key)}</div></td>
<td class="mono">${esc(group.license)}</td>
<td class="mono">${esc(countLabel(group))}</td>
<td>${esc(reasonFor(group))}</td>
</tr>`
    )
    .join("\n");

  const details = ordered
    .map((group) => {
      const items = group.entries
        .map((entry) => {
          const href = entry.upstream && entry.upstream.url ? entry.upstream.url : null;
          const label = esc(entry.name || entry.id);
          return `<li>${href ? `<a href="${esc(href)}" rel="noopener">${label} ↗</a>` : label} <span class="mono">${esc(entry.id)}</span></li>`;
        })
        .join("");
      return `<details class="not-hosted-group"><summary>${esc(group.repo)} — ${group.entries.length} ${group.entries.length === 1 ? "entry" : "entries"}</summary><ul>${items}</ul></details>`;
    })
    .join("\n");

  const body = `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Licensing / What we do not host</p>
<h1>Some resources we link.<br>None we copy.</h1>
<p class="product-lead"><strong>Why are some skills not installable?</strong> ${indexOnly.length} resources in this catalog are index-only: we record the name, description, source and license, then send you to the upstream file. We do not mirror the instructions, publish a local copy, or offer an install command for them.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<div class="catalog-strip">
<span><strong>${indexOnly.length}</strong> index-only</span>
<span><strong>${indexOnly.filter((entry) => entry.type === "skill").length}</strong> skills</span>
<span><strong>${indexOnly.filter((entry) => entry.type === "agent").length}</strong> agents</span>
<span><strong>${ordered.length}</strong> sources</span>
</div>
<h2>Index-only sources</h2>
<p>If a source has no open license, or its license prohibits copying, we keep a pointer instead of a copy. That is the whole rule, applied per source.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>Source</th><th>License</th><th>Indexed</th><th>Why index-only</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>
<p class="section-note">An index-only entry shows “indexed” rather than a letter grade. The content was never read, so there is nothing honest to grade.</p>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>What an index-only entry never does</h2>
<ul>
<li>It never appears as installable, and no <code>aidentity add</code>, MCP install or setup profile will select it.</li>
<li>It never carries a quality grade, a token count or a badge.</li>
<li>It never claims a static scan; the scan only covers files we host.</li>
<li>It always links to the upstream file under the upstream terms.</li>
</ul>
<h2>Why not mirror everything?</h2>
<p>Copying a file we have no right to copy would make the catalog larger and the project less trustworthy. A pointer is smaller, accurate, and still useful: you can find the resource, read its license, and decide for yourself. If an upstream later adds a permissive license, the entry can move from pointer to hosted through a normal pull request.</p>
<p class="section-note">See the <a href="../sources/index.html">full source manifest</a> for provenance and recorded checks, or <a href="${REPO}/blob/main/CONTRIBUTING.md">CONTRIBUTING.md</a> for the redistribution allowlist.</p>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Every index-only entry</h2>
${details}
</div></section>`;

  write(
    "not-hosted/index.html",
    layout({
      title: "What Aidentity does not host",
      description:
        "The index-only resources in Aidentity: what they are, the upstream license, and why the instructions are linked rather than mirrored.",
      depth: 1,
      body,
      page: "sources",
      canonical: url,
      jsonld: schema.techArticle
        ? schema.techArticle({
            headline: "What Aidentity does not host",
            description: "Index-only AI agent skills and agents, with the upstream license and the reason they are not mirrored.",
            url,
            breadcrumbs: [
              { name: "Home", url: `${site}/` },
              { name: "Not hosted", url },
            ],
            keywords: ["AI skill licensing", "index-only skills", "skill redistribution"],
            about: "Redistribution policy for an AI agent resource catalog",
          })
        : undefined,
    })
  );
};
