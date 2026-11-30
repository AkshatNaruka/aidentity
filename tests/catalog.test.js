const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const { buildCatalog, validateCatalog } = require("../scripts/lib/catalog");

const ROOT = path.join(__dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/catalog.json"), "utf8"));

test("every resource can be selected by a globally unique ID", () => {
  const ids = catalog.entries.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("nested instruction templates and language rules have distinct scoped IDs", () => {
  for (const id of ["template/expo/AGENTS", "template/fastapi/AGENTS", "rule/python/coding-style", "rule/typescript/coding-style"]) {
    assert.ok(catalog.entries.some((entry) => entry.id === id), id);
  }
});

test("README documents are not listed as executable hooks", () => {
  assert.ok(!catalog.entries.some((entry) => entry.type === "hook" && /README/i.test(entry.path)));
});

test("the catalog includes deliberate standalone scripts, project memory, and bundle compositions", () => {
  assert.ok(catalog.entries.some((entry) => entry.type === "script" && entry.path === "scripts/check-all.sh"));
  assert.ok(catalog.entries.some((entry) => entry.type === "memory" && entry.path === "memory/PROJECT_MEMORY.md"));
  const bundle = catalog.entries.find((entry) => entry.id === "bundle/starter-10");
  assert.deepEqual(bundle.resources, require("../bundles/bundles.json").bundles.find((item) => item.slug === "starter-10").skills);
  assert.equal(bundle.install, null);
  assert.equal(bundle.license, "CC-BY-4.0");
});

test("restricted skills retain upstream references without install commands or paths", () => {
  const pointers = catalog.entries.filter((entry) => entry.type === "skill" && !entry.distributable);
  assert.ok(pointers.length > 0);
  for (const entry of pointers) {
    assert.equal(entry.path, null);
    assert.equal(entry.install, null);
    assert.match(entry.upstream.url, /^https:\/\//);
  }
});

test("unreviewed imported agent rights are not silently attributed to Aidentity MIT", () => {
  const entry = catalog.entries.find((item) => item.id === "agent/imported/barkcli-generic/brainstorm");
  assert.ok(entry);
  assert.equal(entry.distributable, false);
  assert.equal(entry.path, null);
  assert.equal(entry.install, null);
  assert.equal(entry.license, "LicenseRef-Unverified");
  assert.equal(entry.source.publish, false);
  assert.equal(entry.source.copyright, undefined);
  assert.match(entry.upstream.url, /agents\/imported\/barkcli-generic\/brainstorm\.md$/);
});

test("catalog schema admits pointer paths and the added types", () => {
  const schema = require("../registry/catalog.schema.json").properties.entries.items.properties;
  assert.ok(schema.path.type.includes("null"));
  assert.ok(schema.type.enum.includes("script"));
  assert.ok(schema.type.enum.includes("bundle"));
});

test("builder output matches the checked-in catalog apart from generation date", () => {
  const generated = buildCatalog(ROOT);
  assert.deepEqual({ ...generated, generated_at: catalog.generated_at }, catalog);
});

test("every listed source can be resolved in the shared source table", () => {
  for (const entry of catalog.entries) assert.ok(catalog.sources[entry.source.key], entry.id);
});

test("semantic validation rejects duplicate IDs and broken composition references", () => {
  const duplicate = structuredClone(catalog);
  duplicate.entries[1].id = duplicate.entries[0].id;
  assert.throws(() => validateCatalog(duplicate, ROOT), /Duplicate/);
  const broken = structuredClone(catalog);
  broken.entries.find((entry) => entry.type === "bundle").resources.push("missing/resource");
  assert.throws(() => validateCatalog(broken, ROOT), /unknown resource reference/);
});

test("semantic validation rejects installs on pointers, missing files, and paths outside the project", () => {
  const pointer = structuredClone(catalog);
  pointer.entries.find((entry) => !entry.distributable).install = "unreviewed-install";
  assert.throws(() => validateCatalog(pointer, ROOT), /index-only/);
  const missing = structuredClone(catalog);
  missing.entries.find((entry) => entry.distributable).path = "missing-file.md";
  assert.throws(() => validateCatalog(missing, ROOT), /missing hosted file/);
  const escape = structuredClone(catalog);
  escape.entries.find((entry) => entry.distributable).path = "../outside.md";
  assert.throws(() => validateCatalog(escape, ROOT), /invalid resource path/);
});

test("semantic validation rejects escaping symlinks and incorrect counts", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-catalog-"));
  try {
    fs.symlinkSync(path.join(ROOT, "README.md"), path.join(temp, "outside.md"));
    const entry = { ...catalog.entries.find((item) => item.distributable), path: "outside.md" };
    const sample = { total: 1, entries: [entry], by_type: { [entry.type]: 1 }, by_source: { [entry.source.key]: 1 } };
    assert.throws(() => validateCatalog(sample, temp), /escapes root/);
  } finally {
    fs.unlinkSync(path.join(temp, "outside.md"));
    fs.rmdirSync(temp);
  }
  assert.throws(() => validateCatalog({ ...catalog, total: 0 }, ROOT), /counts/);
});

test("catalog freshness ignores an old generation date but detects real content drift", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-freshness-"));
  try {
    for (const dir of ["scripts", "registry"]) fs.mkdirSync(path.join(temp, dir));
    fs.mkdirSync(path.join(temp, "scripts/lib"));
    fs.copyFileSync(path.join(ROOT, "scripts/build-catalog.js"), path.join(temp, "scripts/build-catalog.js"));
    fs.copyFileSync(path.join(ROOT, "scripts/lib/catalog.js"), path.join(temp, "scripts/lib/catalog.js"));
    fs.copyFileSync(path.join(ROOT, "registry/catalog.schema.json"), path.join(temp, "registry/catalog.schema.json"));
    fs.writeFileSync(path.join(temp, "registry/skills.json"), JSON.stringify({ skills: [] }));
    fs.writeFileSync(path.join(temp, "registry/sources.json"), JSON.stringify({ sources: {} }));
    const sample = buildCatalog(temp);
    sample.generated_at = "2000-01-01";
    fs.writeFileSync(path.join(temp, "registry/catalog.json"), JSON.stringify(sample));
    const run = () => spawnSync(process.execPath, [path.join(temp, "scripts/build-catalog.js"), "--check"], { encoding: "utf8" });
    assert.equal(run().status, 0);
    sample.total = 1;
    fs.writeFileSync(path.join(temp, "registry/catalog.json"), JSON.stringify(sample));
    const drift = run();
    assert.equal(drift.status, 1);
    assert.match(drift.stderr, /stale/);
  } finally {
    // Only the test-owned temporary fixture is removed.
    fs.rmSync(temp, { recursive: true });
  }
});
