const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ensureSite, DIST } = require("./helpers/ensure-site");

ensureSite();

const read = (file) => fs.readFileSync(path.join(DIST, file), "utf8");
const catalog = require("../registry/catalog.json");

const ARTICLES = [
  "what-is-an-agent-skill",
  "how-to-choose-an-agent-skill",
  "how-much-context-does-a-skill-cost",
  "how-to-grade-a-skill",
  "are-agent-skills-safe",
  "claude-code-vs-cursor-vs-codex-skills",
  "hosted-vs-index-only-skills",
];

function jsonLdTypes(html) {
  const types = [];
  for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    for (const node of parsed["@graph"] || [parsed]) if (node && node["@type"]) types.push(node["@type"]);
  }
  return types;
}

test("learn hub links every answer-first guide", () => {
  const html = read("learn/index.html");
  assert.match(html, /Short answer/);
  for (const slug of ARTICLES) assert.ok(html.includes(`${slug}/index.html`), slug);
  assert.equal(ARTICLES.length, 7);
});

test("each learn article has an answer block, FAQ schema, and a Markdown mirror", () => {
  for (const slug of ARTICLES) {
    const html = read(`learn/${slug}/index.html`);
    const types = jsonLdTypes(html);
    assert.ok(html.includes('class="answer-block"'), `${slug}: answer block`);
    assert.ok(html.includes("Frequently asked questions"), `${slug}: visible FAQ`);
    assert.ok(types.includes("TechArticle"), `${slug}: TechArticle`);
    assert.ok(types.includes("FAQPage"), `${slug}: FAQPage`);
    assert.match(html, /rel=["']alternate["'][^>]*type=["']text\/markdown["']/i, `${slug}: markdown alternate`);

    const mirror = read(`learn/${slug}.md`);
    assert.ok(mirror.startsWith(`# ${html.match(/<title>([^<|]+)/)[1].trim()}`), `${slug}: mirror title`);
    assert.match(mirror, /\*\*Short answer:\*\*/);
  }
});

test("open data page publishes the dataset and a complete CSV", () => {
  const html = read("data/index.html");
  assert.ok(jsonLdTypes(html).includes("Dataset"));
  assert.ok(html.includes("catalog.csv"));

  const csv = read("catalog.csv").trim().split("\n");
  assert.equal(csv[0], "id,type,name,description,category,tags,source_key,source_repo,source_url,license,distributable,grade,tokens,url");
  assert.equal(csv.length, catalog.entries.length + 1);
});

test("hosted skill pages answer the install, cost, and license questions", () => {
  const entry = catalog.entries.find((item) => item.type === "skill" && item.distributable && item.install);
  const html = read(`skills/${entry.id}/index.html`);
  const types = jsonLdTypes(html);
  assert.ok(html.includes("Short answer"));
  assert.ok(html.includes("Common questions"));
  assert.ok(types.includes("FAQPage"));
  assert.ok(types.includes("SoftwareSourceCode"));
  assert.ok(html.includes(entry.install));
});

test("index-only skill pages say they are not hosted", () => {
  const entry = catalog.entries.find((item) => item.type === "skill" && !item.distributable);
  const html = read(`skills/${entry.id}/index.html`);
  assert.ok(html.includes("indexed but not hosted"));
  assert.ok(html.includes("no install command"));
  assert.ok(!html.includes("data-install-base"));
});

test("grader page exposes FAQ schema and the twelve-signal table", () => {
  const html = read("check/index.html");
  assert.ok(jsonLdTypes(html).includes("FAQPage"));
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /What the twelve signals mean/);
});

test("llms.txt and sitemap advertise the new surfaces", () => {
  const llms = read("llms.txt");
  for (const token of ["## Learn", "## Open Data", "/learn/", "/data/", "catalog.csv"]) assert.ok(llms.includes(token), token);
  const sitemap = read("sitemap.xml");
  for (const token of ["/learn/", "/data/", "/catalog.csv"]) assert.ok(sitemap.includes(token), token);
});
