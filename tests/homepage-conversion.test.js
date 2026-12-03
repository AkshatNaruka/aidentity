const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const { ensureSite, INDEX, DIST } = require("./helpers/ensure-site");
const positioning = require("../site/lib/positioning");
const { TASKS } = require("../site/lib/tasks");
const registry = require("../registry/skills.json");

ensureSite();
const home = fs.readFileSync(INDEX, "utf8");

test("the hero is a directory, not a file checker", () => {
  assert.match(home, /<h1>Find the right skill<br><em>for your task\.<\/em><\/h1>/);
  assert.match(home, /The AI agent skill directory/);
  assert.match(home, /What do you need to do\?/);
  assert.match(home, /Search resources/);
  assert.ok(!home.includes("npx aidentity check ./path/to/SKILL.md"), "check command must not be the hero CTA");
  assert.equal(positioning.LINE, "Find the right AI skill for your task.");
});

test("the homepage leads with ten task paths", () => {
  assert.match(home, /Start with a task/);
  assert.match(home, /tasks\/index\.html/);
  for (const task of TASKS) {
    assert.ok(home.includes(`tasks/${task.slug}/index.html`), `missing task card ${task.slug}`);
  }
  const firstTask = home.indexOf("tasks/research/index.html");
  const install = home.indexOf("npx aidentity add");
  assert.ok(firstTask < install, "task discovery must come before install copy");
});

test("catalog counts are generated, not hardcoded", () => {
  for (const value of [
    `<strong>${registry.total}</strong> skills indexed`,
    `<strong>${registry.distributable}</strong> hosted & installable`,
    `<strong>${registry.by_grade.A}</strong> A-grade skills`,
  ]) {
    assert.ok(home.includes(value), value);
  }
  assert.ok(!/undefined|NaN/.test(home));
});

test("directory sections appear in the right order", () => {
  const order = [
    "Start with a task",
    "A-grade picks",
    "Curated collections",
    "By role, agent, or format",
    "Guided task workflows",
    "Every listing shows the receipts",
  ];
  let last = -1;
  for (const name of order) {
    const at = home.indexOf(`>${name}<`);
    assert.ok(at > last, `${name} missing or out of order`);
    last = at;
  }
});

test("trust is a property of listings, not the headline", () => {
  assert.match(home, /Only [\d.]+% of scanned skills declare a licence/);
  assert.match(home, /State of Agent Skills/);
  assert.match(home, /A passing scan is evidence, not a runtime safety guarantee/);
  assert.match(home, /Index-only entries are never presented as installable/);
});

test("one-command install is present", () => {
  assert.match(home, /npx aidentity add supabase\/supabase-postgres-best-practices --agent claude --dry-run/);
  assert.match(home, /Browse all \d+ skills/);
});

test("the search form is present in the hero", () => {
  const form = home.indexOf('action="library/index.html"');
  assert.ok(form > 0, "search form removed");
  assert.ok(form < home.indexOf("Start with a task"), "search must be in the hero");
});

test("all navigation hooks survive the reframe", () => {
  for (const href of ["library/index.html", "leaderboard/index.html", "badges/index.html", "agents/index.html", "formats/index.html", "topics/index.html", "powers/fix-a-bug/index.html", "tasks/index.html"]) {
    assert.ok(home.includes(href), `missing ${href}`);
  }
});

// --- task pages ------------------------------------------------------------

test("every task page exists and has valid FAQPage schema", () => {
  for (const task of TASKS) {
    const file = path.join(DIST, "tasks", task.slug, "index.html");
    assert.ok(fs.existsSync(file), `missing ${file}`);
    const html = fs.readFileSync(file, "utf8");
    assert.match(html, /Compare .* skills/);
    assert.match(html, /FAQ/);
    assert.match(html, /npx aidentity add/);
    const scripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length > 0, `${task.slug}: no JSON-LD`);
    const json = JSON.parse(scripts[0][1]);
    assert.ok(json["@graph"].some((node) => node["@type"] === "FAQPage"), `${task.slug}: no FAQPage`);
    assert.ok(json["@graph"].some((node) => node["@type"] === "ItemList"), `${task.slug}: no ItemList`);
    assert.ok(json["@graph"].some((node) => node["@type"] === "BreadcrumbList"), `${task.slug}: no BreadcrumbList`);
  }
});

