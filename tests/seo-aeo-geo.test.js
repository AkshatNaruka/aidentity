const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "site", "dist");

const build = spawnSync(process.execPath, ["site/build.js"], { cwd: ROOT, encoding: "utf8" });
assert.equal(build.status, 0, build.stderr);

const read = (file) => fs.readFileSync(path.join(DIST, file), "utf8");

function walkHtml(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkHtml(p));
    else if (entry.name.endsWith(".html")) out.push(path.relative(DIST, p));
  }
  return out;
}

const allHtml = walkHtml(DIST);

function jsonLdScripts(html) {
  return [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
}

function mainBody(html) {
  const m = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  return m ? m[1].trim() : "";
}

const sampledPages = [
  "index.html",
  "library/index.html",
  "collections/index.html",
  "collections/debugging/index.html",
  "powers/index.html",
  "powers/fix-a-bug/index.html",
  "playbooks/index.html",
  "playbooks/software-engineer/index.html",
  "skills/obra-superpowers/systematic-debugging/index.html",
  "guides/index.html",
  "about/index.html",
  "enterprise/index.html",
  "download/index.html",
  "agents/index.html",
  "agents/claude-code/index.html",
  "formats/index.html",
  "formats/skills/index.html",
  "topics/index.html",
  "topics/security/index.html",
];

test("sampled pages have valid JSON-LD", () => {
  for (const file of sampledPages) {
    const scripts = jsonLdScripts(read(file));
    assert.ok(scripts.length > 0, `${file}: no JSON-LD`);
    for (const s of scripts) assert.doesNotThrow(() => JSON.parse(s), `${file}: invalid JSON-LD`);
  }
});

test("homepage includes Organization, WebSite, SoftwareApplication, and Dataset", () => {
  const home = read("index.html");
  for (const type of ["Organization", "WebSite", "SoftwareApplication", "Dataset"]) {
    assert.match(home, new RegExp(`"@type"\\s*:\\s*"${type}"`), type);
  }
});

test("no page emits retired SearchAction or HowTo schema", () => {
  for (const file of allHtml) {
    const scripts = jsonLdScripts(read(file));
    for (const s of scripts) {
      assert.ok(!s.includes("SearchAction"), `${file}: SearchAction in JSON-LD`);
      assert.ok(!s.includes("HowTo"), `${file}: HowTo in JSON-LD`);
    }
  }
});

test("non-home sampled pages include BreadcrumbList", () => {
  for (const file of sampledPages) {
    if (file === "index.html") continue;
    assert.ok(read(file).includes("BreadcrumbList"), `${file}: no BreadcrumbList`);
  }
});

test("about and enterprise have distinct main bodies", () => {
  assert.notEqual(mainBody(read("about/index.html")), mainBody(read("enterprise/index.html")));
});

test("library skill alias is noindex with canonical to skills", () => {
  const html = read("library/obra-superpowers/systematic-debugging/index.html");
  assert.match(html, /noindex\s*,\s*follow/i);
  assert.match(html, /\/skills\/obra-superpowers\/systematic-debugging\//);
});

test("canonical skill page has markdown alternate and no heading skip", () => {
  const html = read("skills/obra-superpowers/systematic-debugging/index.html");
  assert.match(html, /<link[^>]*rel=["']alternate["'][^>]*type=["']text\/markdown["']/i);
  const m = html.match(/class=["'][^"']*native-content[^"']*["'][^>]*>([\s\S]*?)<\/(?:section|div|article)>/i);
  const block = m ? m[1] : html;
  if (/<h5/i.test(block)) assert.match(block, /<h[34]/i);
});

test("roles and courses index have refresh and noindex", () => {
  for (const file of ["roles/index.html", "courses/index.html"]) {
    const html = read(file);
    assert.match(html, /http-equiv=["']refresh["']/i);
    assert.match(html, /noindex/i);
  }
});

test("404 has noindex", () => {
  assert.match(read("404.html"), /noindex/i);
});

test("meta descriptions are <= 160 chars", () => {
  for (const file of allHtml) {
    for (const m of read(file).matchAll(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/gi)) {
      assert.ok(m[1].length <= 160, `${file}: ${m[1].length}`);
    }
    for (const m of read(file).matchAll(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/gi)) {
      assert.ok(m[1].length <= 160, `${file}: ${m[1].length}`);
    }
  }
});

test("llms.txt is small and references key files", () => {
  const buf = fs.readFileSync(path.join(DIST, "llms.txt"));
  assert.ok(buf.byteLength <= 30000);
  const text = buf.toString("utf8");
  for (const ref of ["llms-full.txt", "catalog.json", "pricing.md", "agent.json", "/agents/"]) assert.ok(text.includes(ref), ref);
});

test("llms-full.txt exists and covers skills and non-skill resources", () => {
  const text = read("llms-full.txt");
  assert.match(text, /skill/i);
  assert.match(text, /power|agent|format|topic|collection/i);
});

test("robots.txt has required directives", () => {
  const text = read("robots.txt");
  assert.ok(text.startsWith("User-agent: *"));
  for (const bot of ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "Bingbot", "Googlebot", "meta-webindexer"]) {
    assert.ok(new RegExp(bot, "i").test(text), bot);
  }
  assert.match(text, /Sitemap/i);
  assert.match(text, /LLMs-Txt/i);
});

test("feed.xml and feed.json are valid", () => {
  const xml = read("feed.xml");
  assert.match(xml, /<rss|<feed/i);
  JSON.parse(read("feed.json"));
});

test("sitemap includes and excludes expected paths", () => {
  const sm = read("sitemap.xml");
  for (const p of ["/download/", "/agents/claude-code/", "/formats/skills/", "/topics/security/"]) assert.ok(sm.includes(p), p);
  assert.ok(!sm.includes("/library/obra-superpowers/systematic-debugging/"));
  assert.ok(!sm.includes("/roles/"));
});

test("honesty guardrails hold", () => {
  const files = ["ai.txt", "okf/index.md", "okf/security.md", "openapi.json", ".well-known/ai-catalog.json", ".well-known/ai-plugin.json", "llms.txt", "llms-full.txt"];
  for (const file of files) {
    const text = read(file);
    assert.ok(!/7-gate|7-Gate|100% Safe/i.test(text), file);
  }
});

test("relative links resolve in hub pages", () => {
  const roots = ["agents", "formats", "topics", "sources"];
  const files = allHtml.filter((f) => roots.some((r) => f === `${r}/index.html` || f.startsWith(`${r}/`)));
  for (const file of files) {
    for (const m of read(file).matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
      const href = m[1].split("?")[0];
      if (/^[a-z]+:|^\/\//i.test(href) || !href) continue;
      const resolved = path.resolve(DIST, path.dirname(file), href);
      assert.ok(resolved.startsWith(DIST + path.sep), `${file}: ${href}`);
      assert.ok(fs.existsSync(resolved), `${file}: missing ${href}`);
    }
  }
});
