/**
 * Site shell — Swiss-grid monochrome.
 *
 * A thin top bar for the five primary destinations, plus a full-screen index
 * menu holding every other link. All links from the previous rail are kept so
 * navigation and link-resolution tests stay intact.
 */

module.exports = function shell({ p, page, catalog, esc, repo }) {
  const editorial = require("./editorial");
  const item = (slug, label, count = "", query = "") =>
    `<a href="${p}${slug}/index.html${query}"${page === slug && !query ? ' aria-current="page"' : ""}><span>${label}</span>${count !== "" ? `<span class="rail-count">${count}</span>` : ""}</a>`;

  const primary = [
    ["library/index.html", "Skills"],
    ["leaderboard/index.html", "Quality"],
    ["badges/index.html", "Badges"],
    ["powers/index.html", "Guides"],
    ["sources/index.html", "Sources"],
  ];

  let header = `<header class="site-head nav" id="site-head"><div class="site-head-inner"><a class="skip skip-link" href="#main">Skip to content</a><a class="wordmark" href="${p}index.html"><span class="brand-square" aria-hidden="true"></span>aidentity<span class="brand-period">.</span></a><span class="header-context">Check skills before install</span><nav class="top-nav" aria-label="Primary">${primary
    .map(([href, label]) => `<a class="top-nav-link" href="${p}${href}"${page === href.split("/")[0] ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("")}</nav><div class="nav-actions"><a class="header-search" href="${p}library/index.html" aria-label="Search resources"><span aria-hidden="true">⌕</span> Search <kbd>/</kbd></a><a class="nav-github" href="${repo}" rel="noopener">GitHub ↗</a><button type="button" class="product-menu" id="nav-mobile-toggle" aria-label="Open navigation" aria-controls="site-nav" aria-expanded="false">Index</button></div></div></header>`;

  const nav = `<nav class="site-nav library-rail" id="site-nav" aria-label="Full index"><div class="rail-group"><p class="rail-label">Workspace</p><a href="${p}index.html"${page === "home" ? ' aria-current="page"' : ""}><span>Discover</span></a>${item("library", "All resources", catalog.total)}${item("collections", "Collections", editorial.collections.length)}${item("powers", "Task guides", catalog.by_type.power)}${item("library", "Saved resources", "", "?view=saved")}</div><div class="rail-group"><p class="rail-label">Browse by hub</p>${item("agents", "By agent client", 6)}${item("formats", "By format", 11)}${item("topics", "By topic")}</div><div class="rail-group"><p class="rail-label">Browse by format</p>${[
    ["skill", "Skills"],
    ["agent", "Agents"],
    ["prompt", "Prompts"],
    ["rule", "Rules"],
    ["template", "Templates"],
    ["tool", "Tools"],
  ]
    .map(([type, label]) => item("library", label, catalog.by_type[type] || 0, `?type=${type}`))
    .join("")}</div><div class="rail-group"><p class="rail-label">Use the library</p>${item("setup", "Setup preview")}${item("download", "Local manager")}${item("playbooks", "Role playbooks")}${item("guides", "Guides")}${item("leaderboard", "Quality leaderboard")}${item("badges", "Badges")}${item("sources", "Sources & licenses")}</div><div class="rail-connect"><strong>Bring your own agent.</strong><p>Same catalog via CLI and MCP.</p><a href="${p}for-agents/index.html">Connect your agent →</a></div><div class="rail-bottom"><a href="${repo}/blob/main/CONTRIBUTING.md">Contribute ↗</a><a href="${p}about/index.html">About</a></div></nav>`;

  header += nav;

  const footer = `<footer class="product-footer"><div class="wrap"><div class="footer-library-top"><a class="wordmark" href="${p}index.html"><span class="brand-square" aria-hidden="true"></span>aidentity.</a><p>Check any AI skill before you install it.</p><a href="${p}setup/index.html">Find a setup →</a></div><div class="footer-product-bottom"><p>© ${new Date().getUTCFullYear()} Aidentity contributors. Code MIT · data CC0 · no tracking.</p><div><a href="${p}agents/index.html">Agent hubs</a><a href="${p}formats/index.html">Formats</a><a href="${p}topics/index.html">Topics</a><a href="${p}playbooks/index.html">Playbooks</a><a href="${p}catalog.json">Catalog JSON</a><a href="${p}llms.txt">llms.txt</a><a href="${p}llms-full.txt">llms-full.txt</a><a href="${p}feed.xml">RSS</a><a href="${p}leaderboard/index.html">Quality</a><a href="${p}badges/index.html">Badges</a><a href="${p}sources/index.html">Source credits</a></div></div></div></footer>`;

  return { header, footer, nav };
};
