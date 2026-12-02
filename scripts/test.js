#!/usr/bin/env node

/**
 * Zero-dependency tests for the parts that must not silently break:
 * retrieval, the install lifecycle, and the manifest.
 *
 *   node scripts/test.js
 */

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const { search, recommend, suggest, defaults, registry } = require("../cli/lib/search");
const {
  installSkills,
  listInstalled,
  removeSkill,
  updateSkills,
  doctor,
  contentHash,
} = require("../cli/lib/installed");

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.log(`  FAIL ${name}`);
    console.log(`       ${error.message}`);
  }
}

function workspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-test-"));
  fs.mkdirSync(path.join(dir, ".claude", "skills"), { recursive: true });
  return dir;
}

// ---------------------------------------------------------------------------
console.log("\nretrieval");

test("multi-word query returns the obvious skill", () => {
  const results = search("postgres migrations", 5);
  assert.ok(results.length > 0, "expected results");
  assert.ok(
    results.some((entry) => /postgres|supabase/.test(entry.id)),
    `expected a postgres skill, got ${results.map((r) => r.id).join(", ")}`
  );
});

test("code review ranks a code-review skill first", () => {
  const [first] = search("code review", 3);
  assert.ok(first, "expected a result");
  assert.ok(/code-review|review/.test(first.id), `got ${first.id}`);
});

test("synonyms bridge the vocabulary gap", () => {
  const results = search("k8s cluster", 5);
  assert.ok(results.length > 0, "expected results for a synonym-only query");
});

test("every result explains why it matched", () => {
  const results = search("animate a react component", 3);
  assert.ok(results.length > 0);
  for (const entry of results) assert.ok(entry.why.length > 0, `${entry.id} has no reason`);
});

test("empty query returns nothing rather than everything", () => {
  assert.deepStrictEqual(search("", 5), []);
});

test("nonsense query returns nothing", () => {
  assert.deepStrictEqual(search("zzqxvbnm", 5), []);
});

test("did-you-mean finds a near miss", () => {
  const suggestions = suggest("kubernetis", 5);
  assert.ok(suggestions.length > 0, "expected suggestions");
});

test("browse defaults are installable and stable", () => {
  const list = defaults(12);
  assert.strictEqual(list.length, 12);
  for (const entry of list) {
    assert.ok(entry.distributable, `${entry.id} is not installable`);
    assert.strictEqual(entry.status, "stable");
  }
});

// ---------------------------------------------------------------------------
console.log("\nrecommendation");

test("postgres migrations routes to the data bundle", () => {
  const result = recommend("postgres migrations", 4);
  assert.ok(result.bundle, "expected a bundle");
  assert.strictEqual(result.bundle.slug, "data-ai");
});

test("expo task routes to the mobile bundle", () => {
  const result = recommend("build a mobile app with expo", 4);
  assert.ok(result.bundle);
  assert.strictEqual(result.bundle.slug, "mobile-app");
});

test("a task with no bundle does not invent one", () => {
  const result = recommend("water the plants", 4);
  assert.strictEqual(result.bundle, null);
});

test("bundle reports its context cost", () => {
  const result = recommend("postgres migrations", 4);
  assert.ok(result.bundle.tokens > 0, "expected a token estimate");
});

// ---------------------------------------------------------------------------
console.log("\ninstall lifecycle");

const dir = workspace();
const skill = registry.skills.find((entry) => entry.id === "supabase/supabase-postgres-best-practices");

test("install writes the skill and a manifest", () => {
  const result = installSkills([skill], { agentKey: "claude", cwd: dir, allSkills: registry.skills });
  assert.strictEqual(result.installed.length, 1);
  assert.strictEqual(result.failed.length, 0);
  assert.ok(fs.existsSync(path.join(dir, ".claude/skills/supabase-postgres-best-practices/SKILL.md")));
  assert.ok(fs.existsSync(path.join(dir, ".aidentity/installed.json")));
});

test("installed entry is intact", () => {
  const items = listInstalled({ cwd: dir });
  assert.strictEqual(items.length, 1);
  assert.strictEqual(items[0].status, "ok");
});

test("installing twice without force is refused, not silently overwritten", () => {
  const result = installSkills([skill], { agentKey: "claude", cwd: dir, allSkills: registry.skills });
  assert.strictEqual(result.failed.length, 1);
  assert.match(result.failed[0].error, /already exists/);
});

test("doctor reports a healthy workspace", () => {
  const report = doctor({ cwd: dir });
  assert.strictEqual(report.healthy, true);
  assert.ok(report.agents.some((agent) => agent.agent === "claude"));
});

