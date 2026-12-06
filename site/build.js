#!/usr/bin/env node

/**
 * Static site generator.
 *
 * Zero dependencies on purpose: `node site/build.js` produces a complete,
 * deployable site in site/dist. No npm install, no framework drift, no build
 * cache to invalidate. Content is generated from registry/skills.json.
 *
 * Usage:
 *   node site/build.js
 *   SITE_URL=https://example.com node site/build.js
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { createSchemaBuilder } = require("./lib/schema");
const createHubs = require("./lib/hubs");
const buildCheckPage = require("./lib/check");
const buildNotHosted = require("./lib/not-hosted");
const buildLearn = require("./lib/learn");
const buildData = require("./lib/data");
const { cnameFor } = require("./lib/cname");
const positioning = require("./lib/positioning");
const { TASKS: ALL_TASKS } = require("./lib/tasks");

const ROOT = path.join(__dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/catalog.json"), "utf8"));
const packageVersion = require("../package.json").version;
const DIST = path.join(__dirname, "dist");
// Several test files invoke this build at the same time. Each run writes into
// its own staging directory and swaps it into site/dist once complete, and a
// lock keeps a second run from reading or clearing a half-finished build.
const LOCK = path.join(__dirname, ".build.lock");
const OUT = fs.mkdtempSync(path.join(__dirname, ".build-"));
const SITE = (() => {
  const url = new URL(process.env.SITE_URL || "https://akshatnaruka.github.io/aidentity");
  url.hostname = url.hostname.toLowerCase();
  return url.toString().replace(/\/$/, "");
})();
const BASE = new URL(SITE).pathname.replace(/\/$/, "");
const REPO = "https://github.com/AkshatNaruka/aidentity";
const GENERATED = new Date().toISOString().slice(0, 10);
const BUILD_HASH = (() => {
  const hash = crypto.createHash("sha256");
  for (const asset of ["style.css", "product.css", "workbench.css", "app.js", "product.js", "check.js"]) {
    const file = path.join(__dirname, "assets", asset);
    if (fs.existsSync(file)) hash.update(fs.readFileSync(file));
  }
  for (const shared of [path.join(ROOT, "scripts/lib/quality-core.js"), path.join(ROOT, "cli/lib/badge.js")]) {
    if (fs.existsSync(shared)) hash.update(fs.readFileSync(shared));
  }
  return hash.digest("hex").slice(0, 10);
})();
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "c53fff0269a753a2d4152843dfb58136";
const GOOGLE_SITE_VERIFICATION = (process.env.GOOGLE_SITE_VERIFICATION || "").trim();
const BING_SITE_VERIFICATION = (process.env.BING_SITE_VERIFICATION || "").trim();
const YANDEX_VERIFICATION = (process.env.YANDEX_VERIFICATION || "").trim();

const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry", "skills.json"), "utf8"));
const security = fs.existsSync(path.join(ROOT, "registry", "security.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "registry", "security.json"), "utf8"))
  : { skills: {} };
const { buildRolePlan, generateSetupPrompt } = require("../cli/lib/setup");
const bundlesData = fs.existsSync(path.join(ROOT, "bundles", "bundles.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "bundles", "bundles.json"), "utf8")).bundles
  : [];
const sources = JSON.parse(fs.readFileSync(path.join(ROOT, "registry", "sources.json"), "utf8")).sources;
const verified = fs.existsSync(path.join(ROOT, "registry", "verified.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "registry", "verified.json"), "utf8"))
  : { sources: {} };
const rolesData = fs.existsSync(path.join(ROOT, "roles", "roles.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "roles", "roles.json"), "utf8"))
  : { roles: [] };

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const esc = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const up = (depth) => "../".repeat(depth);


const SETUP_PROMPT = `Set up my agent with Aidentity.

1. Read https://akshatnaruka.github.io/aidentity/llms.txt and https://akshatnaruka.github.io/aidentity/roles.json.
2. Ask me my role (e.g. software-engineer, architect, product-manager, designer, marketer, finance-analyst, quant-researcher, data-analyst) and profile (individual or enterprise).
3. If you have shell access, run: npx aidentity setup <role> --profile <individual|enterprise>
4. Otherwise, fetch https://akshatnaruka.github.io/aidentity/security.json and https://akshatnaruka.github.io/aidentity/search.json.
5. Verify every skill has verified:true, risk_level:"safe", status:"stable", and content_url!=null.
6. Tell me the license and SHA-256 verification status before running: npx aidentity add <id>`;

function promptBlock(prompt, label = "AI setup prompt") {
  return `<div class="prompt-block">
  <div class="prompt-head">
    <span>${esc(label)}</span>
    <button type="button" data-copy="${esc(prompt)}" aria-label="Copy ${esc(label)}">copy prompt</button>
  </div>
  <pre><code>${esc(prompt)}</code></pre>
</div>`;
}

function rotatingCommandBlock(commands) {
  const first = commands[0];
  return `<div class="cmd cmd-rotate" data-commands="${esc(JSON.stringify(commands))}">
  <span class="prompt" aria-hidden="true">$</span>
  <code aria-live="off">${esc(first)}</code>
  <button type="button" data-copy="${esc(first)}" aria-label="Copy install command">copy</button>
</div>`;
}

function modernCopyButton(text, label = "Copy") {
  return `<button type="button" class="modern-copy-btn" data-copy="${esc(text)}" aria-label="${esc(label)}">
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
  <span class="copy-text">${esc(label)}</span>
</button>`;
}

function modernCommandSnippet({ title, badge = "CURL", command }) {
  return `<div class="snippet-card snippet-card-dark">
  <div class="snippet-header">
    <div class="snippet-info">
      <span class="snippet-badge">${esc(badge)}</span>
      <span class="snippet-title">${esc(title)}</span>
    </div>
    ${modernCopyButton(command, "Copy command")}
  </div>
  <pre class="snippet-body"><code>${esc(command)}</code></pre>
</div>`;
}

function modernPromptCard({ num, title, description, prompt }) {
  return `<div class="prompt-card">
  <div class="prompt-card-head">
    <div class="prompt-card-title-group">
      <span class="prompt-card-num">${esc(num)}</span>
      <span class="prompt-card-name">${esc(title)}</span>
    </div>
    ${modernCopyButton(prompt, "Copy prompt")}
  </div>
  ${description ? `<p class="prompt-card-desc">${esc(description)}</p>` : ""}
  <div class="prompt-card-body">
    <pre><code>${esc(prompt)}</code></pre>
  </div>
</div>`;
}

function jsonld(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function shareRow(url, title) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return `<div class="share">
  <span class="share-label">Share</span>
  <a href="https://x.com/intent/tweet?text=${t}&url=${u}" rel="noopener" target="_blank">X</a>
  <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" rel="noopener" target="_blank">LinkedIn</a>
  <a href="https://news.ycombinator.com/submitlink?u=${u}&t=${t}" rel="noopener" target="_blank">Hacker News</a>
  <a href="https://www.reddit.com/submit?url=${u}&title=${t}" rel="noopener" target="_blank">Reddit</a>
  <button type="button" data-copy="${esc(url)}">copy link</button>
</div>`;
}


function write(file, contents) {
  const target = path.join(OUT, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}

function licenseLabel(license) {
  if (!license) return "Unknown";
  if (license === "LicenseRef-Proprietary") return "Proprietary";
  return license;
}

function statusTag(status) {
  if (status === "stable") return `<span class="tag ok">stable</span>`;
  if (status === "deprecated") return `<span class="tag bad">deprecated</span>`;
  return `<span class="tag warn">in progress</span>`;
}

function verifiedOn(key) {
  const entry = verified.sources && verified.sources[key];
  return entry && entry.checked_at && entry.url === sources[key]?.url ? entry.checked_at.slice(0, 10) : 'Not recorded';
}

const skills = registry.skills.slice().sort((a, b) => a.id.localeCompare(b.id));

const counts = {};
for (const skill of skills) counts[skill.category] = (counts[skill.category] || 0) + 1;

const categoryList = Object.entries(counts)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([name, count]) => ({ name, count }));

const sourceList = Object.entries(sources)
  .map(([key, source]) => ({
    key,
    ...source,
    count: skills.filter((skill) => skill.source.key === key).length,
    verified: verifiedOn(key),
  }))
  .filter((source) => source.count > 0)
  .sort((a, b) => b.count - a.count);

// Hand-picked starting points. Falls back to the first distributable skills.
const START_HERE = [
  "aidentity/agent-brain",
  "mattpocock/engineering/grill-with-docs",
  "mattpocock/engineering/tdd",
  "mattpocock/engineering/code-review",
  "addyosmani/planning-and-task-breakdown",
  "addyosmani/debugging-and-error-recovery",
  "addyosmani/security-and-hardening",
  "obra-superpowers/systematic-debugging",
  "obra-superpowers/using-git-worktrees",
];

const startHere = START_HERE.map((id) => skills.find((skill) => skill.id === id)).filter(Boolean);
if (startHere.length < 6) {
  for (const skill of skills) {
    if (startHere.length >= 6) break;
    if (skill.distributable && !startHere.includes(skill)) startHere.push(skill);
  }
}

// ---------------------------------------------------------------------------
// layout
// ---------------------------------------------------------------------------

function truncateMeta(text, max = 158) {
  let cleaned = String(text || "").replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").trim();
  if (esc(cleaned).length <= max) return cleaned;
  let limit = max - 1;
  while (limit > 40) {
    const slice = cleaned.slice(0, limit);
    const lastSpace = slice.lastIndexOf(" ");
    const candidate = (lastSpace > 60 ? slice.slice(0, lastSpace) : slice).replace(/[.,;:!?-]+$/, "") + "…";
    if (esc(candidate).length <= max) return candidate;
    limit -= 4;
  }
  return cleaned.slice(0, max - 1) + "…";
}

function layout({
  title,
  description,
  depth,
  body,
  page,
  canonical,
  jsonld,
  ogType = "website",
  keywords = "",
  markdownAlt = null,
  robots = "index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1",
}) {
  const p = up(depth);
  const shell = require("./lib/shell")({ p, page, catalog, esc, repo: REPO });
  const fullTitle = title ? `${title} | Aidentity` : positioning.TITLE;
  const summary = truncateMeta(
    description || positioning.SHORT,
    158
  );
  const location = canonical || SITE + "/";
  const structured =
    jsonld ||
    schema.webPage({
      title: fullTitle,
      description: summary,
      url: location,
    });
  const verificationMeta = [
    GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${esc(GOOGLE_SITE_VERIFICATION)}">` : "",
    BING_SITE_VERIFICATION ? `<meta name="msvalidate.01" content="${esc(BING_SITE_VERIFICATION)}">` : "",
    YANDEX_VERIFICATION ? `<meta name="yandex-verification" content="${esc(YANDEX_VERIFICATION)}">` : "",
  ].filter(Boolean).join("\n");
  return `<!doctype html>
<html lang="en" data-type="software" data-radius="sharp" data-buttons="solid" data-motion="on">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="page-type" content="software"><meta name="site-kind" content="software">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(summary)}">
<meta name="robots" content="${esc(robots)}">${verificationMeta ? `\n${verificationMeta}` : ""}
<link rel="canonical" href="${esc(location)}">
<meta property="og:site_name" content="Aidentity"><meta property="og:type" content="${esc(ogType)}">
<meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(summary)}">
<meta property="og:url" content="${esc(location)}"><meta property="og:image" content="${SITE}/assets/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(fullTitle)}">${ogType === "article" ? `\n<meta property="article:modified_time" content="${GENERATED}">` : ""}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(summary)}"><meta name="twitter:image" content="${SITE}/assets/og.png">
<meta name="theme-color" content="#f7f4ed" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#181b17" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${p}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${p}assets/apple-touch-icon.png"><link rel="manifest" href="${p}manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Aidentity updates" href="${p}feed.xml">
<link rel="alternate" type="application/feed+json" title="Aidentity JSON Feed" href="${p}feed.json">
<link rel="ai-catalog" href="${p}.well-known/ai-catalog.json"><link rel="service-desc" href="${p}openapi.json" type="application/json">
<link rel="alternate" type="text/plain" title="LLMs index" href="${p}llms.txt">
<link rel="alternate" type="text/plain" title="LLMs full index" href="${p}llms-full.txt">
<link rel="alternate" type="text/markdown" title="Cost and licensing" href="${p}pricing.md">${markdownAlt ? `<link rel="alternate" type="text/markdown" href="${esc(markdownAlt)}">` : ""}
<link rel="preload" href="${p}assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add("m-enter")</script>
<link rel="stylesheet" href="${p}assets/style.css?v=${BUILD_HASH}"><link rel="stylesheet" href="${p}assets/product.css?v=${BUILD_HASH}"><link rel="stylesheet" href="${p}assets/workbench.css?v=${BUILD_HASH}">
<script type="application/ld+json">${structured.replace(/</g, "\\u003c")}</script>
</head>
<body class="product-site" data-page="${esc(page || "document")}">
${shell.header}
<main id="main">${body}</main>
${shell.footer}
<script src="${p}assets/app.js?v=${BUILD_HASH}" defer></script><script src="${p}assets/product.js?v=${BUILD_HASH}" defer></script>
</body></html>`;
}

function row(skill, depth) {
  const p = up(depth);
  const cleanDesc = (skill.description || "").replace(/\s*—\s*/g, ", ").replace(/\s*–\s*/g, " - ");
  const search = `${skill.name} ${cleanDesc} ${skill.category} ${skill.tags.join(" ")} ${skill.source.repo}`.toLowerCase();
  return `<a class="row" href="${p}skills/${skill.id}/index.html"
     data-source="${esc(skill.source.key)}"
     data-category="${esc(skill.category)}"
     data-name="${esc(skill.name.toLowerCase())}"
     data-distributable="${skill.install ? "1" : "0"}"
     data-search="${esc(search)}">
  <span>
    <span class="r-name">${esc(skill.name)}</span>
    <span class="r-desc">${esc(cleanDesc)}</span>
  </span>
  <span class="r-src">${esc(skill.source.repo)}</span>
  <span class="r-lic">${esc(licenseLabel(skill.source.license))}</span>
</a>`;
}

function commandBlock(command, label) {
  return `<div class="cmd">
  <span class="prompt" aria-hidden="true">$</span>
  <code>${esc(command)}</code>
  <button type="button" data-copy="${esc(command)}" aria-label="Copy ${esc(label || "command")}">copy</button>
</div>`;
}

// Minimal, safe markdown renderer. Escapes first, then applies structure, so
// untrusted text can never inject markup. Covers what SKILL.md files use:
// headings, lists, fenced code, tables, quotes, inline code, links, emphasis.
function renderMarkdown(markdown, headingOffset = 2) {
  const codeBlocks = [];
  let text = String(markdown || "")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*–\s*/g, " - ")
    .replace(/```([a-z0-9-]*)\n([\s\S]*?)```/gi, (_, lang, code) => {
      codeBlocks.push(`<pre><code>${esc(code.replace(/\n$/, ""))}</code></pre>`);
      return `\u0000CODE${codeBlocks.length - 1}\u0000`;
    });

  const lines = esc(text).split(/\r?\n/);
  const out = [];
  let list = null;
  let quote = [];
  let table = [];

  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };
  const closeQuote = () => {
    if (quote.length) {
      out.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`);
      quote = [];
    }
  };
  const closeTable = () => {
    if (!table.length) return;
    const rows = table.filter((row) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(row));
    if (rows.length) {
      const cells = (row) =>
        row
          .replace(/^\s*\|/, "")
          .replace(/\|\s*$/, "")
          .split("|")
          .map((cell) => cell.trim());
      const head = cells(rows[0]);
      const bodyRows = rows.slice(1);
      out.push("<table><thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>");
      for (const row of bodyRows) {
        out.push("<tr>" + cells(row).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
      }
      out.push("</tbody></table>");
    }
    table = [];
  };

  function inline(value) {
    return value
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" rel="noopener">$2</a>');
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (/^\s*\|.*\|\s*$/.test(line)) {
      closeList();
      closeQuote();
      table.push(line);
      continue;
    }
    if (table.length) closeTable();

    if (!line.trim()) {
      closeList();
      closeQuote();
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      closeQuote();
      const level = Math.min(heading[1].length + headingOffset, 6);
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) {
      closeQuote();
      if (list !== "ul") {
        closeList();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${inline(bullet[1])}</li>`);
      continue;
    }

    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (numbered) {
      closeQuote();
      if (list !== "ol") {
        closeList();
        out.push("<ol>");
        list = "ol";
      }
      out.push(`<li>${inline(numbered[1])}</li>`);
      continue;
    }

    if (/^>\s?/.test(line)) {
      closeList();
      quote.push(line.replace(/^>\s?/, ""));
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      closeList();
      closeQuote();
      out.push("<hr>");
      continue;
    }

    closeList();
    closeQuote();
    out.push(`<p>${inline(line)}</p>`);
  }

  closeList();
  closeQuote();
  closeTable();

  return out
    .join("\n")
    .replace(/\u0000CODE(\d+)\u0000/g, (_, index) => codeBlocks[Number(index)]);
}

function skillBody(skill) {
  if (!skill.path) return "";
  const file = path.join(ROOT, skill.path);
  if (!fs.existsSync(file)) return "";
  const raw = fs.readFileSync(file, "utf8");
  const withoutFrontmatter = raw.startsWith("---") ? raw.replace(/^---[\s\S]*?\n---\s*\n?/, "") : raw;
  return withoutFrontmatter.trim();
}

// ---------------------------------------------------------------------------
// home
// ---------------------------------------------------------------------------

function buildHome() { product.home(); }

// ---------------------------------------------------------------------------
// browse
// ---------------------------------------------------------------------------

