const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SVG = path.join(ROOT, "docs", "assets", "check-demo.svg");
const DEMO_SKILL = "supabase/supabase-postgres-best-practices";

const svg = fs.readFileSync(SVG, "utf8");
const { check } = require("../cli/lib/check");
const report = check(DEMO_SKILL);

test("the demo asset exists and is a closed SVG", () => {
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.trim().endsWith("</svg>"));
  assert.ok(svg.includes('role="img"'));
  assert.ok(!svg.includes("<script"));
});

test("it shows the real grade, token split, digest and license", () => {
  assert.match(svg, new RegExp(`${report.grade}\\s*\\(${report.score}/12\\)`));
  assert.match(svg, new RegExp(`${report.context.always_tokens} always`));
  assert.match(svg, new RegExp(`= ${report.context.total_tokens} tokens`));
  assert.ok(svg.includes(report.sha256.slice(0, 16)));
  assert.match(svg, />MIT</);
  assert.match(svg, />verified</);
});

test("it carries the real command and the honesty caveat", () => {
  assert.match(svg, new RegExp(`npx aidentity check ${DEMO_SKILL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  assert.match(svg, /not a runtime safety guarantee/);
});

test("no numbers were invented in the accessible description", () => {
  assert.match(svg, new RegExp(`grade ${report.grade}, ${report.context.total_tokens} tokens`));
  assert.match(svg, new RegExp(`scan ${report.scan}`));
});