test("tampering is detected", () => {
  const file = path.join(dir, ".claude/skills/supabase-postgres-best-practices/SKILL.md");
  fs.appendFileSync(file, "\n<!-- tampered -->\n");
  const items = listInstalled({ cwd: dir });
  assert.strictEqual(items[0].status, "modified");
});

test("update repairs a tampered install", () => {
  const results = updateSkills({ cwd: dir, registry });
  assert.strictEqual(results[0].status, "repaired");
  assert.strictEqual(listInstalled({ cwd: dir })[0].status, "ok");
});

test("update is a no-op when nothing changed", () => {
  const results = updateSkills({ cwd: dir, registry });
  assert.strictEqual(results[0].status, "current");
});

test("remove deletes the files and the manifest entry", () => {
  removeSkill({ id: skill.id, cwd: dir });
  assert.strictEqual(listInstalled({ cwd: dir }).length, 0);
  assert.ok(!fs.existsSync(path.join(dir, ".claude/skills/supabase-postgres-best-practices")));
});

test("content hash is path independent", () => {
  const source = path.join(__dirname, "..", path.dirname(skill.path));
  const copy = path.join(dir, "elsewhere");
  fs.cpSync(source, copy, { recursive: true });
  assert.strictEqual(contentHash(source), contentHash(copy));
});

// ---------------------------------------------------------------------------
console.log("\nregistry integrity");

test("every installable skill has a path that exists", () => {
  const root = path.join(__dirname, "..");
  for (const entry of registry.skills.filter((skill) => skill.distributable)) {
    assert.ok(entry.path, `${entry.id} has no path`);
    assert.ok(fs.existsSync(path.join(root, entry.path)), `${entry.id} points at a missing file`);
  }
});

test("every index-only skill says where to read it", () => {
  for (const entry of registry.skills.filter((skill) => !skill.distributable)) {
    assert.ok(entry.upstream || entry.source.url, `${entry.id} has no upstream`);
  }
});

test("ids are unique", () => {
  const ids = registry.skills.map((entry) => entry.id);
  assert.strictEqual(new Set(ids).size, ids.length);
});

test("context cost is recorded for hosted skills", () => {
  const hosted = registry.skills.filter((entry) => entry.distributable);
  const withTokens = hosted.filter((entry) => entry.tokens > 0);
  assert.ok(withTokens.length / hosted.length > 0.95, "expected token estimates on hosted skills");
});

// ---------------------------------------------------------------------------
console.log("\nquality grading");

const quality = require("./lib/quality");
const badge = require("../cli/lib/badge");