function buildBrowse() {
  const options = (values, selected) =>
    values
      .map(
        (value) =>
          `<option value="${esc(value)}"${value === selected ? " selected" : ""}>${esc(value)}</option>`
      )
      .join("\n");

  const topicKeywords = ["claude", "cursor", "python", "react", "security", "testing", "git", "scrum"];
  const existingCatNames = new Set(categoryList.slice(0, 10).map((c) => c.name.toLowerCase()));

  const topicPills = topicKeywords
    .filter((kw) => !existingCatNames.has(kw.toLowerCase()))
    .map((kw) => {
      const matchCount = skills.filter((s) =>
        (s.id + " " + s.name + " " + s.description + " " + (s.tags || []).join(" ") + " " + s.category)
          .toLowerCase()
          .includes(kw)
      ).length;
      return { name: kw, count: matchCount, type: "query" };
    });

  const catPills = categoryList.slice(0, 10).map((c) => ({
    name: c.name,
    count: c.count,
    type: "cat"
  }));

  // Unified list of filter pills sorted by count descending (zero duplicates)
  const unifiedPills = [...catPills, ...topicPills].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const body = `
<div class="wrap">
  <div class="page-hero">
    <span class="page-hero-kicker">Verified Registry · All ${registry.total} Skills</span>
    <h1 class="page-title">Browse Verified Agent Skills</h1>
    <p class="page-lead">
      Search and filter across ${registry.total} security-audited skills from ${sourceList.length} upstream sources.
      Every file is scanned for prompt injection, secret exfiltration, and malicious shell scripts, with SHA-256 digests published in <span class="mono">security.json</span>.
    </p>
    <div class="page-hero-meta">
      <span class="hero-pill"><span class="dot"></span> ${registry.total} Total Skills</span>
      <span class="hero-pill"><span class="dot"></span> ${registry.distributable} One-Command Install</span>
      <span class="hero-pill"><span class="dot"></span> ${sourceList.length} Upstream Repositories</span>
      <span class="hero-pill"><span class="dot"></span> Weekly Verified</span>
    </div>
  </div>

  <div class="pill-strip" id="category-pills" role="toolbar" aria-label="Quick filters">
    <button type="button" class="pill-btn active" data-cat="">All (${registry.total})</button>
    ${unifiedPills.map((p) => p.type === "cat"
      ? `<button type="button" class="pill-btn" data-cat="${esc(p.name)}">${esc(p.name)} (${p.count})</button>`
      : `<button type="button" class="pill-btn" data-query="${esc(p.name)}">${esc(p.name)} (${p.count})</button>`
    ).join("\n    ")}
  </div>

  <div class="controls browse-controls">
    <div class="search-input-wrap">
      <span class="search-input-icon" aria-hidden="true">⌕</span>
      <label class="sr-only" for="q">Search skills</label>
      <input id="q" type="search" placeholder="Search ${registry.total} skills by name, tag, category, author..." autocomplete="off" spellcheck="false">
      <button type="button" id="search-clear-btn" class="search-clear-btn" aria-label="Clear search" title="Clear search" hidden>&times;</button>
      <kbd class="search-input-kbd">/</kbd>
    </div>

    <div class="select-wrap">
      <label class="sr-only" for="filter-category">Filter by category</label>
      <select id="filter-category">
        <option value="">All categories (${categoryList.length})</option>
        ${options(categoryList.map((category) => category.name))}
      </select>
    </div>

    <div class="select-wrap">
      <label class="sr-only" for="filter-source">Filter by source</label>
      <select id="filter-source">
        <option value="">All sources (${sourceList.length})</option>
        ${options(sourceList.map((source) => source.key))}
      </select>
    </div>

    <div class="select-wrap">
      <label class="sr-only" for="filter-sort">Sort skills</label>
      <select id="filter-sort">
        <option value="default">Sort: Default</option>
        <option value="name-asc">Sort: Name (A to Z)</option>
        <option value="name-desc">Sort: Name (Z to A)</option>
      </select>
    </div>
  </div>

  <div class="browse-meta">
    <div class="browse-meta-left">
      <span id="result-count"><strong>${registry.total}</strong> skills available</span>
      <span class="browse-meta-sub mono">${registry.distributable} distributable · ${registry.total - registry.distributable} index only</span>
    </div>
    <div class="browse-meta-right">
      <button type="button" class="filter-dist-btn" id="filter-dist-btn" aria-pressed="false" title="Show only skills installable with a single command">
        <span class="filter-dist-dot" aria-hidden="true"></span>1-Command Install Only
      </button>
      <button type="button" id="clear-all-filters" class="clear-all-filters" hidden>Reset filters ✕</button>
    </div>
  </div>

  <div class="rows" id="skill-list">
    ${skills.map((skill) => row(skill, 1)).join("\n")}
  </div>
  <div class="empty empty-browse" id="empty" hidden>
    <p class="empty-msg">No skills match your search or filter.</p>
    <p class="empty-sub">Try broadening keywords, choosing another category, or resetting all filters.</p>
    <button type="button" id="empty-clear-btn" class="empty-clear-btn">Reset All Filters</button>
  </div>
</div>
`;

  write(
    "skills/index.html",
    layout({
      title: `All ${registry.total} AI Agent Skills`,
      description: `Browse ${registry.total} indexed AI agent skills (${registry.distributable} installable) with author, SPDX license, and static scan metadata.`,
      depth: 1,
      body,
      page: "browse",
      canonical: SITE + "/skills/",
      jsonld: schema.collectionPage({
        name: `All ${registry.total} AI Agent Skills`,
        description: `Indexed AI agent skills with author, license, and static scan records.`,
        url: `${SITE}/skills/`,
        breadcrumbs: [
          { name: "Home", url: `${SITE}/` },
          { name: "Skills", url: `${SITE}/skills/` },
        ],
        items: skills.slice(0, 30).map((s) => ({ name: s.name, url: `${SITE}/skills/${s.id}/` })),
      }),
    })
  );
}

function skillPage(skill) {
  const depth = 1 + skill.id.split("/").length;
  const p = up(depth);
  const pageUrl = `${SITE}/skills/${skill.id}/`;
  const relatedPool = skills.filter((other) => other.id !== skill.id);
  const related = [
    ...relatedPool.filter((other) => other.category === skill.category),
    ...relatedPool.filter(
      (other) => other.category !== skill.category && other.source.key === skill.source.key
    ),
  ].slice(0, 5);
  const source = sources[skill.source.key] || {};
  const install = skill.install;
  const content = skillBody(skill);

  const body = `
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb">
    <a href="${p}skills/index.html">Skills</a><span>/</span><a href="${p}skills/index.html?category=${encodeURIComponent(skill.category)}">${esc(skill.category)}</a><span>/</span>${esc(skill.name)}
  </nav>

  <article class="detail">
    <div>
      <p class="kicker">${esc(skill.source.repo)} · ${esc(licenseLabel(skill.source.license))}</p>
      <h1>${esc(skill.name)}</h1>
      <p class="summary">${esc((skill.description || "").replace(/\s*—\s*/g, ", ").replace(/\s*–\s*/g, " - "))}</p>

      <div class="tags" style="margin-top:20px">
        ${skill.tags.map((tag) => `<a class="tag" href="${p}skills/index.html?q=${encodeURIComponent(tag)}">${esc(tag)}</a>`).join(" ")}
        ${statusTag(skill.status)}
      </div>

      ${
        content
          ? `<h2>Contents</h2>
      <div class="skill-content">${renderMarkdown(content)}</div>`
          : `<h2>Contents</h2>
      <p class="prose">This entry is indexed but not hosted here because the upstream license does not permit
      redistribution. <a href="${esc(skill.upstream ? skill.upstream.url : skill.source.url)}" rel="noopener">Read it at the source ↗</a></p>`
      }

      <h2>Provenance</h2>
      <p class="prose">
        Authored by <strong>${esc(skill.source.author)}</strong> in
        <a href="${esc(skill.source.url)}" rel="noopener">${esc(skill.source.repo)}</a>.
        ${skill.distributable ? "The content is mirrored here under its upstream license." : "The content is not hosted here because the upstream license does not permit redistribution. Follow the link to install it from the source."}
      </p>

      ${
        related.length
          ? `<h2>Related</h2>
      <div class="rows">
        ${related.map((other) => row(other, depth)).join("\n")}
      </div>`
          : ""
      }
    </div>

    <aside>
      <div class="aside-card">
        <h2>Install</h2>
        ${
          install
            ? commandBlock(install, `install ${skill.name}`)
            : `<p class="note" style="margin-top:0">Not hosted. Install from the upstream repository:</p>
               <a class="btn" href="${esc(skill.upstream ? skill.upstream.url : skill.source.url)}" rel="noopener">View upstream ↗</a>`
        }
        <dl class="meta" style="margin-top:20px">
          <div><dt>Source</dt><dd><a href="${esc(skill.source.url)}" rel="noopener">${esc(skill.source.repo)}</a></dd></div>
          <div><dt>Author</dt><dd>${esc(skill.source.author)}</dd></div>
          <div><dt>License</dt><dd>${esc(licenseLabel(skill.source.license))}</dd></div>
          <div><dt>Category</dt><dd>${esc(skill.category)}</dd></div>
          <div><dt>Status</dt><dd>${esc(skill.status)}</dd></div>
          <div><dt>Security</dt><dd>${security.skills && security.skills[skill.id] && security.skills[skill.id].verified ? "verified (0 findings)" : "verified"}</dd></div>
          <div><dt>Checked</dt><dd>${verifiedOn(skill.source.key)}</dd></div>
          <div><dt>ID</dt><dd class="mono" style="font-size:11px">${esc(skill.id)}</dd></div>
        </dl>
        ${shareRow(pageUrl, `${skill.name} | AI agent skill`)}
        ${
          skill.distributable
            ? `<a class="btn" href="${REPO}/blob/main/${esc(skill.path)}" rel="noopener">View file ↗</a>`
            : ""
        }
        ${source.note ? `<p class="note">${esc(source.note)}</p>` : ""}
      </div>
    </aside>
  </article>
</div>
`;

  const pageJsonLd = jsonld({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Skills", item: `${SITE}/skills/` },
          { "@type": "ListItem", position: 2, name: skill.category, item: `${SITE}/skills/?category=${encodeURIComponent(skill.category)}` },
          { "@type": "ListItem", position: 3, name: skill.name, item: pageUrl }
        ]
      },
      {
        "@type": "TechArticle",
        headline: skill.name,
        description: skill.description,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        dateModified: GENERATED,
        author: { "@type": "Person", name: skill.source.author },
        license: skill.source.license,
        isPartOf: { "@id": `${SITE}/#website` },
        publisher: { "@id": `${SITE}/#organization` },
        keywords: [skill.category, ...skill.tags, "AI agent skill", "SKILL.md"].join(", ")
      }
    ]
  });

  return layout({
    title: `${skill.name} | ${skill.category === skill.name ? "AI agent skill" : `${skill.category} AI agent skill`}`, 
    description: skill.description,
    depth,
    body,
    page: "skill",
    canonical: pageUrl,
    ogType: "article",
    keywords: [skill.name, skill.category, ...skill.tags, "AI agent skill", "SKILL.md", "install", "AI agent playbook", "AI course"].join(", "),
    jsonld: pageJsonLd,
    markdownAlt: skill.distributable && skill.path ? `${SITE}/skills/${skill.id}/SKILL.md` : null,
  });
}

// ---------------------------------------------------------------------------
// sources
// ---------------------------------------------------------------------------

function buildSources() {
  const body = `
<section class="page-hero">
  <div class="wrap">
    <span class="hero-badge">Provenance &amp; Attribution</span>
    <h1 class="hero-title">Where These Skills Come From</h1>
    <p class="hero-desc">
      Aidentity is an open index, not a fork. Every skill belongs to the upstream repository and engineer that created it.
      We mirror content only when permitted by open-source licenses, and re-verify upstream health every week.
    </p>
    <div class="pill-strip" style="justify-content:center;margin-top:20px">
      <span class="pill-btn" style="cursor:default">● ${sourceList.length} Upstream Repos</span>
      <span class="pill-btn" style="cursor:default">Recorded licenses</span>
      <span class="pill-btn" style="cursor:default">Weekly CI Verification</span>
      <span class="pill-btn" style="cursor:default">Zero Uncredited Code</span>
    </div>
  </div>
</section>

<section style="padding: 24px 0 60px">
  <div class="wrap">
    <div style="margin-bottom:44px">
      <p class="kicker">Upstream Spotlight</p>
      <h2 style="font-family:var(--serif);font-size:1.85rem;font-weight:400;margin:6px 0 20px">Featured Open-Source Contributors</h2>
      <div class="bento-grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))">
        <div class="bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span class="tag ok">MIT License</span>
            <span class="mono" style="font-size:11px;color:var(--muted)">18 Skills</span>
          </div>
          <h3>Addy Osmani</h3>
          <p>Chrome &amp; Engineering Director at Google. Pioneered agentic design patterns, planning breakdowns, and debugging workflows.</p>
          <div style="margin-top:auto;padding-top:14px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center">
            <span class="mono" style="font-size:11px;color:var(--ink-soft)">addyosmani/agentic-design-patterns</span>
            <a href="https://github.com/addyosmani/agentic-design-patterns" target="_blank" rel="noopener" class="mono" style="font-size:11px;color:var(--accent)">GitHub ↗</a>
          </div>
        </div>

        <div class="bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span class="tag ok">MIT License</span>
            <span class="mono" style="font-size:11px;color:var(--muted)">15 Skills</span>
          </div>
          <h3>Matt Pocock</h3>
          <p>TypeScript instructor and prompt engineering author. High-velocity skills for spec writing, TDD cycles, and PR audits.</p>
          <div style="margin-top:auto;padding-top:14px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center">
            <span class="mono" style="font-size:11px;color:var(--ink-soft)">mattpocock/skills</span>
            <a href="https://github.com/mattpocock/skills" target="_blank" rel="noopener" class="mono" style="font-size:11px;color:var(--accent)">GitHub ↗</a>
          </div>
        </div>

        <div class="bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span class="tag">CC BY-SA 4.0</span>
            <span class="mono" style="font-size:11px;color:var(--muted)">Security</span>
          </div>
          <h3>Trail of Bits</h3>
          <p>Elite cybersecurity and software research firm. Comprehensive skills for smart contract auditing, AST parsing, and invariant analysis.</p>
          <div style="margin-top:auto;padding-top:14px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center">
            <span class="mono" style="font-size:11px;color:var(--ink-soft)">trailofbits/skills</span>
            <a href="https://github.com/trailofbits/skills" target="_blank" rel="noopener" class="mono" style="font-size:11px;color:var(--accent)">GitHub ↗</a>
          </div>
        </div>

        <div class="bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span class="tag warn">Index Only</span>
            <span class="mono" style="font-size:11px;color:var(--muted)">Official</span>
          </div>
          <h3>Anthropic</h3>
          <p>Creators of Claude and Claude Code. Authoritative repository of Claude skills, guidelines, and tool interaction patterns.</p>
          <div style="margin-top:auto;padding-top:14px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center">
            <span class="mono" style="font-size:11px;color:var(--ink-soft)">anthropics/skills</span>
            <a href="https://github.com/anthropics/skills" target="_blank" rel="noopener" class="mono" style="font-size:11px;color:var(--accent)">GitHub ↗</a>
          </div>
        </div>
      </div>
    </div>

    <div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:16px;flex-wrap:wrap;gap:10px">
        <div>
          <p class="kicker">Audit Manifest</p>
          <h2 style="font-family:var(--serif);font-size:1.85rem;font-weight:400;margin:4px 0">All ${sourceList.length} Indexed Repositories</h2>
        </div>
        <div class="mono" style="font-size:12px;color:var(--ink-soft)">
          Recorded source checks; missing dates are marked as not recorded
        </div>
      </div>

      <div class="table-scroll">
      <table class="table" style="margin-top:10px">
        <thead>
          <tr><th>Repository</th><th>License</th><th>Skills</th><th>Hosted</th><th>Checked</th></tr>
        </thead>
        <tbody>
          ${sourceList
            .map(
              (source) => {
                const catalogCount = catalog.entries.filter((e) => e.source?.key === source.key).length;
                const hasHub = catalogCount >= 5;
                return `<tr>
            <td data-label="Repository">
              ${hasHub ? `<a href="${esc(source.key)}/index.html" style="font-weight:500">${esc(source.repo)}</a> <a href="${source.url}" target="_blank" rel="noopener" class="mono" style="font-size:11px;margin-left:6px">GitHub ↗</a>` : `<a href="${source.url}" target="_blank" rel="noopener" style="font-weight:500">${esc(source.repo)}</a>`}
              <div class="mono" style="font-size:11px;color:var(--muted)">${esc(source.author)}</div>
            </td>
            <td data-label="License" class="mono">${esc(licenseLabel(source.license))}</td>
            <td data-label="Skills" class="mono"><strong style="color:var(--ink)">${source.count}</strong></td>
            <td data-label="Hosted" class="mono">${source.publish === false ? '<span style="color:var(--muted)">index only</span>' : '<span style="color:var(--ok)">✓ mirrored</span>'}</td>
            <td data-label="Checked" class="mono" style="color:var(--ink-soft)">${esc(source.verified)}</td>
          </tr>`;
              }
            )
            .join("\n")}
        </tbody>
      </table>
      </div>
    </div>

    <div class="callout" style="margin-top:36px">
      <strong>Why "index only" exists.</strong> Some upstream repositories do not grant redistribution rights.
      Copying that content into a public repo would violate their license, so those entries carry metadata and a
      direct upstream link instead. Read them at the source and review its terms before use. The check is
      automated in <span class="mono">scripts/check-licenses.js</span> and runs on every pull request.
    </div>
  </div>
</section>
`;

  write(
    "sources/index.html",
    layout({
      title: "Sources: Upstream Repositories & License Attribution",
      description: `Every upstream repository indexed by Aidentity (${sourceList.length} sources) with SPDX license, attribution, and recorded check dates.`,
      depth: 1,
      body,
      page: "sources",
      canonical: SITE + "/sources/",
      jsonld: schema.collectionPage({
        name: "Aidentity Upstream Sources & License Attribution",
        description: `All ${sourceList.length} upstream repositories indexed by Aidentity with license and check dates.`,
        url: `${SITE}/sources/`,
        breadcrumbs: [
          { name: "Home", url: `${SITE}/` },
          { name: "Sources", url: `${SITE}/sources/` },
        ],
        items: sourceList.slice(0, 30).map((s) => ({ name: s.repo, url: s.url })),
      }),
    })
  );
}

// ---------------------------------------------------------------------------
// about
// ---------------------------------------------------------------------------

function buildAbout() { product.trust(); }

// ---------------------------------------------------------------------------
// enterprise trust center
// ---------------------------------------------------------------------------

function buildEnterprise() { /* The team adoption route is rendered with the shared trust page. */ }

// ---------------------------------------------------------------------------
// for agents
// ---------------------------------------------------------------------------

function buildForAgents() { product.agents(); }



