const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const CLI = path.join(__dirname, "../cli/index.js");

function run(...args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("resource discovery returns the generated catalog across all types", () => {
  const result = run("resources", "--json");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.total, require("../registry/catalog.json").total);
  assert.equal(data.entries.length, data.total);
  assert.equal(data.type, null);
});

test("resource discovery can select AGENTS.md templates without ambiguous IDs", () => {
  const result = run("resources", "--type", "template", "--json");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.ok(data.total > 0);
  assert.ok(data.entries.every((entry) => entry.type === "template"));
  assert.ok(data.entries.some((entry) => entry.id === "template/expo/AGENTS"));
});

test("resource search joins multiple words and matches all tokens case-insensitively", () => {
  const result = run("resources", "PROJECT", "MEMORY", "--json");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.query, "PROJECT MEMORY");
  assert.ok(data.entries.some((entry) => entry.id === "memory/project-memory"));
  const empty = run("resources", "zqxnotaresource", "--json");
  assert.equal(empty.status, 0, empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout).entries, []);
});

test("unknown types and IDs fail with actionable errors", () => {
  const result = run("resources", "--type", "unknown");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown resource type.*template/);
  const missing = run("resource", "template/AGENTS", "--json");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /No resource.*resources/);
});

test("resource detail returns exact metadata and does not guess by suffix", () => {
  const result = run("resource", "template/expo/AGENTS", "--json");
  assert.equal(result.status, 0, result.stderr);
  const entry = JSON.parse(result.stdout);
  assert.equal(entry.id, "template/expo/AGENTS");
  assert.equal(entry.path, "templates/expo/AGENTS.md");
  assert.equal(entry.install, null);
});

test("index-only detail preserves its upstream and does not offer installation", () => {
  const entry = require("../registry/catalog.json").entries.find((item) => !item.distributable);
  const json = run("resource", entry.id, "--json");
  assert.equal(json.status, 0, json.stderr);
  assert.equal(JSON.parse(json.stdout).path, null);
  assert.equal(JSON.parse(json.stdout).install, null);
  const human = run("resource", entry.id);
  assert.match(human.stdout, /index only/);
  assert.ok(human.stdout.includes(entry.upstream.url));
});

test("human discovery output has a bounded length and identifies the full JSON view", () => {
  const result = run("resources");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /--json/);
  assert.ok(result.stdout.split("\n").length < 90);
});

test("existing skill search remains available", () => {
  const result = run("search", "systematic-debugging");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /obra-superpowers\/systematic-debugging/);
});

test("blank listings filter and sort without reading search metadata or mutating input", () => {
  const { searchResources } = require("../cli/lib/resources");
  const entries = ["b", "a", "c"].map(id => ({
    id, type: id === "c" ? "skill" : "template",
    get description() { throw new Error("unexpected search indexing"); },
  }));
  const result = searchResources(entries, { query: "  ", type: "template" });
  assert.deepEqual(result.map(e => e.id), ["a", "b"]);
  assert.deepEqual(entries.map(e => e.id), ["b", "a", "c"]);
});
