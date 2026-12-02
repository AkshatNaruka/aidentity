const test = require("node:test");
const assert = require("node:assert/strict");

const importer = require("../scripts/import-skills");

test("permissive licenses are redistributable", () => {
  for (const license of ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "CC0-1.0", "Unlicense"]) {
    assert.ok(importer.ALLOWED_LICENSES.has(license), license);
  }
});

test("unknown, copyleft and empty licenses are not vendored", () => {
  for (const license of ["LicenseRef-NoLicense", "GPL-3.0", "AGPL-3.0", "UNLICENSED", "Proprietary", ""]) {
    assert.ok(!importer.ALLOWED_LICENSES.has(license), license || "(empty)");
  }
});

test("license text must match the declared license", () => {
  assert.ok(importer.looksLikeLicence("MIT License\n\nPermission is hereby granted, free of charge", "MIT"));
  assert.ok(!importer.looksLikeLicence("Apache License Version 2.0", "MIT"));
  assert.ok(!importer.looksLikeLicence("", "MIT"));
  assert.ok(!importer.looksLikeLicence("MIT License", "GPL-3.0"));
});

test("frontmatter parsing handles quotes, blocks and nested keys", () => {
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
  assert.equal(fm.name, "demo");
  assert.equal(fm.description, "A quoted description");
  assert.equal(fm.body, "line one line two");
});

test("slug output is stable and filesystem safe", () => {
  assert.equal(importer.slug("Remotion Best Practices"), "remotion-best-practices");
  assert.equal(importer.slug("a/b_c"), "a-b-c");
  assert.equal(importer.slug("---x---"), "x");
});

test("the tar reader extracts regular files from a minimal archive", () => {
  const name = "repo-abc123/skills/demo/SKILL.md";
  const body = Buffer.from("---\nname: demo\n---\nBody\n");
  const header = Buffer.alloc(512, 0);
  header.write(name, 0, "utf8");
  header.write("0000644\0", 100, "utf8");
  header.write("0000000\0", 108, "utf8");
  header.write("0000000\0", 116, "utf8");
  header.write(`${body.length.toString(8).padStart(11, "0")}\0`, 124, "utf8");
  header.write("00000000000\0", 136, "utf8");
  header.write("0", 156, "utf8");
  header.write("ustar\0", 257, "utf8");
  header.write("00", 263, "utf8");

  const padded = Buffer.alloc(Math.ceil(body.length / 512) * 512, 0);
  body.copy(padded);
  const archive = Buffer.concat([header, padded, Buffer.alloc(1024, 0)]);

  const entries = importer.readTar(archive);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].name, name);
  assert.equal(entries[0].data.toString("utf8"), body.toString("utf8"));
});