test("a complete skill scores 12 out of 12", () => {
  const description =
    "Use this skill when you need a complete demonstration of every structural signal a well-formed agent skill declares. " +
    "It is specific, it explains when to use it, and it exists only as a fixture.";
  const raw = [
    "---",
    "name: demo-skill",
    `description: "${description}"`,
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-skill-"));
  try {
    const result = quality.scoreSkill({
      frontmatter: { name: "demo-skill", description, license: "MIT" },
      raw,
      skillDir: dir,
      dirName: "demo-skill",
    });
    assert.strictEqual(result.score, 12, `expected 12, got ${result.score} missing ${result.missing}`);
    assert.strictEqual(result.grade, "A");
    assert.deepStrictEqual(result.missing, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a bare skill scores low", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-skill-"));
  try {
    const result = quality.scoreSkill({
      frontmatter: { name: "bare" },
      raw: "---\nname: bare\n---\nDo the thing.",
      skillDir: dir,
      dirName: "bare",
    });
    assert.ok(result.score <= 4, `expected <=4, got ${result.score}`);
    assert.ok(["D", "F"].includes(result.grade), `unexpected grade ${result.grade}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("grading is deterministic and bounded", () => {
  for (const entry of registry.skills.filter((skill) => skill.quality)) {
    const again = quality.gradeFor(entry.quality.score);
    assert.strictEqual(entry.quality.grade, again, `${entry.id} grade does not match its score`);
    assert.ok(entry.quality.score >= 0 && entry.quality.score <= 12, `${entry.id} score out of range`);
  }
});

test("grade thresholds stay ordered", () => {
  const mins = quality.GRADES.map((entry) => entry.min);
  assert.deepStrictEqual(mins, [...mins].sort((a, b) => b - a), "grade thresholds must descend");
  assert.strictEqual(quality.gradeFor(12), "A");
  assert.strictEqual(quality.gradeFor(0), "F");
});

test("context split always sums to the total", () => {
  for (const entry of registry.skills.filter((skill) => skill.context)) {
    const { always_tokens: always, body_tokens: body, total_tokens: total } = entry.context;
    assert.strictEqual(always + body, total, `${entry.id} context does not add up`);
    assert.ok(total > 0, `${entry.id} has no measured context`);
  }
});

test("index-only entries carry no grade and no context", () => {
  for (const entry of registry.skills.filter((skill) => !skill.distributable)) {
    assert.strictEqual(entry.quality, null, `${entry.id} claims a grade without content`);
    assert.strictEqual(entry.context, null, `${entry.id} claims a context cost without content`);
    assert.strictEqual(entry.indexed_only, true, `${entry.id} should be marked indexed_only`);
  }
});

test("grade distribution adds up to the registry total", () => {
  const sum = Object.values(registry.by_grade).reduce((a, b) => a + b, 0);
  assert.strictEqual(sum, registry.total, "by_grade must cover every skill");
  assert.strictEqual(registry.by_grade.unscored, registry.indexed_only, "unscored must equal indexed_only");
});

// ---------------------------------------------------------------------------
console.log("\nbadges");

test("badge renders a valid, escaping SVG", () => {
  const svg = badge.renderBadge({ grade: "A", tokens: 2100 });
  assert.ok(svg.startsWith("<svg"), "expected an svg root");
  assert.ok(svg.trim().endsWith("</svg>"), "expected a closed svg");
  assert.ok(svg.includes('width="20"') || svg.includes('height="20"'), "expected a 20px badge");
  assert.ok(svg.includes("aidentity"), "expected the brand label");
  assert.ok(svg.includes("A · 2.1k tok"), "expected grade and token cost");
  assert.ok(!svg.includes("<script"), "badge must never include script tags");
});

test("badge labels index-only skills honestly", () => {
  const svg = badge.renderBadge({ grade: null, indexedOnly: true });
  assert.ok(svg.includes("indexed"), "expected the indexed label");
  assert.ok(!svg.includes(" tok"), "index-only badges must not show a token count");
});

test("badge markdown links to the badge and the skill page", () => {
  const markdown = badge.badgeMarkdown("supabase/thing", { grade: "B", tokens: 808 });
  assert.ok(markdown.startsWith("[!["), "expected an image inside a link");
  assert.ok(markdown.includes(badge.badgeUrl("supabase/thing")), "expected the badge url");
  assert.ok(markdown.includes(badge.skillUrl("supabase/thing")), "expected the skill url");
});

test("token formatting is compact and stable", () => {
  assert.strictEqual(badge.formatTokens(0), "?");
  assert.strictEqual(badge.formatTokens(640), "640");
  assert.strictEqual(badge.formatTokens(2100), "2.1k");
  assert.strictEqual(badge.formatTokens(42000), "42k");
});

// ---------------------------------------------------------------------------
console.log("\nimport licence gate");

const importer = require("./import-skills");

test("permissive licences are redistributable", () => {
  for (const license of ["MIT", "Apache-2.0", "BSD-3-Clause", "ISC", "CC0-1.0"]) {
    assert.ok(importer.ALLOWED_LICENSES.has(license), `${license} should be allowed`);
  }
});

test("unknown and copyleft licences are not vendored", () => {
  for (const license of ["LicenseRef-NoLicense", "GPL-3.0", "UNLICENSED", "", "Proprietary"]) {
    assert.ok(!importer.ALLOWED_LICENSES.has(license), `${license || "(empty)"} must not be vendored`);
  }
});

test("licence text is verified against the declared licence", () => {
  assert.ok(importer.looksLikeLicence("MIT License\n\nPermission is hereby granted, free of charge", "MIT"));
  assert.ok(!importer.looksLikeLicence("Apache License Version 2.0", "MIT"), "MIT must not accept Apache text");
  assert.ok(!importer.looksLikeLicence("", "MIT"), "empty text must never pass");
  assert.ok(!importer.looksLikeLicence("MIT License", "GPL-3.0"), "unknown licence has no pattern");
});

test("frontmatter parser handles quotes, blocks and nested keys", () => {
  const raw = [
    "---",
    "name: demo",
    'description: "A quoted description"',
    "metadata:",
    "  author: someone",
    "body: |",
    "  line one",
    "  line two",
    "---",
    "",
    "rest",
  ].join("\n");
  const fm = importer.parseFrontmatter(raw);
  assert.strictEqual(fm.name, "demo");
  assert.strictEqual(fm.description, "A quoted description");
  assert.strictEqual(fm.body, "line one line two");
});

test("slug is stable and filesystem safe", () => {
  assert.strictEqual(importer.slug("Remotion Best Practices"), "remotion-best-practices");
  assert.strictEqual(importer.slug("a/b_c"), "a-b-c");
  assert.strictEqual(importer.slug("---x---"), "x");
});

// ---------------------------------------------------------------------------
fs.rmSync(dir, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failures.length} failed\n`);
process.exit(failures.length ? 1 : 0);
