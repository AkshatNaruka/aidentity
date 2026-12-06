const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const ACTION = path.join(ROOT, "action.yml");
const yaml = fs.readFileSync(ACTION, "utf8");

/** The node gate embedded in the action, extracted so it can be exercised. */
const gate = (() => {
  const match = yaml.match(/node -e '([\s\S]*?)'\s*\|\| status=\$\?/);
  assert.ok(match, "action should embed a node gate");
  return match[1];
})();

function runGate(report, minGrade = "", budget = "") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-action-"));
  const json = path.join(dir, "report.json");
  const md = path.join(dir, "report.md");
  fs.writeFileSync(json, JSON.stringify(report));
  const result = spawnSync(process.execPath, ["-e", gate], {
    env: { ...process.env, AI_REPORT_JSON: json, AI_REPORT_MD: md, AI_MIN_GRADE: minGrade, AI_BUDGET: budget },
    encoding: "utf8",
  });
  const output = fs.readFileSync(md, "utf8");
  fs.rmSync(dir, { recursive: true, force: true });
  return { code: result.status, output };
}

const REPORT = (grade, tokens) => ({
  name: "demo-skill",
  grade,
  score: 9,
  missing: ["verification"],
  context: { total_tokens: tokens },
});

test("the action is a composite that documents its inputs and output", () => {
  assert.match(yaml, /^name: Aidentity skill check/m);
  assert.match(yaml, /using: composite/);
  for (const input of ["path:", "min-grade:", "budget:", "strict:", "version:"]) {
    assert.ok(yaml.includes(`  ${input}`), `missing input ${input}`);
  }
  assert.match(yaml, /outputs:\n  report:/);
});

test("the action does not interpolate inputs into the shell script", () => {
  const runBlock = yaml.slice(yaml.indexOf("run: |"));
  assert.doesNotMatch(runBlock, /\$\{\{\s*inputs\./);
  // Every input is passed through env instead.
  assert.equal((yaml.match(/\$\{\{\s*inputs\./g) || []).length, 5);
});

test("a grade below the minimum fails the gate", () => {
  const { code, output } = runGate(REPORT("C", 800), "B");
  assert.equal(code, 1);
  assert.match(output, /grade C is below B/);
  assert.match(output, /❌/);
});

test("a passing grade and budget exit zero", () => {
  const { code, output } = runGate(REPORT("A", 800), "B", "1200");
  assert.equal(code, 0);
  assert.match(output, /✅ Passed/);
});

test("an over-budget skill fails even with a good grade", () => {
  const { code, output } = runGate(REPORT("A", 3000), "", "1200");
  assert.equal(code, 1);
  assert.match(output, /3000 tokens exceeds 1200/);
});

test("the action writes both a report output and the job summary", () => {
  assert.match(yaml, /GITHUB_STEP_SUMMARY/);
  assert.match(yaml, /GITHUB_OUTPUT/);
  assert.match(yaml, /report<<AIDENTITY_REPORT_EOF/);
  assert.match(yaml, /skills\.lock/);
  assert.match(yaml, /--min-grade/);
  assert.match(yaml, /--budget/);
});
