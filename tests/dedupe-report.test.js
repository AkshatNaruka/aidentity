const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { clusterDuplicates, jaccard, tokenizeDescription } = require("../scripts/lib/dedupe");
const { buildReport, withoutGeneratedDate } = require("../scripts/build-state-report");

const ROOT = path.join(__dirname, "..");
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/skills.json"), "utf8"));

test("exact-name duplicates pick distributable, higher-grade, lower-token canonical entry", () => {
  const skills = [
    {
      id: "ptr/foo",
      name: "foo",
      description: "A skill for foo tasks",
      distributable: false,
      quality: null,
      tokens: null,
      source: { key: "ptr" },
    },
    {
      id: "heavy/foo",
      name: "foo",
      description: "A skill for foo tasks",
      distributable: true,
      quality: { score: 11, grade: "A" },
      tokens: 4000,
      source: { key: "heavy" },
    },
    {
      id: "lean/foo",
      name: "foo",
      description: "A skill for foo tasks",
      distributable: true,
      quality: { score: 11, grade: "A" },
      tokens: 900,
      source: { key: "lean" },
    },
    {
      id: "low/foo",
      name: "foo",
      description: "A skill for foo tasks",
      distributable: true,
      quality: { score: 7, grade: "D" },
      tokens: 300,
      source: { key: "low" },
    },
  ];

  const { clusters, duplicateMap } = clusterDuplicates(skills);
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].canonical, "lean/foo");
  assert.equal(duplicateMap.get("heavy/foo"), "lean/foo");
  assert.equal(duplicateMap.get("low/foo"), "lean/foo");
  assert.equal(duplicateMap.get("ptr/foo"), "lean/foo");
  assert.equal(duplicateMap.has("lean/foo"), false);
});

test("description-overlap clustering flags cross-source copies but skips sister skills in the same source", () => {
  const desc =
    "Automate PostgreSQL declarative migrations, row-level security audits, concurrent index verification, and lock timeout safeguards across production clusters.";
  const sameSource = [
    { id: "src/alpha-one", name: "alpha-one", description: desc, distributable: true, quality: { score: 10 }, tokens: 500, source: { key: "src" } },
    { id: "src/beta-two", name: "beta-two", description: desc, distributable: true, quality: { score: 10 }, tokens: 500, source: { key: "src" } },
  ];
  assert.equal(clusterDuplicates(sameSource).clusters.length, 0);

  const crossSource = [
    { id: "src-a/pg-guard", name: "pg-guard", description: desc, distributable: true, quality: { score: 11 }, tokens: 600, source: { key: "src-a" } },
    { id: "src-b/postgres-safety", name: "postgres-safety", description: desc, distributable: true, quality: { score: 9 }, tokens: 700, source: { key: "src-b" } },
  ];
  const res = clusterDuplicates(crossSource);
  assert.equal(res.clusters.length, 1);
  assert.equal(res.clusters[0].canonical, "src-a/pg-guard");
  assert.equal(res.duplicateMap.get("src-b/postgres-safety"), "src-a/pg-guard");
});

test("every duplicate_of annotation in registry/skills.json points to a valid non-duplicate canonical skill", () => {
  const byId = new Map(registry.skills.map((s) => [s.id, s]));
  const annotated = registry.skills.filter((s) => s.duplicate_of);
  assert.equal(annotated.length, registry.duplicates);
  for (const skill of annotated) {
    assert.notEqual(skill.duplicate_of, skill.id);
    const canonical = byId.get(skill.duplicate_of);
    assert.ok(canonical, `missing canonical target ${skill.duplicate_of}`);
    assert.equal(canonical.duplicate_of || null, null, "canonical entry must not itself be marked duplicate_of");
  }
});

test("State of Agent Skills report matches registry data and stays up to date on disk", () => {
  const { stats, markdown } = buildReport();
  assert.equal(stats.total, registry.total);
  assert.equal(stats.hosted, registry.distributable);
  assert.equal(stats.duplicates, registry.duplicates);
  assert.equal(stats.signal_breakdown.length, 12);
  assert.ok(markdown.includes("# State of Agent Skills"));
  assert.ok(markdown.includes("## Near-duplicate clusters"));
  assert.match(markdown, /Updated `\d{4}-\d{2}-\d{2}`/);
  assert.equal(withoutGeneratedDate(fs.readFileSync(path.join(ROOT, "docs/state-of-agent-skills.md"), "utf8")), withoutGeneratedDate(markdown));
  assert.equal(jaccard(tokenizeDescription("postgres rls"), tokenizeDescription("postgres rls")), 1);
});
