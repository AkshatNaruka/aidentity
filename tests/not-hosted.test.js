const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const catalog = require("../registry/catalog.json");
const { ensureSite, DIST } = require("./helpers/ensure-site");

const read = (file) => fs.readFileSync(path.join(DIST, file), "utf8");

test("the not-hosted page lists every index-only resource", () => {
  ensureSite();
  const html = read("not-hosted/index.html");
  const indexOnly = catalog.entries.filter((entry) => !entry.distributable);
  assert.ok(indexOnly.length > 0);
  assert.ok(html.includes(`<strong>${indexOnly.length}</strong> index-only`));
  assert.match(html, /Some resources we link/);
  for (const entry of indexOnly.slice(0, 5)) {
    assert.ok(html.includes(entry.id), `page should name ${entry.id}`);
  }
});

test("the page explains each kind of index-only decision", () => {
  ensureSite();
  const html = read("not-hosted/index.html");
  assert.match(html, /Upstream license does not permit redistribution/);
  assert.match(html, /License is missing or unverified/);
  assert.match(html, /linked by choice/);
  assert.match(html, /never appears as installable/);
});

test("an index-only page never offers an install command", () => {
  ensureSite();
  const html = read("not-hosted/index.html");
  assert.doesNotMatch(html, /npx aidentity (add|install)/);
});

test("the page is reachable from the footer, about page and sitemap", () => {
  ensureSite();
  assert.ok(read("index.html").includes("not-hosted/index.html"));
  assert.ok(read("about/index.html").includes("not-hosted/index.html"));
  assert.ok(read("sitemap.xml").includes("/not-hosted/"));
});