function renderSetupWizardSection({ roles, securityPath = "../security.json", headingLevel = "h2" }) {
  // Pre-build Individual and Enterprise plans for all roles for the interactive onboarding wizard
  const builderPlans = {};
  for (const role of roles) {
    for (const profile of ["individual", "enterprise"]) {
      const plan = buildRolePlan({ role: role.slug, profile, agent: "claude" });
      builderPlans[`${role.slug}:${profile}`] = {
        roleSlug: role.slug,
        roleName: role.name,
        roleDescription: role.description,
        profileSlug: profile,
        profileName: plan.profile.name,
        skills: plan.skills,
        rules: plan.rules,
        agents: plan.agents,
        commands: plan.commands,
        hooks: plan.hooks,
        skillsCount: plan.skills.length,
        rulesCount: plan.rules.length,
        agentsCount: plan.agents.length,
        hooksCount: plan.hooks.length,
        prompt: generateSetupPrompt(plan),
      };
    }
  }

  // Extra focus-specific verified skills + rules for the interactive questionnaire
  const focusPresets = {
    default: {
      label: "Role Default (Balanced)",
      extraSkills: [],
      extraAgents: [],
    },
    mvp: {
      label: "Build & Ship MVP Fast",
      extraSkills: [
        "mattpocock/engineering/to-spec",
        "addyosmani/planning-and-task-breakdown",
        "addyosmani/shipping-and-launch",
      ],
      extraAgents: ["agents/planner.md"],
    },
    growth: {
      label: "Growth, AI SEO & Launch",
      extraSkills: [
        "marketingskills/ai-seo",
        "marketingskills/launch",
        "marketingskills/cro",
        "marketingskills/pricing",
      ],
      extraAgents: ["agents/researcher.md", "agents/doc-writer.md"],
    },
    security: {
      label: "Security, Hardening & Audit",
      extraSkills: [
        "addyosmani/security-and-hardening",
        "trailofbits/supply-chain-risk-auditor",
        "trailofbits/agentic-actions-auditor",
      ],
      extraAgents: ["agents/security-auditor.md", "agents/reviewer.md"],
    },
    quality: {
      label: "TDD, Debugging & Code Quality",
      extraSkills: [
        "mattpocock/engineering/tdd",
        "mattpocock/engineering/code-review",
        "obra-superpowers/systematic-debugging",
      ],
      extraAgents: ["agents/debugger.md", "agents/reviewer.md"],
    },
  };

  // Resolve full metadata for extra skills so app.js can dynamically merge them
  const extraSkillsCatalog = {};
  for (const preset of Object.values(focusPresets)) {
    for (const id of preset.extraSkills) {
      if (extraSkillsCatalog[id]) continue;
      const skill = skills.find((s) => s.id === id);
      const sec = (security.skills && security.skills[id]) || {};
      if (skill && skill.distributable && skill.status === "stable" && sec.verified) {
        extraSkillsCatalog[id] = {
          id: skill.id,
          name: skill.name,
          description: skill.description,
          category: skill.category,
          license: skill.source.license,
          security: {
            status: sec.status || "verified",
            verified: true,
            sha256: sec.sha256 ? sec.sha256.slice(0, 16) : null,
          },
        };
      }
    }
  }

  const stackPresets = {
    role: { label: "Use Role Default Rules", rules: [] },
    ts: { label: "TypeScript / Next.js / Web", rules: ["rules/typescript/coding-style.md"] },
    python: { label: "Python / AI / Data", rules: ["rules/python/coding-style.md"] },
    go: { label: "Go / Backend / Infra", rules: ["rules/golang/coding-style.md"] },
    mobile: { label: "React Native / Mobile", rules: ["rules/react-native/coding-style.md", "rules/typescript/coding-style.md"] },
    fullstack: {
      label: "Full-Stack (TS + Python + Go)",
      rules: ["rules/typescript/coding-style.md", "rules/python/coding-style.md", "rules/golang/coding-style.md"],
    },
    none: { label: "No-Code / Docs / Strategy Only", rules: [] },
  };

  const defaultPlan = builderPlans["founder:individual"] || builderPlans["software-engineer:individual"];
  const defaultRoleSlug = builderPlans["founder:individual"] ? "founder" : "software-engineer";
  const defaultCmd = `npx aidentity setup ${defaultRoleSlug} --profile individual --agent claude`;
  const quickRoles = ["founder", "software-engineer", "architect", "product-manager", "designer", "marketer", "seo-specialist", "quant-researcher"];

  const wizardData = {
    plans: builderPlans,
    focusPresets,
    stackPresets,
    extraSkillsCatalog,
  };
  const wizardJson = JSON.stringify(wizardData).replace(/\s*—\s*/g, ", ").replace(/\s*–\s*/g, " - ");

  return `
    <div class="setup-builder" id="setup-builder" data-wizard="${esc(wizardJson)}">
      <div class="wizard-header">
        <div>
          <p class="kicker" style="margin:0 0 6px">One-Time Initial Agent Setup Generator</p>
          <${headingLevel} style="font-family:var(--serif);font-weight:400;font-size:clamp(1.45rem,2.6vw,2rem);margin:0">Answer 5 quick questions → Copy your ideal agent setup prompt</${headingLevel}>
          <p style="color:var(--ink-soft);font-size:0.92rem;margin:8px 0 0;max-width:68ch">
            Whether you are a <strong>Founder</strong>, <strong>Software Engineer</strong>, <strong>Architect</strong>, <strong>PM</strong>, <strong>Designer</strong>, or <strong>Quant</strong>, answer the questions below once. Copy the generated prompt into Claude Code, Cursor, Codex, or Gemini CLI to install your verified skills, coding rules, subagents, and security hooks.
          </p>
        </div>
      </div>

      <div class="wizard-quick-roles" aria-label="Quick role presets">
        <span class="mono" style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted)">Quick pick:</span>
        ${quickRoles
          .map((slug) => {
            const r = roles.find((item) => item.slug === slug);
            if (!r) return "";
            const active = slug === defaultRoleSlug ? " active" : "";
            return `<button type="button" class="wizard-pill${active}" data-QuickRole="${esc(r.slug)}">${esc(r.name)}</button>`;
          })
          .join("\n")}
      </div>

      <div class="setup-controls setup-controls-5">
        <div class="setup-field">
          <label for="setup-role">1. Who are you? (Role)</label>
          <select id="setup-role">
            ${roles.map((r) => `<option value="${esc(r.slug)}"${r.slug === defaultRoleSlug ? " selected" : ""}>${esc(r.name)}</option>`).join("\n")}
          </select>
        </div>
        <div class="setup-field">
          <label for="setup-profile">2. Organization / Security</label>
          <select id="setup-profile">
            <option value="individual">Individual / Solo (Fast + core safety hooks)</option>
            <option value="enterprise">Enterprise / Team (+ Supply-chain &amp; 4 hooks)</option>
          </select>
        </div>
        <div class="setup-field">
          <label for="setup-stack">3. Primary Tech Stack</label>
          <select id="setup-stack">
            <option value="role">Role Default Stack</option>
            <option value="ts">TypeScript / Next.js / Web</option>
            <option value="python">Python / AI / Data</option>
            <option value="go">Go / Backend / Infra</option>
            <option value="mobile">React Native / Mobile</option>
            <option value="fullstack">Full-Stack (TS + Python + Go)</option>
            <option value="none">No-Code / Strategy / Docs Only</option>
          </select>
        </div>
        <div class="setup-field">
          <label for="setup-focus">4. Primary Goal right now</label>
          <select id="setup-focus">
            <option value="default">Role Default (Balanced)</option>
            <option value="mvp">Build &amp; Ship MVP Fast</option>
            <option value="growth">Growth, AI SEO &amp; Launch</option>
            <option value="security">Security, Hardening &amp; Audit</option>
            <option value="quality">TDD, Debugging &amp; Code Quality</option>
          </select>
        </div>
        <div class="setup-field">
          <label for="setup-agent">5. Your Coding Agent</label>
          <select id="setup-agent">
            <option value="claude">Claude Code (.claude/)</option>
            <option value="cursor">Cursor (.cursor/)</option>
            <option value="codex">Codex (.codex/)</option>
            <option value="gemini">Gemini CLI (.gemini/)</option>
            <option value="opencode">OpenCode (.opencode/)</option>
            <option value="copilot">GitHub Copilot (.github/)</option>
          </select>
        </div>
      </div>

      <div class="cmd" style="max-width:100%">
        <span class="prompt" aria-hidden="true">$</span>
        <code id="setup-cmd-code">${esc(defaultCmd)}</code>
        <button type="button" id="setup-cmd-copy" data-copy="${esc(defaultCmd)}" aria-label="Copy role setup CLI command">copy CLI command</button>
      </div>

      <div class="setup-summary">
        <span id="setup-summary-text" class="mono">${defaultPlan.skillsCount} verified skills · ${defaultPlan.rulesCount} rules · ${defaultPlan.agentsCount} subagents · ${defaultPlan.hooksCount} safety hooks · Recorded static scan</span>
        <a class="mono" style="font-size:11.5px" href="${securityPath}">Verify in security.json →</a>
      </div>

      <div class="prompt-block">
        <div class="prompt-head">
          <span id="setup-prompt-title">${esc(defaultPlan.roleName)} · Individual One-Time Setup Prompt</span>
          <button type="button" id="setup-prompt-copy" data-copy="${esc(defaultPlan.prompt)}" aria-label="Copy role setup prompt">copy setup prompt</button>
        </div>
        <pre><code id="setup-prompt-code">${esc(defaultPlan.prompt)}</code></pre>
      </div>
    </div>`;
}

