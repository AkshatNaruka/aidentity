const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const registry = require("../registry/skills.json");
const { ensureSite, DIST } = require("./helpers/ensure-site");

const read = (file) => fs.readFileSync(path.join(DIST, file), "utf8");

test("a graded hosted skill page offers a copy-paste badge", () => {
  ensureSite();
  const skill = registry.skills.find((entry) => entry.distributable && entry.path && entry.quality && entry.quality.grade);
  assert.ok(skill, "expected a graded hosted skill");
  const html = read(path.join("skills", skill.id, "index.html"));
  assert.match(html, /class="badge-cta"/);
  assert.ok(html.includes(`badge/${skill.id}.svg`), "badge image is referenced");
  assert.match(html, /Copy badge Markdown/);
  assert.ok(html.includes(`/skills/${skill.id}/`), "badge links back to the skill page");
  assert.ok(html.includes(`Aidentity: ${skill.quality.grade}`), "markdown names the grade");
});

test("a reference-only entry never presents a badge or install CTA", () => {
  ensureSite();
  const indexed = registry.skills.find((entry) => !entry.distributable);
  assert.ok(indexed, "expected an index-only skill");
  const html = read(path.join("skills", indexed.id, "index.html"));
  assert.doesNotMatch(html, /class="badge-cta"/);
  assert.match(html, /Reference only/);
});
