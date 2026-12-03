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
  assert.match(home, /<h1>Check any AI skill<br><em>before you install it\.<\/em><\/h1>/);
  assert.match(home, /npx aidentity check \.\/path\/to\/SKILL\.md/);
  assert.match(home, /No install\. No account\. No network\. No writes\./);
  // The lead paragraph must not just repeat the headline.
  const lead = home.match(/<p class="product-lead">([\s\S]*?)<\/p>/)[1];
  assert.ok(!lead.includes(positioning.LINE), "lead repeats the headline");
});

test("the demo is a real generated asset above the fold", () => {
  const demo = home.indexOf("assets/check-demo.svg");
  assert.ok(demo > 0, "missing demo image");
  assert.ok(demo < home.indexOf("The problem"), "demo must be above The problem");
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
  const order = ["The problem", "What you get", "Measured", "Try it in 30 seconds", "No catch", "Browse the library"];
  let last = -1;
  for (const name of order) {
    const at = sectionIndex(name);
    assert.ok(at > last, `${name} is missing or out of order`);
    last = at;
  }
  const reference = home.indexOf("What is Aidentity?");
  assert.ok(reference > last, "the library reference copy must come after the conversion sections");
});

test("measured evidence is bound to generated data, not hardcoded", () => {
  const report = fs.readFileSync(path.join(ROOT, "docs", "state-of-agent-skills.md"), "utf8");
  assert.match(home, /Only 23\.2% of the skills we scanned declare a license/);
  assert.match(home, /State of Agent Skills report/);
  assert.match(report, /Only|\*\*23\.2%\*\*|23\.2%/);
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
  assert.ok(form > home.indexOf("No catch"), "search form must be below the conversion sections");
});