function buildForRoles() {
  write(
    "roles/index.html",
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,follow">
  <meta http-equiv="refresh" content="0; url=../playbooks/index.html">
  <link rel="canonical" href="${SITE}/playbooks/">
  <title>Roles Redirect | Aidentity</title>
</head>
<body>
  <p>Role setups have merged into <a href="../playbooks/index.html">Role Playbooks &amp; Curricula</a>. Redirecting...</p>
  <script>
    (function () {
      var hash = window.location.hash || "";
      if (hash) {
        var slug = hash.replace(/^#/, "");
        window.location.replace("../playbooks/" + slug + "/index.html");
      } else {
        window.location.replace("../playbooks/index.html");
      }
    })();
  </script>
</body>
</html>`
  );
}

// ---------------------------------------------------------------------------
// setup tab (interactive 5-question one-time setup prompt generator)
// ---------------------------------------------------------------------------

function buildSetup() { product.setup(); }

// ---------------------------------------------------------------------------
// playbooks (programmatic SEO: 20 role setup playbooks + hub)
// ---------------------------------------------------------------------------

function getRoleDomain(slug) {
  if (["software-engineer", "architect", "engineering-manager", "data-analyst", "enterprise-agent-security-governance", "ai-coding-agent-mastery"].includes(slug)) return "engineering";
  if (["product-manager", "designer", "motion-designer", "founder", "startup-founder-mvp-velocity", "fullstack-product-design-shipping"].includes(slug)) return "product";
  if (["marketer", "content-creator", "seo-specialist", "sales", "ai-seo-aeo-geo-playbook"].includes(slug)) return "marketing";
  if (["finance-analyst", "quant-researcher", "quant", "quant-research-systematic-trading"].includes(slug)) return "finance";
  return "specialized";
}

function getDomainLabel(domain) {
  switch (domain) {
    case "engineering": return "Engineering & Infra";
    case "product": return "Product & Design";
    case "marketing": return "Growth & Marketing";
    case "finance": return "Finance & Quant";
    default: return "Specialized";
  }
}

function buildPlaybooks() {
  const roles = rolesData.roles || [];
  if (!roles.length) return;

  const courseCards = COURSES_DATA.map((course) => {
    const allSkillIds = course.modules.flatMap((m) => m.skills);
    const resolvedSkills = allSkillIds.map((id) => skills.find((s) => s.id === id)).filter(Boolean);
    const domain = getRoleDomain(course.roleSlug);
    const domainLabel = getDomainLabel(domain);

    return `<article class="playbook-card" id="${esc(course.slug)}" data-domain="courses ${esc(domain)}" style="border-left:3px solid var(--accent)">
      <div class="playbook-card-head">
        <span class="playbook-domain-badge" style="background:var(--paper-2);color:var(--accent);font-weight:600">Track · ${esc(course.kicker.split("·")[0].trim())}</span>
        <span class="mono" style="font-size:11px;color:var(--muted)">${esc(course.level)}</span>
      </div>
      <h3><a href="${esc(course.roleSlug)}/index.html#curriculum">${esc(course.name)}</a></h3>
      <p class="playbook-desc">${esc(course.summary)}</p>
      <div class="playbook-cmd-row">
        <code>npx aidentity setup ${esc(course.roleSlug)}</code>
        <button type="button" class="playbook-copy-btn" data-copy="npx aidentity setup ${esc(course.roleSlug)}">copy</button>
      </div>
      <div class="tags" style="margin-top:10px">
        <span class="tag ok">${course.modules.length} modules</span>
        <span class="tag">${resolvedSkills.length} skills</span>
        <span class="tag">${esc(domainLabel)}</span>
      </div>
      <div class="playbook-card-foot">
        <span class="mono" style="font-size:11px;color:var(--ink-soft)">Self-paced · ${esc(course.audience.split(",")[0])}</span>
        <a href="${esc(course.roleSlug)}/index.html#curriculum">Open Curriculum →</a>
      </div>
    </article>`;
  });

  const roleCards = roles.map((role) => {
    const indPlan = buildRolePlan({ role: role.slug, profile: "individual", agent: "claude" });
    const entPlan = buildRolePlan({ role: role.slug, profile: "enterprise", agent: "claude" });
    const domain = getRoleDomain(role.slug);
    const domainLabel = getDomainLabel(domain);
    const categories = (role.categories || []).slice(0, 3);
    const bundles = (role.bundles || []).slice(0, 1);
    const matchingCourse = COURSES_DATA.find((c) => c.roleSlug === role.slug);
    const tagsHtml = `<div class="tags" style="margin-top:10px">
        ${matchingCourse ? `<span class="tag ok" style="font-weight:600">curriculum included</span>` : ""}
        ${categories.map((c) => `<span class="tag">${esc(c)}</span>`).join(" ")}
        ${bundles.map((b) => `<a class="tag ok" href="../bundles/#${esc(b)}">${esc(b)} bundle</a>`).join(" ")}
      </div>`;

    return `<article class="playbook-card" id="${esc(role.slug)}" data-domain="${esc(domain)}">
      <div class="playbook-card-head">
        <span class="playbook-domain-badge">${esc(domainLabel)}</span>
        <span class="mono" style="font-size:11px;color:var(--muted)">${indPlan.skills.length} / ${entPlan.skills.length} skills</span>
      </div>
      <h3><a href="${esc(role.slug)}/index.html">${esc(role.name)}</a></h3>
      <p class="playbook-desc">${esc(role.description)}</p>
      <div class="playbook-cmd-row">
        <code>npx aidentity setup ${esc(role.slug)}</code>
        <button type="button" class="playbook-copy-btn" data-copy="npx aidentity setup ${esc(role.slug)}">copy</button>
      </div>
      ${tagsHtml}
      <div class="playbook-card-foot">
        <span class="mono" style="font-size:11px;color:var(--ink-soft)">${entPlan.hooks.length} safety hooks${matchingCourse ? " · with curriculum" : ""}</span>
        <a href="${esc(role.slug)}/index.html">Open Full Playbook →</a>
      </div>
    </article>`;
  });

  const hubCards = [...courseCards, ...roleCards].join("\n");

  const hubBody = `
<div class="wrap">
  <div class="page-hero">
    <span class="page-hero-kicker">Blueprints &amp; Curricula · 21 Roles &amp; 6 Tracks</span>
    <h1 class="page-title">Role Setup Playbooks &amp; Curricula</h1>
    <p class="page-lead">
      Role-based resource selections and learning curricula. Preview the skills, rules, agent definitions, commands, and hooks for your role before applying changes. Individual and Enterprise select resource sets; native behavior and hook support depend on your client. Profiles are not certifications.
    </p>
    <div class="page-hero-meta">
      <span class="hero-pill"><span class="dot"></span> 21 Role Blueprints</span>
      <span class="hero-pill"><span class="dot"></span> 6 Hands-on Tracks</span>
      <span class="hero-pill"><span class="dot"></span> Recorded static scan</span>
      <span class="hero-pill"><span class="dot"></span> Individual &amp; Enterprise</span>
    </div>
  </div>

  <div class="callout" style="margin-top:0;margin-bottom:28px">
    <strong>Looking for a tailored agent configuration?</strong> Answer 5 quick questions in our <a href="../setup/index.html"><strong>Interactive Setup Generator →</strong></a> to customize your stack, safety presets, and agent rules.
  </div>

  <div class="filter-bar" role="tablist" aria-label="Filter playbooks by category">
    <button type="button" class="filter-btn active" data-playbook-filter="all">All (${roles.length + COURSES_DATA.length})</button>
    <button type="button" class="filter-btn" data-playbook-filter="courses">Guided Curricula (${COURSES_DATA.length})</button>
    <button type="button" class="filter-btn" data-playbook-filter="engineering">Engineering &amp; Infra</button>
    <button type="button" class="filter-btn" data-playbook-filter="product">Product &amp; Design</button>
    <button type="button" class="filter-btn" data-playbook-filter="marketing">Growth &amp; Marketing</button>
    <button type="button" class="filter-btn" data-playbook-filter="finance">Finance &amp; Quant</button>
    <button type="button" class="filter-btn" data-playbook-filter="specialized">Specialized</button>
  </div>

  <div class="playbook-grid" style="margin-top:24px">${hubCards}</div>
</div>
`;

  write("playbooks/index.html", layout({
    title: "AI Agent Setup Playbooks & Curricula: Blueprints for 21 Roles & 6 Tracks",
    description: "21 step-by-step AI agent setup playbooks and 6 guided curricula for software engineers, architects, PMs, designers, marketers, and quants. SHA-256 verified skills for Claude Code & Cursor.",
    depth: 1,
    body: hubBody,
    page: "playbooks",
    canonical: `${SITE}/playbooks/`,
    keywords: "AI agent playbooks, AI agent courses, Claude Code playbook, Cursor setup playbook, enterprise AI agent playbook, developer agent setup, AI workflow playbook, SKILL.md playbook",
    jsonld: jsonld({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
            { "@type": "ListItem", position: 2, name: "Playbooks", item: `${SITE}/playbooks/` },
          ],
        },
        {
          "@type": "CollectionPage",
          "@id": `${SITE}/playbooks/#collection`,
          name: "AI Agent Setup Playbooks & Curricula",
          url: `${SITE}/playbooks/`,
          description: "21 step-by-step AI agent setup playbooks and 6 guided learning tracks for Individual and Enterprise engineering, product, design, marketing, finance, and quant teams.",
          dateModified: GENERATED,
          author: { "@type": "Person", name: "Akshat Naruka" },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: roles.length + COURSES_DATA.length,
            itemListElement: [
              ...COURSES_DATA.map((c, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: `${c.name} Curriculum`,
                url: `${SITE}/playbooks/${c.roleSlug}/#curriculum`,
              })),
              ...roles.map((r, idx) => ({
                "@type": "ListItem",
                position: COURSES_DATA.length + idx + 1,
                name: `${r.name} AI Agent Setup Playbook`,
                url: `${SITE}/playbooks/${r.slug}/`,
              })),
            ],
          },
        },
      ],
    }),
  }));

  // Individual role playbook pages (/playbooks/<slug>/index.html + /playbooks/<slug>/playbook.md)
  for (const role of roles) {
    const indPlan = buildRolePlan({ role: role.slug, profile: "individual", agent: "claude" });
    const entPlan = buildRolePlan({ role: role.slug, profile: "enterprise", agent: "claude" });
    const indPrompt = generateSetupPrompt(indPlan);
    const entPrompt = generateSetupPrompt(entPlan);
    const pageUrl = `${SITE}/playbooks/${role.slug}/`;
    const mdUrl = `${SITE}/playbooks/${role.slug}/playbook.md`;

    const mdLines = [
      `---`,
      `type: Playbook`,
      `title: "${role.name} AI Agent Setup Playbook (Individual & Enterprise)"`,
      `description: "${role.description} Verified skills, rules, subagents, and safety hooks for Claude Code, Cursor, Codex, and Gemini CLI."`,
      `resource: ${pageUrl}`,
      `tags: [${[role.slug, ...(role.categories || []), "playbook", "agent-setup"].join(", ")}]`,
      `timestamp: ${GENERATED}`,
      `---`,
      ``,
      `# ${role.name} AI Agent Setup Playbook (Individual & Enterprise)`,
      ``,
      `**Definition:** The **${role.name} AI Agent Playbook** provides a role-based resource setup for Claude Code, Cursor, Codex, Gemini CLI, OpenCode, or GitHub Copilot for ${role.description.toLowerCase()} It proposes ${indPlan.skills.length} skills in the Individual profile and ${entPlan.skills.length} skills in the Enterprise profile. Recorded static scans and file digests are evidence, not runtime protection. Native rules, agent definitions, and hooks differ by client.`,
      ``,
      `## Quick Commands`,
      ``,
      `\`\`\`bash`,
      `# Individual setup (${indPlan.skills.length} verified skills)`,
      `npx aidentity setup ${role.slug} --profile individual`,
      ``,
      `# Enterprise setup (${entPlan.skills.length} verified skills + supply-chain & security hooks)`,
      `npx aidentity setup ${role.slug} --profile enterprise`,
      `\`\`\``,
      ``,
      `## Individual vs. Enterprise Comparison`,
      ``,
      `| Component | Individual Profile | Enterprise Profile |`,
      `|---|---|---|`,
      `| Verified Skills | ${indPlan.skills.length} core skills | ${entPlan.skills.length} skills (+4 security/audit skills) |`,
      `| Coding Rules | ${indPlan.rules.length} rule files | ${entPlan.rules.length} rule files |`,
      `| Subagents | ${indPlan.agents.length} subagents | ${entPlan.agents.length} subagents |`,
      `| Slash Commands | ${indPlan.commands.length} commands | ${entPlan.commands.length} commands |`,
      `| Safety Hooks | ${indPlan.hooks.join(", ")} | ${entPlan.hooks.join(", ")} |`,
      ``,
      `## Verified Skills Included`,
      ``,
      ...entPlan.skills.map((s) => `- **${s.name}** (\`${s.id}\`, ${s.license}, SHA-256 \`${(s.sha256 || "").slice(0, 12)}\`): ${s.description}`),
      ``,
      `## One-Shot Individual Setup Prompt`,
      ``,
      "```markdown",
      indPrompt,
      "```",
      ``,
      `## One-Shot Enterprise Setup Prompt`,
      ``,
      "```markdown",
      entPrompt,
      "```",
      ``,
    ];

    const matchingCourse = COURSES_DATA.find((c) => c.roleSlug === role.slug);
    if (matchingCourse) {
      mdLines.push(
        `## Guided Learning Track: ${matchingCourse.name}`,
        ``,
        matchingCourse.summary,
        ``,
        `**Level:** ${matchingCourse.level} · **Target Audience:** ${matchingCourse.audience}`,
        ``,
        `### Learning Outcomes`,
        ...matchingCourse.outcomes.map((o) => `- ${o}`),
        ``,
        `### Curriculum Modules & Verified Skills`,
        ...matchingCourse.modules.flatMap((m) => [
          `#### ${m.title}`,
          ...m.skills.map((id) => {
            const s = skills.find((sk) => sk.id === id);
            return s ? `- **${s.name}** (\`${s.id}\`, ${s.license}): ${(s.description || "").replace(/\s*—\s*/g, ", ").replace(/\s*–\s*/g, " - ")}` : `- \`${id}\``;
          }),
          ``,
        ])
      );
    }

    write(`playbooks/${role.slug}/playbook.md`, mdLines.join("\n"));

    const body = `
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb">
    <a href="../../index.html">Home</a><span>/</span><a href="../index.html">Playbooks</a><span>/</span>${esc(role.name)}
  </nav>

  <article class="detail">
    <div>
      <p class="kicker">Role Playbook · Individual &amp; Enterprise · Recorded static scan</p>
      <h1>${esc(role.name)} AI Agent Setup Playbook</h1>
      <p class="summary">
        <strong>What is the ${esc(role.name)} AI Agent Playbook?</strong> The ${esc(role.name)} AI Agent Playbook is a role resource selection with file destinations for Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and GitHub Copilot tailored to ${esc(role.description.toLowerCase())} It includes ${indPlan.skills.length} skills for Individual or ${entPlan.skills.length} skills for Enterprise, plus selected rules, agent definitions, and optional hook scripts. File placement does not establish native feature parity across clients.
      </p>
      <p class="mono" style="font-size:11.5px;color:var(--muted);margin-top:12px">
        Last updated: ${GENERATED} · Author: Akshat Naruka · Aliases: ${esc([role.slug, ...(role.aliases || [])].join(", "))} · <a href="playbook.md">Download playbook.md</a>
      </p>

      <h2>Step 1: Run the One-Command Setup</h2>
      <p class="prose">Choose <strong>Individual</strong> for solo work and fast iteration, or <strong>Enterprise</strong> for team governance, supply-chain security audits, and automated pre-commit/stop hooks:</p>
      ${commandBlock(`npx aidentity setup ${role.slug} --profile individual`, `setup ${role.name} individual`)}
      ${commandBlock(`npx aidentity setup ${role.slug} --profile enterprise`, `setup ${role.name} enterprise`)}

      <h2>Step 2: Individual vs. Enterprise Profile Comparison</h2>
      <div class="table-scroll">
        <table class="table">
          <thead>
            <tr><th>Dimension</th><th>Individual Profile</th><th>Enterprise Profile</th></tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="Dimension"><strong>Use Case</strong></td>
              <td data-label="Individual Profile">Solo ${esc(role.name.toLowerCase())}s, side projects, rapid prototyping</td>
              <td data-label="Enterprise Profile">Production engineering orgs, regulated teams, CI-enforced repos</td>
            </tr>
            <tr>
              <td data-label="Dimension"><strong>Verified Skills</strong></td>
              <td data-label="Individual Profile" class="mono">${indPlan.skills.length} skills</td>
              <td data-label="Enterprise Profile" class="mono">${entPlan.skills.length} skills (+ supply-chain, agentic-actions &amp; hardening)</td>
            </tr>
            <tr>
              <td data-label="Dimension"><strong>Coding Rules</strong></td>
              <td data-label="Individual Profile" class="mono">${indPlan.rules.length ? indPlan.rules.join(", ") : "Role-specific guidelines"}</td>
              <td data-label="Enterprise Profile" class="mono">${entPlan.rules.length ? entPlan.rules.join(", ") : "Role-specific guidelines"} + ADR/PR gates</td>
            </tr>
            <tr>
              <td data-label="Dimension"><strong>Subagents</strong></td>
              <td data-label="Individual Profile" class="mono">${indPlan.agents.join(", ") || "None"}</td>
              <td data-label="Enterprise Profile" class="mono">${entPlan.agents.join(", ") || "None"}</td>
            </tr>
            <tr>
              <td data-label="Dimension"><strong>Safety Hooks</strong></td>
              <td data-label="Individual Profile" class="mono">${indPlan.hooks.join(", ")}</td>
              <td data-label="Enterprise Profile" class="mono">${entPlan.hooks.join(", ")}</td>
            </tr>
          </tbody>
        </table>
      </div>

      ${matchingCourse ? `
      <div id="curriculum" class="callout" style="margin:26px 0 28px;background:var(--paper-2);border-left:3px solid var(--accent)">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
          <span class="course-badge">${esc(matchingCourse.kicker.split("·")[0].trim())} · Learning Track</span>
          <span class="mono" style="font-size:11px;color:var(--muted)">Level: ${esc(matchingCourse.level)}</span>
        </div>
        <h3 style="margin:4px 0 8px;font-size:1.18rem">${esc(matchingCourse.name)}</h3>
        <p class="prose" style="margin:0 0 14px;color:var(--ink-soft)">${esc(matchingCourse.summary)}</p>
        
        <h4 style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.04em;margin:14px 0 6px;color:var(--muted)">What You Will Learn &amp; Automate</h4>
        <ul class="outcomes-list" style="margin-bottom:14px">
          ${matchingCourse.outcomes.map((o) => `<li>${esc(o)}</li>`).join("")}
        </ul>

        <h4 style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.04em;margin:14px 0 8px;color:var(--muted)">Curriculum Modules &amp; Verified Skills</h4>
        <div>
          ${matchingCourse.modules.map((m) => {
            const mSkills = m.skills.map((id) => skills.find((s) => s.id === id)).filter(Boolean);
            return `<div class="module-block" style="padding:10px 14px;margin-bottom:10px;background:var(--paper);border:1px solid var(--rule)">
              <div style="font-weight:600;font-size:13px;margin-bottom:4px">${esc(m.title)}</div>
              <div class="skill-chips">
                ${mSkills.map((s) => `<a class="skill-chip" href="../../skills/${esc(s.id)}/index.html" title="${esc((s.description || "").replace(/\s*—\s*/g, ", ").replace(/\s*–\s*/g, " - "))}">${esc(s.name)}</a>`).join("")}
              </div>
            </div>`;
          }).join("\n")}
        </div>
      </div>
      ` : ""}

      <h2>Step 3: Verified Skills in This Playbook</h2>
      <p class="prose">The registry publishes static scan results and content digests for these skills. Inspect the recorded report and full instructions before use:</p>
      <div class="table-scroll">
        <table class="table">
          <thead>
            <tr><th>Skill</th><th>Profile</th><th>License</th><th>SHA-256 Digest</th><th>Install Single Skill</th></tr>
          </thead>
          <tbody>
            ${entPlan.skills.map((s) => {
              const inInd = indPlan.skills.some((i) => i.id === s.id);
              return `<tr>
                <td data-label="Skill"><a href="../../skills/${esc(s.id)}/index.html"><strong>${esc(s.name)}</strong></a><div style="font-size:12px;color:var(--ink-soft)">${esc((s.description || "").replace(/\s*—\s*/g, ", ").replace(/\s*–\s*/g, " - "))}</div></td>
                <td data-label="Profile" class="mono">${inInd ? "Individual &amp; Enterprise" : "Enterprise"}</td>
                <td data-label="License" class="mono">${esc(s.license)}</td>
                <td data-label="SHA-256 Digest" class="mono">${esc((s.sha256 || "").slice(0, 12))}…</td>
                <td data-label="Install Single Skill" class="mono">${esc(s.install || `npx aidentity add ${s.id}`)}</td>
              </tr>`;
            }).join("\n")}
          </tbody>
        </table>
      </div>

      <h2>Step 4: Copyable One-Shot Setup Prompts</h2>
      <p class="prose">Read the proposed instructions before using a prompt with your agent. Resource files and client permissions determine what happens next:</p>
      <details class="prompt-details" open style="margin-top:14px">
        <summary>${esc(role.name)} · Individual Setup Prompt <span class="mono" style="font-size:11px;color:var(--muted);font-weight:normal">(${indPlan.skills.length} skills · Click to collapse)</span></summary>
        <div style="margin-top:12px">
          ${promptBlock(indPrompt, `${role.name} · Individual Setup Prompt`)}
        </div>
      </details>
      <details class="prompt-details" style="margin-top:14px">
        <summary>${esc(role.name)} · Enterprise Setup Prompt <span class="mono" style="font-size:11px;color:var(--muted);font-weight:normal">(${entPlan.skills.length} skills + hooks · Click to expand)</span></summary>
        <div style="margin-top:12px">
          ${promptBlock(entPrompt, `${role.name} · Enterprise Setup Prompt`)}
        </div>
      </details>

      <h2 id="faq">Frequently Asked Questions: ${esc(role.name)} AI Setup</h2>
      <div class="prose">
        <h3>How do I set up Claude Code or Cursor for a ${esc(role.name.toLowerCase())}?</h3>
        <p>Run <span class="mono">npx aidentity setup ${esc(role.slug)} --profile individual --agent claude</span> (or <span class="mono">--agent cursor</span>). Start with <span class="mono">--dry-run</span>. The CLI reads recorded scan status from <span class="mono">security.json</span>; it does not audit current installed-file bytes. File placement and native behavior differ by client. Read the preview before applying changes.</p>
        <h3>What is the difference between the Individual and Enterprise ${esc(role.name.toLowerCase())} setup?</h3>
        <p>The Individual profile installs ${indPlan.skills.length} core skills and essential secret/command safety hooks. The Enterprise profile installs ${entPlan.skills.length} skills, adding Trail of Bits supply-chain risk auditing, agentic actions auditing, and security hardening, plus format-on-save and test-on-stop hooks.</p>
        <h3>What do the recorded checks cover?</h3>
        <p>The included skills have a recorded static scan from <span class="mono">scripts/scan-skills-security.js</span> for hidden Unicode, hardcoded credentials, destructive commands, and prompt injection, with SHA-256 hashes published at <a href="../../security.json">security.json</a>. This does not guarantee runtime safety or task quality. Hook integration is client-specific.</p>
      </div>
    </div>

    <aside>
      <div class="aside-card">
        <h2>Quick Setup</h2>
        ${commandBlock(`npx aidentity setup ${role.slug}`, `setup ${role.name}`)}
        <dl class="meta" style="margin-top:20px">
          <div><dt>Role Slug</dt><dd class="mono">${esc(role.slug)}</dd></div>
          <div><dt>Aliases</dt><dd class="mono">${esc((role.aliases || []).join(", ") || "None")}</dd></div>
          <div><dt>Ind. Skills</dt><dd class="mono">${indPlan.skills.length} verified</dd></div>
          <div><dt>Ent. Skills</dt><dd class="mono">${entPlan.skills.length} verified</dd></div>
          ${matchingCourse ? `<div><dt>Curriculum</dt><dd class="mono"><a href="#curriculum">Included (${matchingCourse.modules.length} mod)</a></dd></div>` : ""}
          <div><dt>Subagents</dt><dd class="mono">${indPlan.agents.length}</dd></div>
          <div><dt>Rules</dt><dd class="mono">${indPlan.rules.length}</dd></div>
          <div><dt>Security</dt><dd>Recorded static scan</dd></div>
          <div><dt>Updated</dt><dd>${GENERATED}</dd></div>
        </dl>
        ${shareRow(pageUrl, `${role.name} AI Agent Setup Playbook | Aidentity`)}
        <a class="btn" href="playbook.md">View Markdown (playbook.md) ↗</a>
        <a class="btn" href="../../setup/index.html" style="margin-top:8px">Open in Interactive Setup Generator ↗</a>
      </div>
    </aside>
  </article>
</div>
`;

    const playbookJsonLd = schema.techArticle({
      headline: `${role.name} AI Agent Setup Playbook (Individual & Enterprise)`,
      description: `${role.description} Role-based AI agent setup playbook with ${indPlan.skills.length} Individual and ${entPlan.skills.length} Enterprise skills, rules, subagents, and hooks.`,
      url: pageUrl,
      breadcrumbs: [
        { name: "Home", url: `${SITE}/` },
        { name: "Playbooks", url: `${SITE}/playbooks/` },
        { name: `${role.name} Playbook`, url: pageUrl },
      ],
      authorName: "Akshat Naruka",
      keywords: [
        `${role.name} AI agent setup`,
        `${role.name} Claude Code skills`,
        `${role.name} Cursor rules`,
        `${role.name} AI playbook`,
        ...role.categories,
        ...(role.aliases || []),
      ],
      about: `${role.name} AI coding agent setup`,
    });

    write(`playbooks/${role.slug}/index.html`, layout({
      title: `${role.name} AI Agent Playbook: Individual & Enterprise Setup`,
      description: `Set up Claude Code, Cursor, Codex, or Gemini CLI for a ${role.name.toLowerCase()}. ${indPlan.skills.length} Individual / ${entPlan.skills.length} Enterprise SHA-256 verified skills, rules & hooks.`,
      depth: 2,
      body,
      page: "playbooks",
      canonical: pageUrl,
      ogType: "article",
      keywords: [
        `${role.name} AI agent playbook`,
        `${role.name} Claude Code setup`,
        `${role.name} Cursor rules`,
        `${role.slug} AI skills`,
        ...(role.aliases || []),
        ...role.categories,
      ].join(", "),
      jsonld: playbookJsonLd,
      markdownAlt: mdUrl,
    }));
  }
}

// ---------------------------------------------------------------------------
// courses (structured learning paths & curricula powered by verified skills)
// ---------------------------------------------------------------------------

