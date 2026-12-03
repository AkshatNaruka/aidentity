const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const { ensureSite, INDEX } = require("./helpers/ensure-site");
const positioning = require("../site/lib/positioning");

ensureSite();
const home = fs.readFileSync(INDEX, "utf8");

function sectionIndex(name) {
  return home.indexOf(`>${name}<`);
}

test("the hero leads with the canonical line and one command", () => {
  assert.match(home, /<h1>Check any AI skill<br>before you install it\.<\/h1>/);
  assert.match(home, /npx aidentity check \.\/path\/to\/SKILL\.md/);
  assert.match(home, /No install\. No account\. No network\. No writes\./);
  // The lead must not just repeat the headline.
  const lead = home.match(/<p class="product-lead">([\s\S]*?)<\/p>/)[1];
  assert.ok(!lead.includes(positioning.LINE), "lead repeats the headline");
});

test("copy is caveman-terse: no filler words in hero copy", () => {
  const hero = home.slice(0, home.indexOf("</section>"));
  for (const filler of ["revolutionary", "seamless", "supercharge", "delve", "leverage"]) {
    assert.ok(!hero.toLowerCase().includes(filler), `filler: ${filler}`);
  }
});

test("the demo is a real generated asset above the fold", () => {
  const demo = home.indexOf("assets/check-demo.svg");
  assert.ok(demo > 0, "missing demo image");
  assert.ok(demo < sectionIndex("One number"), "demo must be above the first section");
  assert.match(home, /Generated from the CLI, not a mockup/);
  assert.ok(fs.existsSync(path.join(ROOT, "site", "dist", "assets", "check-demo.svg")));
});

test("proof strip carries four real numbers", () => {
  for (const value of ["<strong>572</strong> graded", "<strong>531</strong> verified", "<strong>0</strong> critical findings", "<strong>2,173</strong> median tokens"]) {
    assert.ok(home.includes(value), value);
  }
  assert.ok(!/undefined|NaN/.test(home));
});

test("conversion sections appear in the right order", () => {
  const order = ["One number", "Four checks", "Numbers", "One command", "No catch", "Browse"];
  let last = -1;
  for (const name of order) {
    const at = sectionIndex(name);
    assert.ok(at > last, `${name} is missing or out of order`);
    last = at;
  }
  const reference = home.indexOf("What is Aidentity?");
  assert.ok(reference > last, "reference copy must come after the conversion sections");
});

test("measured evidence is bound to generated data, not hardcoded", () => {
  const report = fs.readFileSync(path.join(ROOT, "docs", "state-of-agent-skills.md"), "utf8");
  assert.match(home, /23\.2%/);
  assert.match(home, /Full report/);
  assert.match(report, /23\.2%/);
  assert.match(home, /node scripts\/build-state-report\.js/);
});

test("all caveats survive the rewrite", () => {
  for (const line of positioning.NOT_CLAIMED) {
    assert.ok(home.includes(line), `missing caveat: ${line.slice(0, 50)}`);
  }
  assert.match(home, /A local file is always labelled not scanned/);
});

test("no catch transparency is present", () => {
  for (const value of ["MIT code", "CC0 data", "No tracking", "No account", "No runtime network"]) {
    assert.ok(home.includes(value), value);
  }
  assert.match(home, /A listing is not an endorsement/);
});

test("the search form is preserved but below the hero", () => {
  const form = home.indexOf('action="library/index.html"');
  assert.ok(form > 0, "search form removed");
  assert.ok(form > sectionIndex("No catch"), "search form must be below the conversion sections");
});

// --- Swiss-grid system -----------------------------------------------------

test("the monochrome system and motion script are loaded last", () => {
  const css = home.indexOf("assets/minimal.css");
  const workbench = home.indexOf("assets/workbench.css");
  assert.ok(css > workbench, "minimal.css must override the legacy stylesheets");
  assert.match(home, /assets\/motion\.js/);
});

test("scroll reveal uses the 21st timing parameters", () => {
  const css = fs.readFileSync(path.join(ROOT, "site", "assets", "minimal.css"), "utf8");
  assert.match(css, /translateY\(24px\)/);
  assert.match(css, /\.5s ease-out/);
  assert.match(css, /\* \.12s/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.ok(home.includes("data-reveal"), "homepage must mark reveal targets");
  const js = fs.readFileSync(path.join(ROOT, "site", "assets", "motion.js"), "utf8");
  assert.match(js, /threshold: 0\.3/);
  assert.match(js, /unobserve/);
});

test("the stats marquee is present and pure CSS", () => {
  assert.match(home, /class="marquee"/);
  assert.match(home, /class="marquee-track"/);
  const css = fs.readFileSync(path.join(ROOT, "site", "assets", "minimal.css"), "utf8");
  assert.match(css, /@keyframes aid-marquee/);
});

test("navigation: thin top bar plus full index, every link kept", () => {
  assert.match(home, /class="top-nav"/);
  assert.match(home, /id="site-nav"/);
  for (const href of ["library/index.html", "leaderboard/index.html", "badges/index.html", "agents/index.html", "formats/index.html", "topics/index.html", "playbooks/index.html", "sources/index.html", "for-agents/index.html"]) {
    assert.ok(home.includes(href), `missing nav link ${href}`);
  }
});
