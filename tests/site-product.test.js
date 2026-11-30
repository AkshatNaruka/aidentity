const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const ROOT = path.join(__dirname, "..");
const build = spawnSync(process.execPath, ["site/build.js"], { cwd: ROOT, encoding: "utf8" });
assert.equal(build.status, 0, build.stderr);
const read = (file) => fs.readFileSync(path.join(ROOT, "site/dist", file), "utf8");

test("homepage leads to useful tasks and the real library", () => {
  const home = read("index.html");
  assert.match(home, /Search resources/);
  assert.match(home, /library\/index.html/);
  assert.match(home, /powers\/fix-a-bug/);
  assert.match(home, /data-enter/);
});

test("unified library includes every catalog ID and usable source metadata", () => {
  const page = read("library/index.html");
  for (const entry of require("../registry/catalog.json").entries) assert.ok(page.includes(`data-resource-id="${entry.id}"`), entry.id);
  assert.match(page, /id="resource-query"/);
  assert.match(page, /id="resource-type"/);
  assert.match(page, /id="selection-share"/);
  const pointer = require("../registry/catalog.json").entries.find((entry) => !entry.distributable);
  const detail = read(`library/${pointer.id}/index.html`);
  assert.ok(detail.includes(pointer.upstream.url));
  assert.match(detail, /Reference only/);
  assert.ok(!detail.includes('data-copy-resource'));
});

test("task guides and setup use the same canonical data", () => {
  for (const power of require("../powers/powers.json").powers) {
    const page = read(`powers/${power.id}/index.html`);
    for (const step of power.workflow) assert.ok(page.includes(step.title));
    assert.match(page, /Copy task prompt/);
    assert.match(page, /guided/i);
  }
  const setup = read("setup/index.html");
  assert.match(setup, /id="setup-agent"/);
  assert.match(setup, /--dry-run/);
});

test("public surfaces do not advertise unimplemented guarantees", () => {
  for (const file of ["index.html", "about/index.html", "enterprise/index.html", "setup/index.html", "guides/index.html", "playbooks/software-engineer/index.html", "llms.txt", "llms-full.txt", "okf/enterprise.md", "agent.json", ".well-known/mcp.json"]) {
    const page = read(file);
    assert.ok(!/100% Safe|7-Gate Static AST|immutable lockfile|cryptographic SHA-256 lockfile|CLI verifies SHA-256|code.{0,30}never leave/i.test(page), file);
  }
});

test("product navigation, resource links, and local assets resolve in the built site", () => {
  const catalog = require("../registry/catalog.json");
  const files = ["index.html", "library/index.html", "collections/index.html", ...require('../site/lib/editorial').collections.map(c => `collections/${c.id}/index.html`), "powers/index.html", "setup/index.html", "guides/index.html", "about/index.html", "for-agents/index.html", ...require("../powers/powers.json").powers.map(power => `powers/${power.id}/index.html`), ...catalog.entries.map(entry => `library/${entry.id}/index.html`), ...catalog.entries.filter(e=>e.type==='skill').map(e=>`skills/${e.id}/index.html`)];
  for (const file of files) {
    for (const match of read(file).matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
      const href = match[1].split('?')[0];
      if (/^[a-z]+:|^\/\//i.test(href) || !href) continue;
      const resolved = path.resolve(ROOT, "site/dist", path.dirname(file), href);
      assert.ok(resolved.startsWith(path.join(ROOT, "site/dist") + path.sep), `${file}: ${href}`);
      assert.ok(fs.existsSync(resolved), `${file}: missing ${href}`);
    }
  }
});

test("discovery metadata includes new routes and only actual MCP tools", () => {
  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /\/library\//);
  assert.match(sitemap, /\/collections\/debugging\//);
  assert.match(sitemap, /\/powers\/fix-a-bug\//);
  assert.match(sitemap, /\/library\/memory\/project-memory\//);
  assert.ok(!sitemap.includes('/library/obra-superpowers/systematic-debugging/'), 'Skill aliases use their existing canonical skill URL');
  const manifest = JSON.parse(read("agent.json"));
  assert.ok(manifest.endpoints.powers.endsWith("/powers.json"));
  const mcp = JSON.parse(read(".well-known/mcp.json"));
  assert.ok(mcp.tools.some((tool) => tool.name === "search_resources"));
  assert.ok(!mcp.tools.some((tool) => tool.name === "verify_security"));
});

test('collections reference actual resources and remain readable without scripts', () => {
  for (const collection of require('../site/lib/editorial').collections) {
    const page = read(`collections/${collection.id}/index.html`);
    assert.ok(page.includes(collection.reason));
    for (const id of collection.ids) assert.ok(page.includes(id), id);
    assert.match(page, /Browse this collection/);
  }
});

test('canonical skill pages expose usage, exact native text, related resources and preview commands', () => {
  const page = read('skills/obra-superpowers/systematic-debugging/index.html');
  assert.match(page, /id="resource-agent"/);
  assert.match(page, /--agent claude --dry-run/);
  assert.match(page, /data-copy-target="#native-file"/);
  assert.match(page, /Useful alongside this/);
  assert.match(page, /Where it goes/);
  assert.equal(read('skills/obra-superpowers/systematic-debugging/source.txt'), fs.readFileSync(path.join(ROOT, 'skills/obra-superpowers/systematic-debugging/SKILL.md'), 'utf8'));
  const pointer = read('skills/anthropic-official/frontend-design/index.html');
  assert.match(pointer, /Reference only/);
  assert.ok(!pointer.includes('data-copy-target="#native-file"'));
  assert.ok(!pointer.includes('id="resource-agent"'));
});

test('library facets have canonical metadata without pretending to know runtime compatibility', () => {
  const page = read('library/index.html');
  for (const name of ['category','source','availability','collection','sort']) assert.ok(page.includes(`id="resource-${name}"`));
  assert.match(page, /data-collections="[^"]*debugging/);
  assert.match(page, /data-availability="reference"/);
  assert.match(read('index.html'), /action="library\/index.html"/);
});

test('source freshness never substitutes the build date for missing source evidence', () => {
  const sources = read('sources/index.html');
  assert.match(sources, /Not recorded/);
  assert.ok(!sources.includes('Live verification status updated on every CI commit'));
});