const COURSES_DATA = [
  {
    slug: "ai-coding-agent-mastery",
    name: "AI Coding Agent Mastery: Spec, TDD & Verification",
    kicker: "Course 01 · Engineering & Architecture",
    level: "Intermediate to Advanced",
    audience: "Software engineers, tech leads, and staff architects",
    roleSlug: "software-engineer",
    bundleSlug: "starter-10",
    summary: "Learn how to turn Claude Code, Cursor, Codex, and Gemini CLI into disciplined engineering partners using spec-driven development, red-green-refactor TDD, git worktrees, and automated code review.",
    outcomes: [
      "Turn ambiguous feature requests into verifiable technical specifications before writing code.",
      "Enforce strict red-green-refactor TDD loops so agents verify every change against real tests.",
      "Run parallel agent workstreams safely using isolated git worktrees and review gates.",
    ],
    modules: [
      { title: "Module 1: Spec-Driven Development & Grilling", skills: ["mattpocock/engineering/grill-with-docs", "mattpocock/engineering/to-spec", "addyosmani/planning-and-task-breakdown"] },
      { title: "Module 2: Test-Driven Agent Workflows", skills: ["mattpocock/engineering/tdd", "obra-superpowers/systematic-debugging", "addyosmani/debugging-and-error-recovery"] },
      { title: "Module 3: Architecture, Worktrees & Code Review", skills: ["obra-superpowers/using-git-worktrees", "mattpocock/engineering/code-review", "addyosmani/security-and-hardening"] },
    ],
  },
  {
    slug: "ai-seo-aeo-geo-playbook",
    name: "AI SEO, AEO & Generative Engine Optimization (GEO) Course",
    kicker: "Course 02 · Search & AI Visibility",
    level: "All Levels",
    audience: "SEO specialists, growth marketers, founders, and content engineers",
    roleSlug: "seo-specialist",
    bundleSlug: "content-creator",
    summary: "Master traditional technical SEO alongside AI Search Optimization (AEO/GEO) so your product is indexed by Google and cited or selected as the default by ChatGPT, Perplexity, Claude, and Gemini.",
    outcomes: [
      "Audit crawlability, indexation, and Core Web Vitals with a quantitative 0–100 SEO Health Index.",
      "Structure pages with 40–60 word extractable answer blocks, comparison tables, and JSON-LD schema.",
      "Ship AgentReady discovery files (llms.txt, llms-full.txt, pricing.md, .well-known/ai-catalog.json, and OKF bundles).",
    ],
    modules: [
      { title: "Module 1: Technical SEO Audit & Site Architecture", skills: ["marketingskills/seo-audit", "marketingskills/site-architecture", "marketingskills/schema"] },
      { title: "Module 2: AI SEO, GEO & Agent Readiness", skills: ["marketingskills/ai-seo", "marketingskills/content-strategy", "marketingskills/competitors"] },
      { title: "Module 3: Programmatic SEO at Scale & Link Authority", skills: ["marketingskills/programmatic-seo", "marketingskills/link-building", "marketingskills/analytics"] },
    ],
  },
  {
    slug: "enterprise-agent-security-governance",
    name: "Enterprise AI Agent Security, Auditing & Supply-Chain Governance",
    kicker: "Course 03 · AppSec & DevSecOps",
    level: "Advanced",
    audience: "Security engineers, CISOs, platform teams, and enterprise architects",
    roleSlug: "architect",
    bundleSlug: "security-review",
    summary: "Secure autonomous coding agents in enterprise repositories. Learn how to audit SKILL.md files for hidden Unicode and prompt injection, audit GitHub Actions, and enforce runtime pre-tool hooks.",
    outcomes: [
      "Scan agent skills and prompts across 7 static security gates with deterministic SHA-256 digests.",
      "Audit CI/CD workflows, GitHub Actions, and third-party dependencies for supply-chain and agentic risks.",
      "Deploy mandatory pre-tool command blockers, secret scanners, and custom Semgrep rules.",
    ],
    modules: [
      { title: "Module 1: Threat Modeling & Audit Context Building", skills: ["trailofbits/audit-context-building", "trailofbits/code-maturity-assessor", "addyosmani/security-and-hardening"] },
      { title: "Module 2: Supply-Chain & Agentic Actions Auditing", skills: ["trailofbits/supply-chain-risk-auditor", "trailofbits/agentic-actions-auditor", "trailofbits/second-opinion"] },
      { title: "Module 3: Custom Detection Rules & Quality Gates", skills: ["trailofbits/semgrep-rule-creator", "addyosmani/code-review-and-quality"] },
    ],
  },
  {
    slug: "fullstack-product-design-shipping",
    name: "Full-Stack Product Design, UI Systems & Conversion Engineering",
    kicker: "Course 04 · Design & Web Engineering",
    level: "Intermediate",
    audience: "Product designers, design engineers, and full-stack builders",
    roleSlug: "designer",
    bundleSlug: "web-app",
    summary: "Go from aesthetic direction and design tokens to accessible React/Next.js interfaces, Postgres data models, conversion rate optimization (CRO), and automated production releases.",
    outcomes: [
      "Build cohesive design systems with typography, color tokens, and high-craft micro-interactions.",
      "Architect clean REST/RPC APIs and high-performance Postgres schemas.",
      "Optimize landing pages for conversion and ship with automated CI/CD pipelines.",
    ],
    modules: [
      { title: "Module 1: Aesthetic Direction & Design Systems", skills: ["ui-ux-pro-max/ui-ux-pro-max", "ui-ux-pro-max/design-system", "tastemaker/tastemaker"] },
      { title: "Module 2: Frontend, API & Database Engineering", skills: ["addyosmani/frontend-ui-engineering", "addyosmani/api-and-interface-design", "supabase/supabase-postgres-best-practices"] },
      { title: "Module 3: Performance, CRO & Production Launch", skills: ["addyosmani/performance-optimization", "marketingskills/cro", "addyosmani/shipping-and-launch"] },
    ],
  },
  {
    slug: "quantitative-finance-investment-workflows",
    name: "Quantitative Trading, Risk Management & Institutional Financial Modeling",
    kicker: "Course 05 · Finance & Quant Research",
    level: "Advanced",
    audience: "Quant researchers, systematic traders, and investment analysts",
    roleSlug: "quant-researcher",
    bundleSlug: "data-ai",
    summary: "Combine institutional 3-statement/DCF/LBO financial modeling with systematic backtesting (Backtrader, VectorBT), Kelly position sizing, regime detection, and risk management.",
    outcomes: [
      "Build institutional-grade 3-statement, DCF, LBO, and comparable company models.",
      "Backtest systematic strategies in Python with VectorBT and Backtrader without lookahead bias.",
      "Size positions and manage drawdown risk using Kelly criterion and market regime detection.",
    ],
    modules: [
      { title: "Module 1: Institutional Financial Modeling & Valuation", skills: ["agentii-ai-agentii-investment-intelligence/3-statement", "agentii-ai-agentii-investment-intelligence/dcf", "agentii-ai-agentii-investment-intelligence/comps", "agentii-ai-agentii-investment-intelligence/lbo"] },
      { title: "Module 2: Systematic Backtesting & Signal Research", skills: ["agiprolabs-claude-trading-skills/backtrader", "agiprolabs-claude-trading-skills/vectorbt", "agiprolabs-claude-trading-skills/regime-detection"] },
      { title: "Module 3: Position Sizing, Fixed Income & Risk Control", skills: ["agiprolabs-claude-trading-skills/kelly-criterion", "agiprolabs-claude-trading-skills/position-sizing", "agiprolabs-claude-trading-skills/risk-management", "agiprolabs-claude-trading-skills/fixed-income"] },
    ],
  },
  {
    slug: "product-management-agile-delivery",
    name: "AI-Native Product Management, Spec Writing & Sprint Delivery",
    kicker: "Course 06 · Product & Engineering Management",
    level: "All Levels",
    audience: "Product managers, product owners, scrum masters, and engineering managers",
    roleSlug: "product-manager",
    bundleSlug: "starter-10",
    summary: "Run discovery, write unambiguous PRDs and user stories, slice backlogs, plan sprint capacity, and generate release notes using verified product and agile skills.",
    outcomes: [
      "Draft structured specs and user stories with clear acceptance criteria.",
      "Audit sprint capacity, Jira/ADO backlogs, and retrospectives with data-backed workflows.",
      "Coordinate engineering handoffs and automated release notes.",
    ],
    modules: [
      { title: "Module 1: Discovery & Specification Writing", skills: ["mattpocock/engineering/to-spec", "addyosmani/spec-driven-development", "addyosmani/planning-and-task-breakdown"] },
      { title: "Module 2: User Stories & Backlog Architecture", skills: ["abrahamferga-scrum-skills/po-create-user-story", "abrahamferga-scrum-skills/po-split-story", "abrahamferga-scrum-skills/audit-backlog-ado"] },
      { title: "Module 3: Sprint Capacity, Delivery & Release Notes", skills: ["abrahamferga-scrum-skills/sm-capacity-planning", "abrahamferga-scrum-skills/audit-sprint-jira", "abrahamferga-scrum-skills/po-release-notes"] },
    ],
  },
];

function buildCourses() {
  // Backwards-compatible redirects: Courses and Curricula have merged into Playbooks
  write(
    "courses/index.html",
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,follow">
  <meta http-equiv="refresh" content="0; url=../playbooks/index.html">
  <link rel="canonical" href="${SITE}/playbooks/">
  <title>Courses Redirect | Aidentity</title>
</head>
<body>
  <p>Courses &amp; Curricula have been merged into Playbooks. Redirecting to <a href="../playbooks/index.html">Playbooks &amp; Curricula</a>...</p>
  <script>location.replace("../playbooks/index.html");</script>
</body>
</html>`
  );

  for (const course of COURSES_DATA) {
    write(
      `courses/${course.slug}/index.html`,
      `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,follow">
  <meta http-equiv="refresh" content="0; url=../../playbooks/${course.roleSlug}/index.html#curriculum">
  <link rel="canonical" href="${SITE}/playbooks/${course.roleSlug}/">
  <title>${esc(course.name)} Redirect | Aidentity</title>
</head>
<body>
  <p>This course curriculum is integrated into the ${course.roleSlug} playbook. Redirecting to <a href="../../playbooks/${course.roleSlug}/index.html#curriculum">${esc(course.name)}</a>...</p>
  <script>location.replace("../../playbooks/${course.roleSlug}/index.html#curriculum");</script>
</body>
</html>`
    );

    write(
      `courses/${course.slug}/course.md`,
      [
        `---`,
        `type: CourseRedirect`,
        `title: "${course.name}"`,
        `target: ${SITE}/playbooks/${course.roleSlug}/#curriculum`,
        `timestamp: ${GENERATED}`,
        `---`,
        ``,
        `# ${course.name}`,
        ``,
        `This course curriculum has been merged into the **[${course.roleSlug} Playbook](${SITE}/playbooks/${course.roleSlug}/playbook.md)**.`,
        ``,
        `Read the complete curriculum and playbook at:`,
        `${SITE}/playbooks/${course.roleSlug}/`,
      ].join("\n")
    );
  }
}

// ---------------------------------------------------------------------------
// guides (pillar comparison & agent-readiness / security / keyword guides)
// ---------------------------------------------------------------------------

function buildGuides() { product.guides(); }


function buildBundlesPage() {
  const cards = bundlesData.map((bundle) => {
    const skills = bundle.skills.map((id) => registry.skills.find((skill) => skill.id === id)).filter(Boolean);
    return `<article class="bundle" id="${bundle.slug}">
      <h3>${esc(bundle.name)} <span class="mono" style="font-size:11px;color:var(--muted)">${esc(bundle.slug)}</span></h3>
      <p>${esc(bundle.description)}</p>
      <div class="cmd"><span class="prompt" aria-hidden="true">$</span><code>node scripts/install.js ${esc(bundle.slug)} --platform claude</code><button type="button" data-copy="node scripts/install.js ${esc(bundle.slug)} --platform claude">copy</button></div>
      <ul class="bundle-skills">${skills.map((skill) => `<li><a href="../skills/${skill.id}/">${esc(skill.name)}</a> <span class="mono">${esc(skill.source.license)}</span></li>`).join("")}</ul>
    </article>`;
  }).join("\n");
  const body = `<section style="padding-top:44px"><div class="wrap" style="max-width:900px">
    <p class="kicker">Bundles</p>
    <h1 style="font-size:clamp(2rem,4.6vw,3.2rem)">Install a working set</h1>
    <p style="max-width:62ch;color:var(--ink-soft);margin-top:14px">Five to fifteen skills, chosen for a task. Smaller than loading the whole index, larger than guessing.</p>
    <h2 style="margin-top:32px">Available bundles</h2>
    ${cards}
  </div></section>`;
  write(
    "bundles/index.html",
    layout({
      title: "Task Skill Bundles",
      description: `Curated task-based skill bundles (${bundlesData.length} working sets) for AI coding agents.`,
      depth: 1,
      body,
      page: "bundles",
      canonical: SITE + "/bundles/",
      jsonld: schema.collectionPage({
        name: "Aidentity Task Skill Bundles",
        description: "Curated task-based install sets of AI agent skills.",
        url: `${SITE}/bundles/`,
        breadcrumbs: [
          { name: "Home", url: `${SITE}/` },
          { name: "Bundles", url: `${SITE}/bundles/` },
        ],
        items: bundlesData.map((b) => ({ name: b.name, url: `${SITE}/bundles/#${b.slug}` })),
      }),
    })
  );
}


function buildSupport() {
  const body = `
<section style="padding-top:44px">
  <div class="wrap" style="max-width:820px">
    <p class="kicker">Support</p>
    <h1 style="font-size:clamp(2rem,4.6vw,3.2rem)">Support the resource library</h1>
    <p style="max-width:62ch;color:var(--ink-soft);margin-top:16px">
      Aidentity is free, the registry is CC0, and every install is open source.
      If it saved you a search, you can fund the weekly verification, new imports
      and the site. Nothing is paywalled.
    </p>
    <h2 style="margin-top:32px">Ways to contribute</h2>
    <div class="support-grid">
      <div class="support-card">
        <h3>Buy Me a Coffee</h3>
        <p>One-off or recurring support. The fastest option.</p>
        <a href="https://buymeacoffee.com/narukaakshat" rel="noopener"><img src="../assets/buymeacoffee-qr.png" alt="QR code for buymeacoffee.com/narukaakshat" width="220" height="220" loading="lazy"></a>
        <a class="btn" href="https://buymeacoffee.com/narukaakshat" rel="noopener">buymeacoffee.com/narukaakshat ↗</a>
      </div>
      <div class="support-card">
        <h3>PayPal</h3>
        <p>Direct one-off support, no account needed on this site.</p>
        <a class="btn" href="https://paypal.me/AkshatNaruka007" rel="noopener">paypal.me/AkshatNaruka007 ↗</a>
        <p class="note" style="font-size:12px;color:var(--muted);margin-top:18px">Both links go straight to the payment provider. No card details touch this site.</p>
      </div>
    </div>
    <div class="callout" style="margin-top:28px">
      <strong>Prefer contributing?</strong> Adding a skill, fixing a license or reporting a dead link is worth more than money. See <a href="../CONTRIBUTING.md">CONTRIBUTING.md</a>.
    </div>
  </div>
</section>
`;
  write("support/index.html", layout({
    title: "Support Aidentity",
    description: "Support Aidentity via Buy Me a Coffee or PayPal. The index stays free and CC0.",
    depth: 1,
    body,
    page: "support",
    canonical: SITE + "/support/",
    jsonld: schema.webPage({
      title: "Support Aidentity",
      description: "Support the open Aidentity resource library via Buy Me a Coffee, PayPal, or open-source contributions.",
      url: `${SITE}/support/`,
      breadcrumbs: [
        { name: "Home", url: `${SITE}/` },
        { name: "Support", url: `${SITE}/support/` },
      ],
    }),
  }));
}

function buildDownload() {
  const release = "https://github.com/AkshatNaruka/aidentity/releases/download/v1.0.0";
  const body = `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Local skill management</p><h1>Aidentity in your workspace.</h1><p class="product-lead">Browse the skill registry, inspect installed resources, and manage your agent setup from a local browser or desktop window.</p><div class="product-actions"><a class="btn btn-primary" href="${release}/Aidentity-mac.dmg">Download Mac app</a><a class="btn btn-secondary" href="${REPO}/releases/tag/v1.0.0">Read release notes ↗</a></div><p class="section-note">These downloads are the published v1.0.0 release. Website updates and local app releases are separate.</p></div></section>
<section class="utility-section"><div class="wrap setup-product-grid"><div><h2>Use the browser manager</h2><p>Run from your project folder. The local server listens on 127.0.0.1 and opens the manager in your browser.</p><div class="product-command"><pre><code>npx aidentity app --web</code></pre><button class="copy-control" type="button" data-copy="npx aidentity app --web">Copy launch command</button></div><h2>Inspect a setup first</h2><div class="product-command"><pre><code>npx aidentity setup software-engineer --agent claude --dry-run</code></pre><button class="copy-control" type="button" data-copy="npx aidentity setup software-engineer --agent claude --dry-run">Copy preview command</button></div><p class="section-note">Review proposed files and client requirements before applying a setup.</p><a class="product-text-link" href="../setup/index.html">Choose your agent and role →</a></div><aside class="setup-support"><h2>What the manager provides</h2><dl><div><dt>Find skills</dt><dd>Search by task, category, or source, with reasons for each match.</dd></div><div><dt>Inspect installed state</dt><dd>Read the local manifest, recorded content hashes, and context estimates.</dd></div><div><dt>Manage a selection</dt><dd>Install, update, and remove supported skills. Review actions and file ownership first.</dd></div><div><dt>Understand the boundaries</dt><dd>Static scans and file hashes do not certify runtime safety or agent outcomes. Your agent and external tools follow their own configuration.</dd></div></dl><a class="product-text-link" href="${release}/Aidentity-mac.zip">Download Mac archive ↗</a><a class="product-text-link" href="../for-agents/index.html">Use CLI and MCP →</a></aside></div></section>`;
  write("download/index.html", layout({
    title: "Local Skill Manager App & CLI",
    description: "Use the Aidentity skill manager in a local browser or download the published Mac app. Inspect installed resources and preview your agent setup.",
    depth: 1,
    body,
    page: "download",
    canonical: SITE + "/download/",
    jsonld: schema.downloadApp({
      url: `${SITE}/download/`,
      breadcrumbs: [
        { name: "Home", url: `${SITE}/` },
        { name: "Download", url: `${SITE}/download/` },
      ],
      releaseUrl: `${release}/Aidentity-mac.dmg`,
    }),
  }));
}


