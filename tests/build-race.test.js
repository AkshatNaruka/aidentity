const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const TESTS = path.join(ROOT, "tests");

/**
 * site/build.js removes site/dist before renaming the new build into place.
 * If a test spawns that build while other test files are reading site/dist,
 * files vanish mid-read and CI fails with ENOENT on pages that do exist.
 *
 * npm test builds the site once up front; every test that needs the built
 * output must go through helpers/ensure-site.js, which reuses that build.
 */
test("no test file spawns site/build.js directly", () => {
  const files = fs.readdirSync(TESTS).filter((file) => file.endsWith(".test.js"));
  for (const file of files) {
    const text = fs.readFileSync(path.join(TESTS, file), "utf8");
    assert.ok(
      !/spawnSync\([^)]*site\/build\.js/.test(text),
      `${file} spawns a concurrent site build; use helpers/ensure-site.js`
    );
  }
});

test("the build helper is the only place that spawns site/build.js", () => {
  const helper = fs.readFileSync(path.join(TESTS, "helpers", "ensure-site.js"), "utf8");
  assert.match(helper, /spawnSync\(/);
  assert.match(helper, /\["site\/build\.js"\]/);
});

test("npm test and check-all.sh build the site before running tests", () => {
  const pkg = require("../package.json");
  assert.match(pkg.scripts.test, /^node site\/build\.js && node --test/);
  const gate = fs.readFileSync(path.join(ROOT, "scripts", "check-all.sh"), "utf8");
  assert.match(gate, /echo "→ build site"\nnode site\/build\.js\necho "→ tests"/);
});
