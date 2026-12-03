const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const positioning = require("../site/lib/positioning");

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

/** Non-JS surfaces copy the line verbatim. */
const LITERAL_SURFACES = [
  "POSITIONING.md",
  "package.json",
  "CITATION.cff",
  "README.md",
  "docs/launch-kit.md",
  "docs/launch/2026-11-28-launch-kit.md",
];

/** Site code reads the exported constants instead of duplicating prose. */
const CODE_SURFACES = [
  "site/build.js",
  "site/lib/discovery.js",
  "site/lib/product.js",
  "site/lib/schema.js",
];

test("every live surface carries the same line", () => {
  for (const file of LITERAL_SURFACES) {
    assert.ok(read(file).includes(positioning.LINE), `${file}: missing the canonical line`);
  }
  assert.ok(read("site/lib/positioning.js").includes(positioning.LINE));
  for (const file of CODE_SURFACES) {
    const text = read(file);
    assert.ok(
      /positioning\.(LINE|SHORT|MACHINE_SHORT|TITLE|CLAUSES|MACHINE_CLAUSES)/.test(text),
      `${file}: does not read the canonical constant`
    );
  }
});

test("site surfaces import the positioning module", () => {
  for (const file of ["site/build.js", "site/lib/discovery.js", "site/lib/product.js", "site/lib/schema.js"]) {
    assert.match(read(file), /require\(["'].*positioning["']\)/, `${file} does not import positioning`);
  }
});

test("no stale counts appear in live surfaces", () => {
  // Dated research and design docs are historical records and are excluded.
  const live = [
    "package.json",
    "README.md",
    "CITATION.cff",
    "site/build.js",
    "site/lib/discovery.js",
    "site/lib/product.js",
    "site/lib/schema.js",
    "docs/launch-kit.md",
    "docs/launch/2026-11-28-launch-kit.md",
  ];
  const stale = ["394 skills", "534 skills", "526 skills", "507 installable", "31 sources"];
  for (const file of live) {
    const text = read(file);
    for (const value of stale) {
      assert.ok(!text.includes(value), `${file}: stale "${value}"`);
    }
  }
});

test("the README leads with the directory, task paths and install", () => {
  const readme = read("README.md");
  const pitchAt = readme.indexOf(positioning.LINE);
  const tasksAt = readme.indexOf("## Start with a task");
  const installAt = readme.indexOf("## Install any skill");
  const referenceAt = readme.indexOf("## Reference");
  assert.ok(pitchAt >= 0, "missing pitch");
  assert.ok(tasksAt > pitchAt, "task paths must follow the pitch");
  assert.ok(installAt > tasksAt, "install must follow the task paths");
  assert.ok(installAt < referenceAt, "install must be above the Reference divider");
  assert.ok(readme.indexOf("tasks/research/") > tasksAt, "research task must be listed");
  assert.ok(readme.indexOf("What we don't claim") < referenceAt, "caveats must be above Reference");
  assert.match(readme, /online directory for AI agent skills/);
});

test("the no-catch and caveat copy is preserved", () => {
  assert.match(positioning.NO_CATCH, /CC0/);
  assert.match(positioning.NO_CATCH, /no tracking/);
  assert.equal(positioning.NOT_CLAIMED.length, 5);
  for (const line of positioning.NOT_CLAIMED) assert.ok(line.length > 40);
});

test("proof points lead with discovery, then trust and install", () => {
  assert.deepEqual(
    positioning.PROOF.map((p) => p.label),
    ["Find", "Grade", "Scan", "Install"]
  );
  assert.ok(positioning.PROOF[0].text.includes("task"));
});
