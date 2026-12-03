const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { check, formatReport, renderLocalBadge, CheckError, SIGNAL_TOTAL } = require("../cli/lib/check");
const { LINE } = require("../site/lib/positioning");

const ROOT = path.join(__dirname, "..");
const REGISTRY_ID = "supabase/supabase-postgres-best-practices";

function fixture(raw) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-check-"));
  fs.mkdirSync(path.join(dir, "demo-skill"), { recursive: true });
  fs.writeFileSync(path.join(dir, "demo-skill", "SKILL.md"), raw);
  return dir;
}

const COMPLETE_DESCRIPTION =
  "Use this skill when you need a complete demonstration of every structural signal a well-formed agent skill declares. " +
  "It is specific, it explains when to use it, and it exists only as a fixture.";

const COMPLETE_RAW = [
  "---",
  "name: demo-skill",
  `description: "${COMPLETE_DESCRIPTION}"`,
  "license: MIT",
  "---",
  "",
  "## Steps",
  "1. Do the first thing.",
  "```js",
  "console.log('example')",
  "```",
  "Verify the expected output and check that it matches.",
  "Handle error cases and troubleshoot failures.",
].join("\n");

test("checks a registry id without installing anything", () => {
  const report = check(REGISTRY_ID);
  assert.equal(report.source, "registry");
  assert.equal(report.id, REGISTRY_ID);
  assert.equal(report.grade, "B");
  assert.equal(report.scan, "verified");
  assert.equal(report.verified, true);
  assert.ok(report.sha256);
  assert.match(report.badge, /^\[!\[/);
  assert.ok(report.badge.includes(REGISTRY_ID));
});

test("checks a local SKILL.md and never claims a security scan", () => {
  const dir = fixture(COMPLETE_RAW);
  try {
    const report = check(path.join(dir, "demo-skill", "SKILL.md"));
    assert.equal(report.source, "local");
    assert.equal(report.name, "demo-skill");
    assert.equal(report.score, SIGNAL_TOTAL);
    assert.equal(report.grade, "A");
    assert.equal(report.scan, "not scanned (local file)");
    assert.equal(report.verified, false);
    assert.equal(report.sha256, null);
    assert.equal(report.badge, null);
    assert.match(report.note, /No security scan/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("accepts a skill directory as well as a file", () => {
  const dir = fixture(COMPLETE_RAW);
  try {
    const byFile = check(path.join(dir, "demo-skill", "SKILL.md"));
    const byDir = check(path.join(dir, "demo-skill"));
    assert.deepEqual(byDir, byFile);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("is deterministic across two runs", () => {
  const dir = fixture(COMPLETE_RAW);
  try {
    assert.deepEqual(check(path.join(dir, "demo-skill")), check(path.join(dir, "demo-skill")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context split always adds up", () => {
  for (const id of [REGISTRY_ID, "mattpocock/productivity/teach"]) {
    const { always_tokens: a, body_tokens: b, total_tokens: t } = check(id).context;
    assert.equal(a + b, t, id);
  }
});

test("index-only entries report unscanned and ungraded", () => {
  const report = check("anthropic-official/docx");
  assert.equal(report.grade, null);
  assert.equal(report.context, null);
  assert.match(report.scan, /unscanned/);
  assert.match(report.note, /never scanned/);
});

test("never writes to disk", () => {
  const dir = fixture(COMPLETE_RAW);
  try {
    const target = path.join(dir, "demo-skill");
    const before = fs.readdirSync(target).sort();
    check(target);
    assert.deepEqual(fs.readdirSync(target).sort(), before);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("missing target fails with exit code 2", () => {
  assert.throws(() => check("/definitely/not/a/skill"), (error) => {
    assert.ok(error instanceof CheckError);
    assert.equal(error.code, 2);
    return true;
  });
});

test("ambiguous names are rejected with a useful message", () => {
  assert.throws(() => check("test-driven-development"), (error) => {
    assert.ok(error instanceof CheckError);
    assert.match(error.message, /matches 2 skills/);
    return true;
  });
});

test("empty target is rejected", () => {
  assert.throws(() => check(""), (error) => error instanceof CheckError && error.code === 2);
});

test("plain report contains grade, cost, license and scan, with no safety claim", () => {
  const out = formatReport(check(REGISTRY_ID));
  for (const label of ["name", "grade", "missing", "context", "license", "scan", "badge"]) {
    assert.match(out, new RegExp(`^${label}`, "m"), label);
  }
  assert.ok(!/100% safe|guaranteed safe/i.test(out));
  assert.match(out, /not a runtime safety guarantee/);
});

test("local badge SVG is valid and carries the grade", () => {
  const svg = renderLocalBadge(check(REGISTRY_ID));
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.trim().endsWith("</svg>"));
  assert.ok(svg.includes("B · 808 tok"));
  assert.ok(!svg.includes("<script"));
});

test("the command's positioning stays consistent", () => {
  assert.equal(LINE, "Check any AI skill before you install it.");
  const help = fs.readFileSync(path.join(ROOT, "cli", "index.js"), "utf8");
  assert.match(help, /case "check":/);
  assert.match(help, /aidentity check <path\|id>/);
});
