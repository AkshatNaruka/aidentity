const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(ROOT, "site", "assets", "minimal.css"), "utf8");
const layout = fs.readFileSync(path.join(ROOT, "site", "build.js"), "utf8");
const shell = fs.readFileSync(path.join(ROOT, "site", "lib", "shell.js"), "utf8");

test("no accent colors: only black, white and neutral grays", () => {
  // Any hex colour must be a neutral (R=G=B).
  const hexes = [...css.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map((m) => m[1]);
  for (const hex of hexes) {
    const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
    const r = full.slice(0, 2), g = full.slice(2, 4), b = full.slice(4, 6);
    assert.equal(r.toLowerCase(), g.toLowerCase(), `${hex} is not neutral`);
    assert.equal(g.toLowerCase(), b.toLowerCase(), `${hex} is not neutral`);
  }
  assert.ok(!/rgb\s*\(/i.test(css), "no rgb() colours");
  assert.ok(!/hsl\s*\(/i.test(css), "no hsl() colours");
});

test("dark-mode OS preference is neutralised to the same light scheme", () => {
  assert.match(css, /prefers-color-scheme: dark/);
  assert.match(css, /color-scheme: light/);
});

test("headings are plain: no italics, one type family, no radius", () => {
  assert.match(css, /font-style: normal !important/);
  assert.match(css, /--serif: var\(--sans\)/);
  assert.match(css, /--radius: 0px/);
  assert.ok(!css.includes("text-shadow"));
  assert.ok(!css.includes("box-shadow: 0"));
});

test("motion respects reduced motion and never hides content permanently", () => {
  const js = fs.readFileSync(path.join(ROOT, "site", "assets", "motion.js"), "utf8");
  assert.match(js, /prefers-reduced-motion/);
  assert.match(js, /is-visible/);
  assert.match(js, /window\.addEventListener\("load"/);
  assert.match(js, /setTimeout/);
});

test("the site is built before tests run", () => {
  const pkg = require("../package.json");
  assert.match(pkg.scripts.test, /^node site\/build\.js && node --test/);
  const gate = fs.readFileSync(path.join(ROOT, "scripts", "check-all.sh"), "utf8");
  assert.match(gate, /echo "→ build site"\nnode site\/build\.js\necho "→ tests"/);
});

test("no test file reads site/dist at module load without a build guard", () => {
  const files = fs.readdirSync(path.join(ROOT, "tests")).filter((f) => f.endsWith(".test.js"));
  for (const file of files) {
    const text = fs.readFileSync(path.join(ROOT, "tests", file), "utf8");
    const top = text.slice(0, text.indexOf("\ntest(") > 0 ? text.indexOf("\ntest(") : 600);
    if (/site\s*,\s*"dist"|site\/dist/.test(top)) {
      assert.ok(text.includes("ensureSite"), `${file} reads site/dist without ensureSite()`);
    }
  }
});

test("minimal.css and motion.js are emitted by the build", () => {
  assert.match(layout, /assets\/minimal\.css/);
  assert.match(layout, /assets\/motion\.js/);
  assert.match(layout, /"minimal\.css", "motion\.js"/);
});

test("the shell keeps the DOM hooks product.js depends on", () => {
  for (const hook of ["id=\"site-head\"", "id=\"site-nav\"", "id=\"nav-mobile-toggle\"", "class=\"product-footer\""]) {
    assert.ok(shell.includes(hook), hook);
  }
  assert.match(shell, /aria-controls="site-nav"/);
  assert.match(shell, /header \+= nav/);
});

test("all previous navigation destinations survive the redesign", () => {
  const catalog = require("../registry/catalog.json");
  const rendered = require("../site/lib/shell")({ p: "", page: "home", catalog, esc: (v) => v, repo: "https://github.com/x/y" });
  const markup = rendered.header + rendered.footer;
  for (const href of ["library/index.html", "collections/index.html", "powers/index.html", "agents/index.html", "formats/index.html", "topics/index.html", "setup/index.html", "download/index.html", "playbooks/index.html", "guides/index.html", "leaderboard/index.html", "badges/index.html", "sources/index.html", "for-agents/index.html", "about/index.html", "catalog.json", "llms.txt", "llms-full.txt", "feed.xml"]) {
    assert.ok(markup.includes(href), `missing ${href}`);
  }
});