test("tasks.json is generated and matches the pages", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(DIST, "tasks.json"), "utf8"));
  assert.equal(manifest.tasks.length, TASKS.length);
  assert.equal(manifest.tasks.length, 10);
  for (const task of manifest.tasks) {
    assert.ok(task.answer.length > 150 && task.answer.length < 700, `${task.id}: answer length`);
    assert.ok(task.faq.length >= 3, `${task.id}: faq`);
    assert.ok(task.skills.length > 0, `${task.id}: no skills`);
    for (const skill of task.skills) {
      const record = registry.skills.find((s) => s.id === skill.id);
      assert.ok(record, `${task.id}: unknown skill ${skill.id}`);
      assert.equal(record.distributable, true, `${task.id}: ${skill.id} is index-only`);
      assert.ok(record.quality, `${task.id}: ${skill.id} has no grade`);
    }
  }
});

test("every link on every task page resolves", () => {
  for (const task of TASKS) {
    const file = path.join(DIST, "tasks", task.slug, "index.html");
    const html = fs.readFileSync(file, "utf8");
    for (const match of html.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
      const href = match[1].split("?")[0];
      if (/^[a-z]+:|^\/\//i.test(href) || !href) continue;
      const resolved = path.resolve(path.dirname(file), href);
      assert.ok(fs.existsSync(resolved), `${task.slug}: broken link ${href}`);
    }
  }
});

test("task tables are accessible and the answer matches the table", () => {
  const html = fs.readFileSync(path.join(DIST, "tasks", "research", "index.html"), "utf8");
  assert.match(html, /scope="col"/);
  assert.match(html, /data-label="Skill"/);
  assert.match(html, /<caption/);
  assert.match(html, /View all \d+ matching skills/);
  assert.match(html, /breadcrumb/);
  const answer = html.match(/<strong>Quick answer\.<\/strong>([\s\S]*?)<\/p>/)[1];
  const firstA = html.match(/<td data-label="Skill"><a[^>]*><strong>([^<]+)<\/strong>/)[1];
  assert.ok(answer.includes(firstA), "Quick Answer must name the first table row");
});

test("the head-term page exists with FAQPage and ItemList schema", () => {
  const file = path.join(DIST, "best-agent-skills", "index.html");
  assert.ok(fs.existsSync(file));
  const html = fs.readFileSync(file, "utf8");
  assert.match(html, /Best AI agent/);
  assert.match(html, /skills\.sh alternative/);
  assert.match(html, /self-reported/i);
  const scripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const json = JSON.parse(scripts[0][1]);
  assert.ok(json["@graph"].some((n) => n["@type"] === "FAQPage"));
  assert.ok(json["@graph"].some((n) => n["@type"] === "ItemList"));
});

test("task pages are discoverable by crawlers and agents", () => {
  const llms = fs.readFileSync(path.join(DIST, "llms.txt"), "utf8");
  assert.match(llms, /## Quick Answer/);
  assert.match(llms, /## Task Paths/);
  assert.match(llms, /tasks\.json/);
  const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  assert.match(sitemap, /\/tasks\//);
  for (const task of TASKS) assert.ok(sitemap.includes(`/tasks/${task.slug}/`), task.slug);
  const descriptor = JSON.parse(fs.readFileSync(path.join(DIST, ".well-known", "aidentity.json"), "utf8"));
  assert.ok(descriptor.endpoints.tasks);
  assert.ok(descriptor.endpoints.tasks_json);
});