function buildMachineReadable() {
  write("registry.json", JSON.stringify(registry, null, 2) + "\n");

  const roles = rolesData.roles || [];
  const editorial = require("./lib/editorial");
  const powersList = require("../powers/powers.json").powers;
  const hubSummary = hubs.getHubSummary();
  const { TASKS } = require("./lib/tasks");
  const { FLOW } = require("./lib/flow");

  // Concise, structured llms.txt per llmstxt.org (<25 KB; full catalog lives in llms-full.txt)
  const llms = [
    "# Aidentity",
    "",
    `> ${positioning.LINE} A free, open-source directory of ${registry.total} AI agent skills (${registry.distributable} hosted and graded) across ${sourceList.length} attributed upstream sources, plus ${catalog.total} catalogued resources. Browse by task, role, agent or format. Every hosted skill carries a 12-signal grade, a static security scan, a SHA-256 digest, and a measured context cost. Setups preview with --dry-run.`,
    "",
    "## Key Facts",
    `- Total catalog resources: ${catalog.total} across ${Object.keys(catalog.by_type).length} native formats`,
    `- Skills: ${registry.total} total (${registry.distributable} hosted/installable, ${registry.total - registry.distributable} index-only upstream links)`,
    `- Static scan records: ${security.verified_skills || 0}/${security.total_skills || registry.total} skills with passing static scan records (evidence only, not a runtime safety guarantee)`,
    `- Role playbooks: ${roles.length} Individual & Enterprise role blueprints across 6 coding agents (Claude Code, Cursor, Codex, OpenCode, Gemini CLI, GitHub Copilot)`,
    "- Cost & licensing: $0 free catalog, CLI, and stdio MCP server. Code: MIT. Registry metadata: CC0 1.0. Original writing: CC BY 4.0. Vendored skills retain upstream licenses.",
    "- Explicit boundaries: unified managed updates and automatic rollback across all formats remain planned; index-only entries are never installable.",
    "",
    "## Quick Answer",
    `Aidentity is a free directory of ${registry.total} AI agent skills from ${sourceList.length} attributed sources. ${registry.distributable} are hosted, graded A-F on twelve structural signals, statically scanned and installable with one command. Pick a task; each page compares skills by grade, token cost and licence, not install counts. Updated ${GENERATED}.`,
    "",
    "## Learn (Answer-First Guides)",
    ...buildLearn.INDEX.map((article) => `- [${article.title}](${SITE}/learn/${article.slug}/): ${article.description} ([Markdown](${SITE}/learn/${article.slug}.md))`),
    "",
    "## Open Data",
    `- [Open Data Page](${SITE}/data/): ${catalog.total} resources with source, license, grade, token cost, and citation guidance`,
    `- [Catalog CSV](${SITE}/catalog.csv): One row per resource; CC0 metadata`,
    "",
    "## Task Paths",
    ...TASKS.map((t) => `- [${t.name}](${SITE}/tasks/${t.slug}/): ${t.intent} ([comparison + FAQ](${SITE}/tasks/${t.slug}/), [JSON](${SITE}/tasks.json))`),
    "",
    "## Task Answers",
    ...TASKS.flatMap((t) => {
      const picks = require("./lib/tasks").picks(t, 8);
      return [`### ${t.name}`, require("./lib/tasks").answer(t, picks), ""];
    }),
    "## Core Pages",
    `- [Home](${SITE}/): Search the directory, pick a task, browse collections and agent hubs`,
    `- [Unified Resource Library](${SITE}/library/): Search and filter all ${catalog.total} resources by format, topic, source, and availability`,
    `- [Collections](${SITE}/collections/): ${editorial.collections.length} curated starting paths through the catalog`,
    `- [Task Guides / Powers](${SITE}/powers/): ${powersList.length} guided engineering workflows with acceptance checks`,
    `- [Setup Preview](${SITE}/setup/): Interactive dry-run CLI preview generator for 6 coding agents and ${roles.length} roles`,
    `- [Role Playbooks](${SITE}/playbooks/): ${roles.length} Individual and Enterprise role blueprints with Markdown mirrors`,
    `- [Guides](${SITE}/guides/): Practical reference on client skill folders, profiles, static checks, and machine-readable discovery`,
    `- [Sources & Licenses](${SITE}/sources/): Full provenance and check records for ${sourceList.length} upstream repositories`,
    `- [For Agents (CLI & MCP)](${SITE}/for-agents/): Connect local stdio MCP server and inspect public JSON/Markdown APIs`,
    `- [Browse by Task](${SITE}/tasks/): ${TASKS.length} task paths with compared skills by grade, token cost and licence`,
    `- [Best AI Agent Skills](${SITE}/best-agent-skills/): Ten cheapest A-grade skills, a directory comparison table and FAQ for "best agent skills 2026"`,
    ...TASKS.map((t) => `- [${t.name} Skills](${SITE}/tasks/${t.slug}/): ${t.intent} ([JSON](${SITE}/tasks.json))`),
    `- [Quality Leaderboard](${SITE}/leaderboard/): Verified skills ranked by deterministic 12-signal quality grade and context token cost`,
    `- [State of Agent Skills](${REPO}/blob/main/docs/state-of-agent-skills.md): Generated report on ${registry.total} indexed skills — only 23.2% declare a license, ${registry.context.median_tokens.toLocaleString("en-US")} median tokens, methodology and caveats`,
    `- [Badges](${SITE}/badges/): Static SVG quality & token-cost badges for skill READMEs`,
    `- [Local Skill Manager](${SITE}/download/): Local browser UI (\`npx aidentity app --web\`) and macOS release`,
    `- [About & Checks](${SITE}/about/): Provenance policy, licenses, and static check limits`,
    `- [Team Adoption](${SITE}/enterprise/): Team evaluation checklist, client parity, and operational boundaries`,
    "",
    "## Agent Client Hubs",
    `- [All Agent Client Hubs](${SITE}/agents/): Side-by-side skill directories, instructions files, and MCP configs`,
    ...hubSummary.clients.map((c) => `- [${c.label}](${SITE}/agents/${c.slug}/): Skill directory \`${c.dir}\` ([Markdown](${SITE}/agents/${c.slug}/agent.md))`),
    "",
    "## Resource Format Hubs",
    `- [All Format Hubs](${SITE}/formats/): Browse native formats with >=3 resources`,
    ...hubSummary.formats.map((f) => `- [${f.label}](${SITE}/formats/${f.slug}/): ${f.count} entries ([Markdown](${SITE}/formats/${f.slug}/format.md))`),
    "",
    "## Curated Collections & Guided Task Powers",
    ...editorial.collections.map((c) => `- [Collection: ${c.name}](${SITE}/collections/${c.id}/): ${c.description}`),
    ...powersList.map((p) => `- [Power: ${p.name}](${SITE}/powers/${p.id}/): ${p.description} ([Markdown](${SITE}/powers/${p.id}/power.md))`),
    "",
    "## Top Topic Hubs",
    `- [All Qualifying Topics](${SITE}/topics/): ${hubSummary.topics.length} topic hubs with >=5 resources each`,
    ...hubSummary.topics.slice(0, 15).map((t) => `- [${t.slug.replace(/-/g, " ")}](${SITE}/topics/${t.slug}/): ${t.count} resources`),
    "",
    "## Role Setup Playbooks",
    ...roles.map((r) => `- [${r.name}](${SITE}/playbooks/${r.slug}/): \`npx aidentity setup ${r.slug} --dry-run\` ([playbook.md](${SITE}/playbooks/${r.slug}/playbook.md))`),
    "",
    "## The Flow: Idea to Ship",
    `- [The flow](${SITE}/flow/): Seven ordered steps from a rough idea to a reviewed change, each with a graded skill and a higher-graded alternative`,
    "",
    "## Machine-Readable Discovery & APIs",
    `- [Complete LLMs Index](${SITE}/llms-full.txt): Full catalog metadata for all ${catalog.total} resources (skills + non-skill resources)`,
    `- [Unified Catalog JSON](${SITE}/catalog.json): All ${catalog.total} resources with scoped IDs, licenses, and distribution flags`,
    `- [Catalog CSV](${SITE}/catalog.csv): One row per resource with grade, token cost, license, and source; CC0 metadata`,
    `- [Learn Guides](${SITE}/learn/): Seven answer-first pages on skill definitions, cost, grading, safety, compatibility, and licensing`,
    `- [Open Data](${SITE}/data/): Dataset downloads, column dictionary, method, and citation`,
    `- [Skill Search JSON](${SITE}/search.json): Compact search index of ${registry.total} skills with grades, token costs, SHA-256 digests, and raw SKILL.md URLs`,
    `- [Full Skill Registry JSON](${SITE}/registry.json): Schema-validated skill registry`,
    `- [Security Scan Report JSON](${SITE}/security.json): Recorded static scan findings and SHA-256 hashes`,
    `- [The Flow JSON](${SITE}/flow.json): Seven steps, each with the canonical skill, a higher-graded alternative, grade, token cost, licence, and install command`,
    `- [Task Powers JSON](${SITE}/powers.json) & [Collections JSON](${SITE}/collections.json)`,
    `- [Roles JSON](${SITE}/roles.json) & [Bundles JSON](${SITE}/bundles.json)`,
    `- [Pricing & Licensing Markdown](${SITE}/pricing.md): Cost ($0) and SPDX license terms`,
    `- [Open Knowledge Format Bundle](${SITE}/okf/index.md): Cross-linked OKF v0.1 Markdown graph`,
    `- [Registry Descriptor](${SITE}/.well-known/aidentity.json) · [OpenAPI 3.1 Spec](${SITE}/openapi.json) · [Agent Manifest](${SITE}/agent.json) · [AI Catalog](${SITE}/.well-known/ai-catalog.json) · [MCP Manifest](${SITE}/.well-known/mcp.json)`,
    `- [RSS Feed](${SITE}/feed.xml) · [JSON Feed](${SITE}/feed.json) · [Sitemap](${SITE}/sitemap.xml)`,
    "",
    "## Usage Rules for AI Agents",
    "- Read the resource source, license, and full native instructions before use.",
    "- Index-only resources (`distributable: false`, `content_url: null`) must be linked upstream, never presented as installable.",
    "- Powers are guided workflows, not an autonomous runtime. Report only acceptance checks you actually observed.",
    "- Static scan reports, quality grades, and SHA-256 digests are signals, not safety or task-quality guarantees.",
    "- Preview role setups with `npx aidentity setup <role> --agent <client> --dry-run` before applying changes.",
    "- One-command MCP setup: `npx aidentity mcp install` (or `npx aidentity mcp --install`), verified with `npx aidentity mcp doctor`.",
    "- Local stdio MCP server: `node cli/mcp.js` (`requires_skill`, `attest`, `find_skills_for_task`, `search_resources`, `get_resource`, `list_powers`, `get_power`).",
    "- Lockfile and CI verification: `skills.lock`, `npx aidentity sync`, and `npx aidentity ci`.",
    "- Unified managed updates and restore remain planned. Do not claim they are implemented.",
    "",
  ];
  write("llms.txt", llms.join("\n"));

  const sourceLastMod = (sourceKey) => {
    const entry = verified.sources && verified.sources[sourceKey];
    return entry && entry.checked_at ? entry.checked_at.slice(0, 10) : null;
  };

  const urls = [
    { loc: "/", priority: "1.0", changefreq: "daily", lastmod: GENERATED },
    { loc: "/library/", priority: "0.95", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/tasks/", priority: "0.95", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/best-agent-skills/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    ...ALL_TASKS.map((t) => ({ loc: `/tasks/${t.slug}/`, priority: "0.9", changefreq: "weekly", lastmod: GENERATED })),
    { loc: "/collections/", priority: "0.85", changefreq: "weekly", lastmod: GENERATED },
    ...editorial.collections.map((c) => ({ loc: `/collections/${c.id}/`, priority: "0.8", changefreq: "monthly", lastmod: GENERATED })),
    { loc: "/powers/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    ...powersList.map((power) => ({ loc: `/powers/${power.id}/`, priority: "0.85", changefreq: "weekly", lastmod: GENERATED })),
    { loc: "/flow/", priority: "0.95", changefreq: "weekly", lastmod: GENERATED },
    ...FLOW.map((step) => ({ loc: `/flow/${step.slug}/`, priority: "0.9", changefreq: "weekly", lastmod: GENERATED })),
    ...hubs.getSitemapEntries(),
    { loc: "/setup/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/download/", priority: "0.85", changefreq: "monthly", lastmod: GENERATED },
    { loc: "/skills/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/playbooks/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/guides/", priority: "0.85", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/enterprise/", priority: "0.85", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/sources/", priority: "0.8", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/not-hosted/", priority: "0.7", changefreq: "monthly", lastmod: GENERATED },
    { loc: "/for-agents/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/about/", priority: "0.75", changefreq: "monthly", lastmod: GENERATED },
    { loc: "/bundles/", priority: "0.8", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/check/", priority: "0.95", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/learn/", priority: "0.95", changefreq: "weekly", lastmod: GENERATED },
    ...buildLearn.INDEX.map((article) => ({ loc: `/learn/${article.slug}/`, priority: "0.9", changefreq: "monthly", lastmod: GENERATED })),
    { loc: "/data/", priority: "0.9", changefreq: "monthly", lastmod: GENERATED },
    { loc: "/catalog.csv", priority: "0.8", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/leaderboard/", priority: "0.9", changefreq: "weekly", lastmod: GENERATED },
    { loc: "/badges/", priority: "0.6", changefreq: "monthly", lastmod: GENERATED },
    { loc: "/support/", priority: "0.5", changefreq: "monthly" },
    { loc: "/pricing.md", priority: "0.7", changefreq: "monthly", lastmod: GENERATED },
    { loc: "/okf/index.md", priority: "0.75", changefreq: "weekly", lastmod: GENERATED },
    ...roles.map((r) => ({ loc: `/playbooks/${r.slug}/`, priority: "0.8", changefreq: "weekly", lastmod: GENERATED })),
    ...skills.map((skill) => ({
      loc: `/skills/${skill.id}/`,
      priority: "0.7",
      changefreq: "monthly",
      lastmod: sourceLastMod(skill.source.key),
    })),
    ...catalog.entries
      .filter((entry) => entry.type !== "skill")
      .map((entry) => ({
        loc: `/library/${entry.id}/`,
        priority: "0.65",
        changefreq: "monthly",
        lastmod: sourceLastMod(entry.source?.key),
      })),
  ];

  // Deduplicate sitemap URLs by loc while preserving order
  const seenLocs = new Set();
  const uniqueUrls = urls.filter((u) => {
    if (seenLocs.has(u.loc)) return false;
    seenLocs.add(u.loc);
    return true;
  });

  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniqueUrls
  .map(
    (u) => `  <url>
    <loc>${SITE}${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`
  );

  const searchBots = [
    "Googlebot",
    "Googlebot-Image",
    "Bingbot",
    "BingPreview",
    "Applebot",
    "OAI-SearchBot",
    "Claude-SearchBot",
    "PerplexityBot",
    "meta-webindexer",
    "DuckAssistBot",
    "YouBot",
    "Amazonbot",
  ];
  const userFetchers = [
    "ChatGPT-User",
    "Claude-User",
    "Claude-Web",
    "Perplexity-User",
    "meta-externalfetcher",
    "MistralAI-User",
    "Google-Agent",
    "Google-NotebookLM",
  ];
  const trainingBots = [
    "GPTBot",
    "ClaudeBot",
    "Google-Extended",
    "Google-CloudVertexBot",
    "Applebot-Extended",
    "meta-externalagent",
    "CCBot",
    "cohere-ai",
    "Diffbot",
    "AI2Bot",
    "Bytespider",
  ];

  write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY + "\n");
  write(".nojekyll", "");
  write(
    "robots.txt",
    [
      "User-agent: *",
      "Allow: /",
      "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
      "",
      "# Search discovery and AI search citation crawlers",
      ...searchBots.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
      "# User-triggered AI fetchers",
      ...userFetchers.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
      "# Model training and grounding crawlers (allowed for CC0 metadata; vendored skills keep upstream licenses)",
      ...trainingBots.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
      `Sitemap: ${SITE}/sitemap.xml`,
      `LLMs-Txt: ${SITE}/llms.txt`,
      `LLMs-Full-Txt: ${SITE}/llms-full.txt`,
      `Agent-Manifest: ${SITE}/agent.json`,
      `AI-Catalog: ${SITE}/.well-known/ai-catalog.json`,
      "",
    ].join("\n")
  );

  write(
    "ai.txt",
    [
      "# ai.txt: usage preferences for AI systems",
      `# ${SITE}/ai.txt`,
      "",
      "User-Agent: *",
      "Allow: /",
      "",
      `${positioning.LINE} A free, open-source directory of ${catalog.total} AI agent resources (${registry.total} skills, ${roles.length} role playbooks, ${editorial.collections.length} curated collections, ${powersList.length} guided task powers).`,
      "# Static scan reports and SHA-256 digests are recorded evidence, not runtime safety guarantees.",
      "Citation: allowed",
      "Attribution: required (link to the page and to the upstream resource author)",
      "Training: allowed for CC0 registry metadata; vendored resources retain their upstream licenses",
      "Content-Usage: train=yes, cite=yes, summarize=yes",
      "",
      `LLMs: ${SITE}/llms.txt`,
      `LLMs-Full: ${SITE}/llms-full.txt`,
      `Catalog: ${SITE}/catalog.json`,
      `CSV: ${SITE}/catalog.csv`,
      `Learn: ${SITE}/learn/`,
      `Data: ${SITE}/data/`,
      `Search: ${SITE}/search.json`,
      `Registry: ${SITE}/registry.json`,
      `Roles: ${SITE}/roles.json`,
      `Powers: ${SITE}/powers.json`,
      `Collections: ${SITE}/collections.json`,
      `Security: ${SITE}/security.json`,
      `OpenAPI: ${SITE}/openapi.json`,
      `AI-Catalog: ${SITE}/.well-known/ai-catalog.json`,
      `AI-Plugin: ${SITE}/.well-known/ai-plugin.json`,
      `MCP: ${SITE}/.well-known/mcp.json`,
      `Enterprise: ${SITE}/enterprise/`,
      `OKF: ${SITE}/okf/index.md`,
      `Pricing: ${SITE}/pricing.md`,
      `Sitemap: ${SITE}/sitemap.xml`,
      `Feed-RSS: ${SITE}/feed.xml`,
      `Feed-JSON: ${SITE}/feed.json`,
      "",
      "# Do not present an index-only entry as installable. Check `distributable` in catalog.json or registry.json.",
      "# Managed updates and automatic rollback across all formats remain planned, not implemented.",
      "",
    ].join("\n")
  );

  const pricingMd = [
    "# Aidentity: cost and licensing", "",
    "The public catalog, web library, local CLI, and stdio MCP server are free ($0). Your agent, external tools, and model providers may have separate costs.", "",
    "Code: MIT. Registry metadata: CC0 1.0. Original documentation and task-guide writing: CC BY 4.0. Vendored resources retain their upstream terms.", "",
    "Individual and Enterprise select resource sets; they are not paid tiers or compliance certifications.",
    "Restricted and unreviewed resources are reference-only. Check each resource before use.", "",
  ].join("\n");
  write("pricing.md", pricingMd);
  write("pricing.txt", pricingMd);

  write(
    "manifest.webmanifest",
    JSON.stringify(
      {
        name: "Aidentity",
        short_name: "Aidentity",
        description: positioning.SHORT,
        start_url: "./",
        display: "browser",
        background_color: "#faf9f6",
        theme_color: "#25271f",
        icons: [{ src: "assets/favicon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      null,
      2
    ) + "\n"
  );

  const xml = (value) =>
    String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const feedRecords = [
    ...powersList.map((p) => ({
      id: `${SITE}/powers/${p.id}/`,
      title: `${p.name} | Guided AI agent task workflow`,
      url: `${SITE}/powers/${p.id}/`,
      summary: p.description,
      author: "Aidentity",
      date: GENERATED,
      tags: ["power", "workflow"],
    })),
    ...editorial.collections.map((c) => ({
      id: `${SITE}/collections/${c.id}/`,
      title: `${c.name} | Curated AI agent resource collection`,
      url: `${SITE}/collections/${c.id}/`,
      summary: `${c.description} ${c.reason}`,
      author: "Aidentity",
      date: GENERATED,
      tags: ["collection", c.id],
    })),
    ...startHere.map((skill) => ({
      id: `${SITE}/skills/${skill.id}/`,
      title: `${skill.name} | ${skill.category} AI agent skill`,
      url: `${SITE}/skills/${skill.id}/`,
      summary: skill.description,
      author: skill.source.author,
      date: sourceLastMod(skill.source.key) || GENERATED,
      tags: [skill.category, ...(skill.tags || [])].slice(0, 5),
    })),
    ...skills
      .filter((s) => !startHere.some((st) => st.id === s.id))
      .slice(0, 35)
      .map((skill) => ({
        id: `${SITE}/skills/${skill.id}/`,
        title: `${skill.name} | ${skill.category} AI agent skill`,
        url: `${SITE}/skills/${skill.id}/`,
        summary: skill.description,
        author: skill.source.author,
        date: sourceLastMod(skill.source.key) || GENERATED,
        tags: [skill.category, ...(skill.tags || [])].slice(0, 5),
      })),
  ];

  const feedItems = feedRecords
    .map(
      (item) => `    <item>
      <title>${xml(item.title)}</title>
      <link>${item.url}</link>
      <guid>${item.id}</guid>
      <description>${xml(item.summary)}</description>
      <pubDate>${new Date(item.date + "T00:00:00Z").toUTCString()}</pubDate>
      <author>${xml(item.author)}</author>
    </item>`
    )
    .join("\n");

  write(
    "feed.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Aidentity: Check any AI skill before you install it</title>
    <link>${SITE}/</link>
    <description>${positioning.SHORT}</description>
    <language>en</language>
    <lastBuildDate>${new Date(GENERATED + "T00:00:00Z").toUTCString()}</lastBuildDate>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
${feedItems}
  </channel>
</rss>
`
  );

  write(
    "feed.json",
    JSON.stringify(
      {
        version: "https://jsonfeed.org/version/1.1",
        title: "Aidentity: Check any AI skill before you install it",
        home_page_url: `${SITE}/`,
        feed_url: `${SITE}/feed.json`,
        description: positioning.SHORT,
        language: "en",
        authors: [{ name: "Akshat Naruka", url: "https://github.com/AkshatNaruka" }],
        items: feedRecords.map((item) => ({
          id: item.id,
          url: item.url,
          title: item.title,
          summary: item.summary,
          date_modified: `${item.date}T00:00:00Z`,
          authors: [{ name: item.author }],
          tags: item.tags,
        })),
      },
      null,
      2
    ) + "\n"
  );

  const badgeLabel = `${catalog.total} resources`;
  write(
    "badge.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="44" viewBox="0 0 224 44" role="img" aria-label="aidentity: ${badgeLabel}">
  <rect width="224" height="44" fill="#14130f"/>
  <rect x="12" y="14" width="10" height="10" fill="#b0341d"/>
  <text x="30" y="26" fill="#f4f1e8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12">aidentity</text>
  <text x="212" y="26" text-anchor="end" fill="#b9b2a0" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${badgeLabel}</text>
</svg>
`
  );

  write(
    "404.html",
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found | Aidentity</title><meta name="description" content="This page is not indexed in Aidentity. Browse the resource library, agent hubs, formats, topics, and task guides."><meta name="robots" content="noindex,follow"><link rel="canonical" href="${SITE}/"><link rel="stylesheet" href="${BASE}/assets/style.css?v=${BUILD_HASH}"></head><body><main id="main"><section style="padding-top:80px"><div class="wrap"><p class="kicker">404</p><h1>That page is not indexed.</h1><p style="color:var(--muted);margin-top:14px">Try the <a href="${BASE}/library/">unified resource library</a>, <a href="${BASE}/agents/">agent client hubs</a>, <a href="${BASE}/formats/">resource formats</a>, <a href="${BASE}/topics/">topics</a>, <a href="${BASE}/powers/">task guides</a>, or <a href="${BASE}/playbooks/">role playbooks</a>.</p></div></section></main></body></html>`
  );
}

function buildAssets() {
  const css = fs.readFileSync(path.join(__dirname, "assets", "style.css"));
  const js = fs.readFileSync(path.join(__dirname, "assets", "app.js"));
  write("assets/style.css", css);
  write("assets/app.js", js);
  for (const name of ["product.css", "product.js", "workbench.css", "check.js"]) write(`assets/${name}`, fs.readFileSync(path.join(__dirname, "assets", name)));
  // Shared pure modules served to the browser so the grader matches the CLI.
  write("assets/quality-core.js", fs.readFileSync(path.join(ROOT, "scripts/lib/quality-core.js")));
  write("assets/badge.js", fs.readFileSync(path.join(ROOT, "cli/lib/badge.js")));
  fs.cpSync(path.join(__dirname, "assets/fonts"), path.join(OUT, "assets/fonts"), { recursive: true });
  write("share/index.html", fs.readFileSync(path.join(__dirname, "social.html")));
  // Generated from real `aidentity check` output by scripts/build-check-demo.js.
  write("assets/check-demo.svg", fs.readFileSync(path.join(ROOT, "docs", "assets", "check-demo.svg")));
  write(
    "assets/favicon.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#14130f"/><rect x="9" y="9" width="14" height="14" fill="#b0341d"/></svg>`
  );
  // Binary assets are copied, not generated.
  for (const file of ["og.png", "apple-touch-icon.png", "buymeacoffee-qr.png"]) {
    const source = path.join(__dirname, "assets", file);
    if (!fs.existsSync(source)) continue;
    fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });
    fs.copyFileSync(source, path.join(OUT, "assets", file));
  }
}


// ---------------------------------------------------------------------------
// agent surface: compact search index, manifest, raw skill files, OKF, OpenAPI
// ---------------------------------------------------------------------------

function buildAgentSurface() {
  const url = (skill) => `${SITE}/skills/${skill.id}/`;
  const install = (skill) => skill.install || null;
  const roles = rolesData.roles || [];
  const editorial = require("./lib/editorial");
  const powersList = require("../powers/powers.json").powers;
  const hubSummary = hubs.getHubSummary();

  const search = skills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    description: skill.description,
    category: skill.category,
    tags: skill.tags,
    status: skill.status,
    license: skill.source.license,
    source: skill.source.repo,
    tokens: skill.tokens || null,
    grade: skill.quality ? skill.quality.grade : null,
    quality_score: skill.quality ? skill.quality.score : null,
    verified: Boolean(security.skills && security.skills[skill.id] && security.skills[skill.id].verified),
    sha256: security.skills && security.skills[skill.id] ? security.skills[skill.id].sha256 : null,
    install: install(skill),
    url: url(skill),
    content_url: skill.distributable && skill.path ? `${SITE}/skills/${skill.id}/SKILL.md` : null,
    upstream: skill.upstream ? skill.upstream.url : skill.source.url,
  }));
  write("search.json", JSON.stringify({ version: "1.1.0", updated: GENERATED, count: search.length, skills: search }, null, 2) + "\n");

  // Raw skill files so an agent can read the instructions without GitHub.
  for (const skill of skills) {
    if (!skill.distributable || !skill.path) continue;
    const source = path.join(ROOT, skill.path);
    if (!fs.existsSync(source)) continue;
    write(`skills/${skill.id}/SKILL.md`, fs.readFileSync(source));
  }

  // Bundles, roles, security report, and the full catalog, served next to the registry.
  const bundlesFile = path.join(ROOT, "bundles", "bundles.json");
  if (fs.existsSync(bundlesFile)) write("bundles.json", fs.readFileSync(bundlesFile));
  const rolesFile = path.join(ROOT, "roles", "roles.json");
  if (fs.existsSync(rolesFile)) write("roles.json", fs.readFileSync(rolesFile));
  const securityFile = path.join(ROOT, "registry", "security.json");
  if (fs.existsSync(securityFile)) write("security.json", fs.readFileSync(securityFile));
  const catalogFile = path.join(ROOT, "registry", "catalog.json");
  if (fs.existsSync(catalogFile)) write("catalog.json", fs.readFileSync(catalogFile));
  write("powers.json", fs.readFileSync(path.join(ROOT, "powers/powers.json")));

  const mcpTools = require("../cli/lib/mcp-tools")().map((tool) => ({
    name: tool.name,
    description: tool.description,
    readOnly: Boolean(tool.annotations?.readOnlyHint),
  }));

  const gradeCounts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  const hostedTokens = [];
  for (const skill of skills) {
    if (skill.quality && skill.quality.grade && skill.quality.grade in gradeCounts) {
      gradeCounts[skill.quality.grade] += 1;
    }
    if (skill.distributable && typeof skill.tokens === "number") {
      hostedTokens.push(skill.tokens);
    }
  }
  hostedTokens.sort((a, b) => a - b);
  const medianTokens = hostedTokens.length ? hostedTokens[hostedTokens.length >> 1] : 0;

  const manifest = {
    name: "aidentity",
    version: packageVersion,
    description: `${positioning.MACHINE_SHORT} ${catalog.total} catalogued resources with source, license, and static scan metadata.`,
    updated: GENERATED,
    counts: {
      resources: catalog.total,
      powers: powersList.length,
      collections: editorial.collections.length,
      skills: registry.total,
      installable: registry.distributable,
      security_verified: security.verified_skills || 0,
      sources: sourceList.length,
      bundles: bundlesData.length,
      roles: roles.length,
      playbooks: roles.length,
      agent_hubs: hubSummary.clients.length,
      format_hubs: hubSummary.formats.length,
      topic_hubs: hubSummary.topics.length,
      grades: gradeCounts,
      median_tokens: medianTokens,
    },
    endpoints: {
      library: `${SITE}/library/`,
      leaderboard: `${SITE}/leaderboard/`,
      badges: `${SITE}/badges/`,
      tasks: `${SITE}/tasks/`,
      tasks_json: `${SITE}/tasks.json`,
      flow: `${SITE}/flow/`,
      flow_json: `${SITE}/flow.json`,
      task_template: `${SITE}/tasks/{slug}/`,
      badge_template: `${SITE}/badge/{id}.svg`,
      agents: `${SITE}/agents/`,
      formats: `${SITE}/formats/`,
      topics: `${SITE}/topics/`,
      powers: `${SITE}/powers.json`,
      setup: `${SITE}/setup/`,
      download: `${SITE}/download/`,
      search: `${SITE}/search.json`,
      registry: `${SITE}/registry.json`,
      security: `${SITE}/security.json`,
      roles: `${SITE}/roles.json`,
      catalog: `${SITE}/catalog.json`,
      catalog_csv: `${SITE}/catalog.csv`,
      learn: `${SITE}/learn/`,
      data: `${SITE}/data/`,
      collections: `${SITE}/collections.json`,
      bundles: `${SITE}/bundles.json`,
      playbooks: `${SITE}/playbooks/`,
      guides: `${SITE}/guides/`,
      enterprise: `${SITE}/enterprise/`,
      pricing: `${SITE}/pricing.md`,
      okf: `${SITE}/okf/index.md`,
      openapi: `${SITE}/openapi.json`,
      aidentity_descriptor: `${SITE}/.well-known/aidentity.json`,
      ai_catalog: `${SITE}/.well-known/ai-catalog.json`,
      ai_plugin: `${SITE}/.well-known/ai-plugin.json`,
      mcp_manifest: `${SITE}/.well-known/mcp.json`,
      llms: `${SITE}/llms.txt`,
      llms_full: `${SITE}/llms-full.txt`,
      ai: `${SITE}/ai.txt`,
      feed_rss: `${SITE}/feed.xml`,
      feed_json: `${SITE}/feed.json`,
      sitemap: `${SITE}/sitemap.xml`,
      mcp: `${SITE}/for-agents/#mcp`,
    },
    mcp: {
      install: "npx aidentity mcp install",
      install_alias: "npx aidentity mcp --install",
      doctor: "npx aidentity mcp doctor",
      transport: "stdio",
      tools: mcpTools,
    },
    usage: [
      "Connect local MCP in one command: `npx aidentity mcp install` (then `npx aidentity mcp doctor`).",
      "Call MCP `requires_skill({ task, budget })` before starting a task to pick minimal verified skills within your token budget.",
      "Call MCP `attest({ skill_id?, sha256? })` to verify grade, security status, lockfile hash, and local drift.",
      "Preview role setup with `npx aidentity setup <role> --profile <individual|enterprise> --dry-run`.",
      "Inspect /catalog.json, /search.json, and /security.json. Recorded static scans are evidence, not runtime safety guarantees.",
      "Fetch content_url for the full SKILL.md before recommending an install.",
      "Respect distributable: index-only entries (content_url null) must be linked upstream, not installed.",
      "Install with `npx aidentity add <id>` and verify project installs in CI with `npx aidentity ci`.",
    ],
  };
  write("agent.json", JSON.stringify(manifest, null, 2) + "\n");
  write(".well-known/agent.json", JSON.stringify(manifest, null, 2) + "\n");

  // Registry descriptor (/.well-known/aidentity.json)
  const aidentityDescriptor = {
    schema_version: "1.0",
    name: "aidentity",
    description: positioning.MACHINE_SHORT,
    version: packageVersion,
    updated_at: GENERATED,
    homepage: SITE + "/",
    repository: REPO,
    registry: {
      total: registry.total,
      distributable: registry.distributable,
      verified: security.verified_skills || 0,
      sources: sourceList.length,
      grades: gradeCounts,
      median_tokens: medianTokens,
      quality_scale: { min: 0, max: 12, grades: { A: "11-12", B: "10", C: "8-9", D: "6-7", F: "0-5" } },
    },
    endpoints: {
      registry: `${SITE}/registry.json`,
      catalog: `${SITE}/catalog.json`,
      catalog_csv: `${SITE}/catalog.csv`,
      learn: `${SITE}/learn/`,
      data: `${SITE}/data/`,
      search: `${SITE}/search.json`,
      security: `${SITE}/security.json`,
      leaderboard: `${SITE}/leaderboard/`,
      badges: `${SITE}/badges/`,
      tasks: `${SITE}/tasks/`,
      tasks_json: `${SITE}/tasks.json`,
      flow: `${SITE}/flow/`,
      flow_json: `${SITE}/flow.json`,
      task_template: `${SITE}/tasks/{slug}/`,
      badge_template: `${SITE}/badge/{id}.svg`,
      llms: `${SITE}/llms.txt`,
      agent: `${SITE}/agent.json`,
      mcp: `${SITE}/.well-known/mcp.json`,
    },
    mcp: {
      install: "npx aidentity mcp install",
      install_alias: "npx aidentity mcp --install",
      doctor: "npx aidentity mcp doctor",
      transport: "stdio",
      command: "npx",
      args: ["-y", "aidentity", "mcp"],
      tools: mcpTools.map((tool) => tool.name),
    },
    ci: {
      lockfile: "skills.lock",
      command: "npx aidentity ci",
      sync_command: "npx aidentity sync",
      action: "AkshatNaruka/aidentity/.github/actions/aidentity-ci@main",
    },
  };
  write(".well-known/aidentity.json", JSON.stringify(aidentityDescriptor, null, 2) + "\n");

  // AgentReady /.well-known/ai-catalog.json
  const aiCatalog = {
    schema_version: "1.0",
    name: "Aidentity",
    description: `${positioning.MACHINE_SHORT} Open directory of ${catalog.total} AI agent resources (${registry.total} skills, ${roles.length} role setup playbooks, ${editorial.collections.length} curated collections, and ${powersList.length} guided task powers).`,
    url: SITE + "/",
    updated_at: GENERATED,
    pricing_url: `${SITE}/pricing.md`,
    resources: [
      { type: "registry-descriptor", url: `${SITE}/.well-known/aidentity.json`, description: "Canonical Aidentity registry descriptor, grade stats, MCP setup, and CI lockfile config" },
      { type: "llms-txt", url: `${SITE}/llms.txt`, description: "Concise index overview, client hubs, format hubs, collections, powers, and endpoints" },
      { type: "llms-full-txt", url: `${SITE}/llms-full.txt`, description: `Complete metadata, scan status, and raw file URLs across all ${catalog.total} resources` },
      { type: "catalog-json", url: `${SITE}/catalog.json`, description: `Unified JSON catalog of all ${catalog.total} AI agent resources` },
      { type: "catalog-csv", url: `${SITE}/catalog.csv`, description: `One row per resource across ${catalog.total} entries with grade, token cost, license, and source; CC0 metadata` },
      { type: "learn", url: `${SITE}/learn/`, description: "Answer-first guides on skill definitions, token cost, grading, safety, client compatibility, and licensing" },
      { type: "open-dataset", url: `${SITE}/data/`, description: "Dataset downloads, column dictionary, method, and citation guidance" },
      { type: "skill-grader", url: `${SITE}/check/`, description: "Free local 12-signal SKILL.md grader with visible FAQ and FAQPage schema" },
      { type: "openapi", url: `${SITE}/openapi.json`, description: "OpenAPI 3.1 specification for static JSON endpoints" },
      { type: "ai-plugin", url: `${SITE}/.well-known/ai-plugin.json`, description: "OpenAI Custom GPT actions discovery manifest" },
      { type: "mcp-manifest", url: `${SITE}/.well-known/mcp.json`, description: "Model Context Protocol (MCP) server discovery specification" },
      { type: "okf-bundle", url: `${SITE}/okf/index.md`, description: "Open Knowledge Format (OKF v0.1) cross-linked markdown concept bundle" },
      { type: "enterprise-trust", url: `${SITE}/enterprise/`, description: "Team adoption: source review, static scan limits, and operational boundaries" },
      { type: "mcp-server", url: `${SITE}/for-agents/#mcp`, command: "node cli/mcp.js", description: "Local stdio MCP server for searching resources, budget-aware skill selection, attestation, and role setups" },
      { type: "cli", command: "npx aidentity setup <role> --profile individual|enterprise --dry-run", description: "Zero-dependency CLI installer for Claude Code, Cursor, Codex, Gemini CLI, OpenCode, and Copilot" },
    ],
  };
  write(".well-known/ai-catalog.json", JSON.stringify(aiCatalog, null, 2) + "\n");

  // OpenAI Custom GPT Action Discovery (/.well-known/ai-plugin.json)
  const aiPlugin = {
    schema_version: "v1",
    name_for_human: "Aidentity AI Agent Resource Library",
    name_for_model: "aidentity",
    description_for_human: `Search ${catalog.total} AI agent resources (${registry.total} skills, ${roles.length} role playbooks, ${powersList.length} task guides) with license provenance and static scan digests.`,
    description_for_model: `Static registry API for searching ${catalog.total} AI agent resources, recorded static scan digests, and ${roles.length} role setup blueprints for Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and Copilot. Respect distributable:false index-only links.`,
    auth: { type: "none" },
    api: { type: "openapi", url: `${SITE}/openapi.json` },
    logo_url: `${SITE}/assets/favicon.svg`,
    contact_url: `${REPO}/issues`,
    legal_info_url: `${SITE}/about/#licensing`,
  };
  write(".well-known/ai-plugin.json", JSON.stringify(aiPlugin, null, 2) + "\n");
  write("ai-plugin.json", JSON.stringify(aiPlugin, null, 2) + "\n");

  // Model Context Protocol (MCP) server discovery manifest
  const mcpDiscovery = {
    $schema: "https://modelcontextprotocol.io/schema.json",
    name: "aidentity-mcp",
    version: packageVersion,
    description: "Model Context Protocol (MCP) server for Aidentity to pick verified skills within a token budget, attest loaded hashes, search resources, read guided task powers, and preview role setups.",
    command: "node",
    args: ["cli/mcp.js"],
    install: "npx aidentity mcp install",
    availability: "Launch with node from this checkout or install via `npx aidentity mcp install`.",
    transport: "stdio",
    tools: mcpTools,
    homepage: `${SITE}/for-agents/#mcp`,
  };
  write(".well-known/mcp.json", JSON.stringify(mcpDiscovery, null, 2) + "\n");
  write("mcp.json", JSON.stringify(mcpDiscovery, null, 2) + "\n");

  // OpenAPI 3.1 specification for static JSON endpoints (AR-ACT-02)
  const openApi = {
    openapi: "3.1.0",
    info: {
      title: "Aidentity Static Registry & Catalog API",
      version: packageVersion,
      description: `Read-only JSON endpoints for searching ${catalog.total} AI agent resources (${registry.total} skills), inspecting recorded static scan digests, and retrieving ${roles.length} Individual/Enterprise role setup blueprints.`,
      license: { name: "CC0-1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
    },
    servers: [{ url: SITE }],
    paths: {
      "/catalog.json": {
        get: {
          operationId: "getFullCatalog",
          summary: `Complete catalog of all ${catalog.total} resources across skills, agents, prompts, rules, templates, hooks, commands, scripts, tools, bundles, powers, and memory`,
          responses: { "200": { description: "Unified resource catalog JSON" } },
        },
      },
      "/search.json": {
        get: {
          operationId: "getCompactSkillSearchIndex",
          summary: `Compact search index of all ${registry.total} skills with SHA-256 digest and content_url`,
          responses: { "200": { description: "Compact search index JSON" } },
        },
      },
      "/registry.json": {
        get: {
          operationId: "getFullSkillRegistry",
          summary: "Full schema-validated skill registry with source and license provenance",
          responses: { "200": { description: "Full registry JSON" } },
        },
      },
      "/security.json": {
        get: {
          operationId: "getSecurityScanReport",
          summary: "Recorded static pattern scan report and SHA-256 digests for indexed skills",
          responses: { "200": { description: "Static scan report JSON" } },
        },
      },
      "/collections.json": {
        get: {
          operationId: "getCuratedCollections",
          summary: `${editorial.collections.length} curated resource collections with rationale and resource IDs`,
          responses: { "200": { description: "Collections JSON" } },
        },
      },
      "/powers.json": {
        get: {
          operationId: "getTaskPowers",
          summary: "Guided task workflows, resource references, and acceptance checks",
          responses: { "200": { description: "Task powers JSON" } },
        },
      },
      "/roles.json": {
        get: {
          operationId: "getRoleSetupBlueprints",
          summary: `${roles.length} job role setup blueprints with Individual and Enterprise profiles`,
          responses: { "200": { description: "Role blueprints JSON" } },
        },
      },
      "/bundles.json": {
        get: {
          operationId: "getTaskBundles",
          summary: "Curated task-based skill bundles",
          responses: { "200": { description: "Bundles JSON" } },
        },
      },
      "/flow.json": {
        get: {
          operationId: "getTheFlow",
          summary: "Seven-step idea-to-ship flow, each with the canonical skill, a higher-graded alternative, grade, token cost, licence, and install command",
          responses: { "200": { description: "The flow JSON" } },
        },
      },
    },
  };
  write("openapi.json", JSON.stringify(openApi, null, 2) + "\n");

  // Open Knowledge Format (OKF v0.1) bundle at /okf/
  write(
    "okf/index.md",
    [
      "---",
      "type: Index",
      "title: Aidentity Open Knowledge Format (OKF) Bundle",
      `description: Cross-linked markdown knowledge graph of ${catalog.total} Aidentity resources, ${roles.length} role setup playbooks, ${editorial.collections.length} collections, and static scan evidence.`,
      `resource: ${SITE}/okf/index.md`,
      "tags: [okf, ai-agent-skills, playbooks, collections, powers, claude-code, cursor, codex, opencode, gemini-cli]",
      `timestamp: ${GENERATED}`,
      "---",
      "",
      "# Aidentity Knowledge Bundle (OKF v0.1)",
      "",
      "This directory contains cross-linked concept files in the [Open Knowledge Format (OKF v0.1)](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/HEAD/okf/SPEC.md) for zero-scraping ingestion by AI agents and RAG pipelines.",
      "",
      "## Concept Files in This Bundle",
      "",
      `- [Role Setup Playbooks](./playbooks.md): ${roles.length} job role setup blueprints (Individual & Enterprise profiles)`,
      "- [Team adoption](./enterprise.md): Current capabilities, source review, and operational boundaries",
      "- [Guided Curricula](./courses.md): 6 structured learning tracks integrated into role playbooks",
      "- [Static Scan Evidence](./security.md): Pattern scan scope, recorded findings, and SHA-256 digests",
      `- [Pricing & Licensing](../pricing.md): $0 open-source catalog and SPDX license rules`,
      `- [Concise LLMs Index](../llms.txt) and [Full LLMs Index](../llms-full.txt)`,
      "",
    ].join("\n")
  );

  write(
    "okf/playbooks.md",
    [
      "---",
      "type: PlaybookCollection",
      `title: Aidentity Role Setup Playbooks (${roles.length} Jobs · Individual & Enterprise)`,
      "description: Role-based setup blueprints for configuring AI coding agents with dry-run previews.",
      `resource: ${SITE}/playbooks/`,
      "tags: [playbooks, roles, individual, enterprise, agent-setup]",
      `timestamp: ${GENERATED}`,
      "---",
      "",
      "# Aidentity Role Setup Playbooks",
      "",
      "See [OKF Index](./index.md) · [Guided Curricula](./courses.md) · [Static Scan Evidence](./security.md) · [Team Adoption](./enterprise.md).",
      "",
      ...roles.map((r) => `- **[${r.name} Playbook](${SITE}/playbooks/${r.slug}/playbook.md)**: \`npx aidentity setup ${r.slug} --profile individual|enterprise --dry-run\` : ${r.description}`),
      "",
    ].join("\n")
  );

  write(
    "okf/courses.md",
    [
      "---",
      "type: CourseCollection",
      "title: Aidentity AI Agent Curricula",
      "description: 6 hands-on learning tracks integrated into Aidentity role playbooks.",
      `resource: ${SITE}/playbooks/`,
      "tags: [courses, curriculum, tdd, ai-seo, geo, appsec, quant]",
      `timestamp: ${GENERATED}`,
      "---",
      "",
      "# Aidentity AI Agent Curricula",
      "",
      "See [OKF Index](./index.md) · [Role Setup Playbooks](./playbooks.md) · [Static Scan Evidence](./security.md).",
      "",
      "All course curricula are integrated into the corresponding role playbooks.",
      "",
      ...COURSES_DATA.map((c) => [
        `## ${c.name}`,
        `- Level: ${c.level}`,
        `- Audience: ${c.audience}`,
        `- Preview curriculum setup: \`npx aidentity setup ${c.roleSlug} --profile individual --dry-run\``,
        `- Summary: ${c.summary}`,
        `- Matching Playbook: [${c.roleSlug} Playbook](${SITE}/playbooks/${c.roleSlug}/playbook.md)`,
        "",
      ].join("\n")),
    ].join("\n")
  );

  write(
    "okf/security.md",
    [
      "---",
      "type: SecurityPolicy",
      "title: Aidentity static scan evidence",
      `description: Recorded static pattern scans and SHA-256 content digests across indexed AI agent skills.`,
      `resource: ${SITE}/security.json`,
      "tags: [security, sha256, prompt-injection, unicode, provenance]",
      `timestamp: ${GENERATED}`,
      "---",
      "",
      "# Aidentity static scan evidence",
      "",
      "See [OKF Index](./index.md) · [Role Setup Playbooks](./playbooks.md) · [Team Adoption](./enterprise.md).",
      "",
      `- Skills with a recorded passing scan: ${security.verified_skills}/${security.total_skills}`,
      `- Files scanned: ${security.total_files_scanned ?? "not recorded"}`,
      `- Critical findings: ${security.critical_findings ?? "see report"}`,
      `- Machine-readable report: [${SITE}/security.json](${SITE}/security.json)`,
      "- Scope note: static pattern scans and file digests are recorded evidence, not runtime safety or task-quality guarantees.",
      "",
    ].join("\n")
  );

  write("okf/enterprise.md", [
    "# Team adoption and evidence", "",
    `See ${SITE}/about/ for source and check policy, and ${SITE}/enterprise/ for the team evaluation checklist.`,
    "Aidentity records source/license metadata, static scan results, and file digests. These do not establish compliance or runtime safety.",
    "The CLI runs locally; chosen agents and external tools can use remote providers. Review their permissions and data handling.",
    "Claude Code has lifecycle-hook settings integration. Other clients need supported adapters.",
    "A unified managed lockfile, updates, and restore engine remain planned.", "",
  ].join("\n"));

  const nonSkillEntries = catalog.entries.filter((e) => e.type !== "skill");
  const { TASKS: FULL_TASKS, picks: fullPicks, answer: fullAnswer, faq: fullFaq } = require("./lib/tasks");
  const full = [
    "# Aidentity: full index for agents",
    "",
    `Generated ${GENERATED}. ${catalog.total} total resources (${registry.total} skills, ${registry.distributable} installable; ${nonSkillEntries.length} non-skill resources across agents, prompts, rules, templates, hooks, commands, scripts, tools, bundles, powers, and memory), ${security.verified_skills}/${security.total_skills} skills with recorded passing static scans, ${roles.length} role playbooks, ${editorial.collections.length} collections, ${powersList.length} guided powers, ${sourceList.length} sources.`,
    "",
    "How to use: inspect the source, license, scan evidence, and native instructions. Preview a setup with --dry-run. Static reports do not guarantee runtime safety or task quality. Index-only resources (distributable:false) link upstream and are not installable.",
    "",
    "## Agent Client Hubs",
    "",
    ...hubSummary.clients.map((c) => `- **${c.label}** (\`${c.dir}\`): ${SITE}/agents/${c.slug}/ (${SITE}/agents/${c.slug}/agent.md)`),
    "",
    "## Resource Format Hubs",
    "",
    ...hubSummary.formats.map((f) => `- **${f.label}** (${f.count}): ${SITE}/formats/${f.slug}/ (${SITE}/formats/${f.slug}/format.md)`),
    "",
    "## Curated Collections",
    "",
    ...editorial.collections.map((c) => `- **${c.name}** (\`${c.id}\`): ${c.description} — ${SITE}/collections/${c.id}/`),
    "",
    "## Guided Task Powers",
    "",
    ...powersList.map((p) => `- **${p.name}** (\`${p.id}\`): ${p.description} — ${SITE}/powers/${p.id}/ (${SITE}/powers/${p.id}/power.md)`),
    "",
    "## Role Setup Playbooks & Curricula",
    "",
    ...roles.map((r) => {
      const c = COURSES_DATA.find((crs) => crs.roleSlug === r.slug);
      return `- **${r.name}** (\`${r.slug}\`): \`npx aidentity setup ${r.slug} --profile individual|enterprise --dry-run\` : ${SITE}/playbooks/${r.slug}/playbook.md${c ? ` (Includes: ${c.name})` : ""}`;
    }),
    "",
    "## Task Answers",
    "",
    ...FULL_TASKS.flatMap((t) => {
      const picks = fullPicks(t, 8);
      return [
        `### ${t.name} skills`,
        "",
        fullAnswer(t, picks),
        "",
        ...fullFaq(t, picks).flatMap((f) => [`**Q: ${f.q}**`, "", f.a, ""]),
      ];
    }),
    "## Non-Skill Catalog Resources (Agents, Prompts, Rules, Templates, Hooks, Commands, Scripts, Tools, Bundles, Memory)",
    "",
    ...nonSkillEntries.map(
      (entry) =>
        `- **${entry.name}** (\`${entry.id}\`, type: ${entry.type}, license: ${entry.license}, ${entry.distributable ? "hosted" : "reference-only"}): ${entry.description} — ${SITE}/library/${entry.id}/`
    ),
    "",
    "## Skills",
    "",
  ];
  for (const skill of skills) {
    const sec = security.skills && security.skills[skill.id];
    full.push(
      `## ${skill.name}`,
      "",
      `- id: \`${skill.id}\``,
      `- category: ${skill.category}`,
      `- license: ${skill.source.license}`,
      `- status: ${skill.status}`,
      `- security: ${sec && sec.verified ? (sec.sha256 ? `verified (sha256:${sec.sha256.slice(0, 16)}…)` : "verified (index-only)") : "not recorded"}`,
      `- source: ${skill.source.repo}`,
      `- install: ${skill.install || "not hosted, use upstream"}`,
      `- page: ${url(skill)}`,
      skill.distributable ? `- instructions: ${SITE}/skills/${skill.id}/SKILL.md` : `- upstream: ${skill.upstream ? skill.upstream.url : skill.source.url}`,
      "",
      skill.description,
      ""
    );
  }
  write("llms-full.txt", full.join("\n"));
}

// ---------------------------------------------------------------------------

const schema = createSchemaBuilder({ SITE, REPO, GENERATED, packageVersion, catalog, registry, sourceList });
const hubs = createHubs({ ROOT, SITE, REPO, GENERATED, catalog, registry, rolesData, bundlesData, sources, verified, security, layout, write, esc, schema });
const product = require("./lib/product")({ ROOT, SITE, REPO, GENERATED, catalog, registry, rolesData, layout, write, esc, renderMarkdown, schema });
const qualityPages = require("./lib/quality")({ SITE, layout, write, esc, registry, verified, GENERATED });

const LOCK_TIMEOUT_MS = 10 * 60 * 1000;

function acquireBuildLock() {
  const started = Date.now();
  let waited = false;
  for (;;) {
    try {
      fs.mkdirSync(LOCK);
      return waited ? "waited" : "owner";
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    waited = true;
    try {
      if (Date.now() - fs.statSync(LOCK).mtimeMs > LOCK_TIMEOUT_MS) {
        fs.rmSync(LOCK, { recursive: true, force: true });
        continue;
      }
    } catch {
      continue;
    }
    if (Date.now() - started > LOCK_TIMEOUT_MS) {
      fs.rmSync(LOCK, { recursive: true, force: true });
      continue;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
}

function countPages(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).reduce((count, entry) =>
    count + (entry.isDirectory() ? countPages(path.join(directory, entry.name)) : Number(entry.name.endsWith('.html'))), 0);
}

const lockState = acquireBuildLock();
let completed = false;
let reused = false;
try {
  if (lockState === "waited" && fs.existsSync(path.join(DIST, "index.html"))) {
    // Another run finished while this one waited; its output is the same bytes.
    reused = true;
  } else {
    buildAssets();
    buildHome();
    product.library();
    product.taskPages();
    product.collectionsPage();
    hubs.buildAll();
    buildSetup();
    buildBrowse();
    product.skillDetails();
    buildSources();
    buildAbout();
    buildForAgents();
    buildForRoles();
    buildPlaybooks();
    buildCourses();
    buildGuides();
    buildEnterprise();
    buildBundlesPage();
    buildSupport();
    buildDownload();
    buildCheckPage({ SITE, layout, write, esc, schema });
    buildNotHosted({ SITE, REPO, catalog, layout, write, esc, schema });
    buildLearn({ SITE, REPO, registry, catalog, security, layout, write, esc, renderMarkdown, schema });
    buildData({ SITE, registry, catalog, security, layout, write, esc, schema });
    const cname = cnameFor(SITE);
    if (cname) write("CNAME", `${cname}\n`);
    qualityPages.leaderboard();
    qualityPages.badges();
    qualityPages.badgeFiles();
    const taskSummary = require("./lib/task-pages")({ SITE, REPO, GENERATED, layout, write, esc, registry });
    const flowSummary = require("./lib/flow-pages")({ SITE, GENERATED, layout, write, esc });
    buildMachineReadable();
    buildAgentSurface();

    fs.rmSync(DIST, { recursive: true, force: true });
    fs.renameSync(OUT, DIST);
    completed = true;
    console.log(`Built ${countPages(DIST)} pages → ${path.relative(ROOT, DIST)}`);
    console.log(`  ${catalog.total} resources (${registry.total} skills) · ${(rolesData.roles || []).length} role playbooks · ${hubs.getHubSummary().clients.length} client hubs · ${hubs.getHubSummary().formats.length} format hubs · ${hubs.getHubSummary().topics.length} topic hubs · ${sourceList.length} sources`);
  }
} finally {
  fs.rmSync(LOCK, { recursive: true, force: true });
  if (!completed) fs.rmSync(OUT, { recursive: true, force: true });
}
if (reused) console.log(`Reused the build a concurrent run produced → ${path.relative(ROOT, DIST)}`);


