const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const quality = require("../scripts/lib/quality");
const badge = require("../cli/lib/badge");
const registry = require("../registry/skills.json");

const ROOT = path.join(__dirname, "..");

function fixture(raw, frontmatter, dirName = "demo-skill") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-quality-"));
  try {
    return quality.scoreSkill({ frontmatter, raw, skillDir: dir, dirName });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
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

test("a complete skill scores twelve out of twelve", () => {
  const result = fixture(COMPLETE_RAW, {
    name: "demo-skill",
    description: COMPLETE_DESCRIPTION,
    license: "MIT",
  });
  assert.equal(result.score, 12);
  assert.equal(result.grade, "A");
  assert.deepEqual(result.missing, []);
});

test("a bare skill grades low and reports what is missing", () => {
  const result = fixture("---\nname: bare\n---\nDo the thing.", { name: "bare" }, "bare");
  assert.ok(result.score <= 4, `expected <= 4, got ${result.score}`);
  assert.ok(["D", "F"].includes(result.grade));
  assert.ok(result.missing.includes("trigger"));
});

test("grading is deterministic", () => {
  const first = fixture(COMPLETE_RAW, {
    name: "demo-skill",
    description: COMPLETE_DESCRIPTION,
    license: "MIT",
  });
  const second = fixture(COMPLETE_RAW, {
    name: "demo-skill",
    description: COMPLETE_DESCRIPTION,
    license: "MIT",
  });
  assert.deepEqual(first, second);
});

test("grade thresholds are ordered and cover every score", () => {
  const mins = quality.GRADES.map((entry) => entry.min);
  assert.deepEqual(mins, [...mins].sort((a, b) => b - a));
  for (let score = 0; score <= 12; score += 1) {
    assert.ok(["A", "B", "C", "D", "F"].includes(quality.gradeFor(score)), `score ${score}`);
  }
  assert.equal(quality.gradeFor(12), "A");
  assert.equal(quality.gradeFor(0), "F");
});

test("every registry grade matches its score", () => {
  for (const entry of registry.skills.filter((skill) => skill.quality)) {
    assert.equal(entry.quality.grade, quality.gradeFor(entry.quality.score), entry.id);
    assert.ok(entry.quality.score >= 0 && entry.quality.score <= 12, entry.id);
  }
});

test("context cost always adds up", () => {
  for (const entry of registry.skills.filter((skill) => skill.context)) {
    const { always_tokens: always, body_tokens: body, total_tokens: total } = entry.context;
    assert.equal(always + body, total, entry.id);
    assert.ok(total > 0, entry.id);
  }
});

test("index-only entries carry no grade and no context cost", () => {
  for (const entry of registry.skills.filter((skill) => !skill.distributable)) {
    assert.equal(entry.quality, null, entry.id);
    assert.equal(entry.context, null, entry.id);
    assert.equal(entry.indexed_only, true, entry.id);
    assert.equal(entry.install, null, entry.id);
  }
});

test("grade distribution covers the whole registry", () => {
  const sum = Object.values(registry.by_grade).reduce((a, b) => a + b, 0);
  assert.equal(sum, registry.total);
  assert.equal(registry.by_grade.unscored, registry.indexed_only);
});

test("every hosted skill has a badge on disk after a site build", () => {
  const dir = path.join(ROOT, "site", "dist", "badge");
  if (!fs.existsSync(dir)) return; // site not built in this checkout
  const hosted = registry.skills.filter((skill) => skill.distributable && skill.quality);
  for (const skill of hosted) {
    assert.ok(fs.existsSync(path.join(dir, `${skill.id}.svg`)), skill.id);
  }
});

test("badges are valid, honest SVG", () => {
  const svg = badge.renderBadge({ grade: "A", tokens: 2100 });
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.trim().endsWith("</svg>"));
  assert.ok(svg.includes("A · 2.1k tok"));
  assert.ok(!svg.includes("<script"));

  const indexed = badge.renderBadge({ grade: null, indexedOnly: true });
  assert.ok(indexed.includes("indexed"));
  assert.ok(!indexed.includes(" tok"));
});

test("badge markdown points at the badge and the skill page", () => {
  const markdown = badge.badgeMarkdown("supabase/thing", { grade: "B", tokens: 808 });
  assert.ok(markdown.startsWith("[!["));
  assert.ok(markdown.includes(badge.badgeUrl("supabase/thing")));
  assert.ok(markdown.includes(badge.skillUrl("supabase/thing")));
});

test("badge URLs respect an overridden site origin", () => {
  const site = "http://localhost:4173";
  assert.equal(badge.badgeUrl("a/b", site), "http://localhost:4173/badge/a/b.svg");
  assert.ok(badge.badgeMarkdown("a/b", { grade: "C", tokens: 10, site }).includes(site));
});

test("token formatting stays compact", () => {
  assert.equal(badge.formatTokens(0), "?");
  assert.equal(badge.formatTokens(640), "640");
  assert.equal(badge.formatTokens(2100), "2.1k");
  assert.equal(badge.formatTokens(42000), "42k");
});

test("badge text is XML-escaped", () => {
  assert.equal(badge.escapeXml('a<b&"c"'), "a&lt;b&amp;&quot;c&quot;");
});
