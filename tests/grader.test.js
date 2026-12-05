const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const quality = require("../scripts/lib/quality");
const core = require("../scripts/lib/quality-core");
const badge = require("../cli/lib/badge");
const registry = require("../registry/skills.json");
const { ensureSite, ROOT, DIST } = require("./helpers/ensure-site");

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

/** Run a UMD source file in a bare context, the way a browser would. */
function loadInBrowserSandbox(file) {
  const source = fs.readFileSync(path.join(ROOT, file), "utf8");
  const sandbox = { TextEncoder, console };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: file });
  return sandbox;
}

function companionsFor(dir) {
  const subdirs = fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    : [];
  const supportingFiles = fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && entry.name !== "SKILL.md").map((entry) => entry.name)
    : [];
  return {
    hasReferences: subdirs.includes("references"),
    hasScripts: subdirs.includes("scripts"),
    hasAssets: subdirs.includes("assets"),
    supportingFiles,
  };
}

test("the pure core attaches to a global in a browser-like context", () => {
  const sandbox = loadInBrowserSandbox("scripts/lib/quality-core.js");
  assert.equal(typeof sandbox.AidentityQuality.gradeText, "function");
  const result = sandbox.AidentityQuality.gradeText(COMPLETE_RAW);
  assert.equal(result.grade, "A");
  assert.equal(result.score, 12);
});

test("browser grading matches the filesystem grader on identical bytes", () => {
  const sandbox = loadInBrowserSandbox("scripts/lib/quality-core.js");
  const os = require("node:os");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-grader-"));
  try {
    fs.writeFileSync(path.join(dir, "SKILL.md"), COMPLETE_RAW);
    const cli = quality.scoreSkill({
      frontmatter: core.parseFrontmatter(COMPLETE_RAW),
      raw: COMPLETE_RAW,
      skillDir: dir,
      dirName: "demo-skill",
    });
    const browser = sandbox.AidentityQuality.gradeText(COMPLETE_RAW, { dirName: "demo-skill" });
    // The browser result is created in another VM realm, so normalize it first.
    assert.deepEqual(JSON.parse(JSON.stringify(browser)), cli);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the filesystem wrapper and the pure core agree on real registry skills", () => {
  const sample = registry.skills
    .filter((skill) => skill.distributable && skill.path && fs.existsSync(path.join(ROOT, skill.path)))
    .slice(0, 12);
  assert.ok(sample.length >= 5, "expected real hosted skills to sample");
  for (const skill of sample) {
    const raw = fs.readFileSync(path.join(ROOT, skill.path), "utf8");
    const frontmatter = core.parseFrontmatter(raw);
    const dir = path.join(ROOT, path.dirname(skill.path));
    const dirName = path.basename(dir);
    const wrapper = quality.scoreSkill({ frontmatter, raw, skillDir: dir, dirName });
    const pure = core.scoreSkillCore({
      frontmatter,
      raw,
      dirName,
      ...companionsFor(dir),
    });
    assert.deepEqual(pure, wrapper, `${skill.id}: core and wrapper disagree`);
  }
});

test("the browser and CLI render the same badge", () => {
  const sandbox = loadInBrowserSandbox("cli/lib/badge.js");
  for (const [grade, tokens] of [["A", 1749], ["C", 900], ["F", 12000], [null, 0]]) {
    assert.equal(
      sandbox.AidentityBadge.renderBadge({ grade, tokens }),
      badge.renderBadge({ grade, tokens }),
      `badge differs for ${grade}/${tokens}`
    );
  }
});

test("companion folders are inferred from links in a pasted file", () => {
  assert.equal(core.inferCompanions("See `references/schema.md` for details.").hasReferences, true);
  assert.equal(core.inferCompanions("Run `scripts/apply.sh` first.").hasScripts, true);
  assert.equal(core.inferCompanions("No extra folders here.").hasReferences, false);

  // A long body with no companion link loses progressive disclosure; a link restores it.
  const longBody = Array.from({ length: 900 }, (_, i) => `word${i}`).join(" ");
  const raw = `---\nname: long-skill\ndescription: ${COMPLETE_DESCRIPTION}\nlicense: MIT\n---\n${longBody}`;
  const withoutLink = core.gradeText(raw);
  assert.ok(withoutLink.missing.includes("disclosure"));
  const withLink = core.gradeText(`${raw}\n\nSee references/notes.md.`);
  assert.ok(!withLink.missing.includes("disclosure"));
});

test("the /check/ page is generated, self-contained and indexed", () => {
  ensureSite();
  const html = fs.readFileSync(path.join(DIST, "check", "index.html"), "utf8");
  assert.match(html, /id="grader-form"/);
  assert.match(html, /id="grader-input"/);
  assert.match(html, /id="grader-result"/);
  assert.match(html, /assets\/quality-core\.js/);
  assert.match(html, /assets\/badge\.js/);
  assert.match(html, /assets\/check\.js/);
  assert.match(html, /canonical" href="[^"]*\/check\/"/);
  assert.match(html, /href="\.\.\/check\/index\.html"[^>]*aria-current="page"/);

  const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  assert.match(sitemap, /\/check\//);
});

test("served grader modules are byte-identical to their sources", () => {
  ensureSite();
  assert.equal(
    fs.readFileSync(path.join(DIST, "assets", "quality-core.js"), "utf8"),
    fs.readFileSync(path.join(ROOT, "scripts", "lib", "quality-core.js"), "utf8")
  );
  assert.equal(
    fs.readFileSync(path.join(DIST, "assets", "badge.js"), "utf8"),
    fs.readFileSync(path.join(ROOT, "cli", "lib", "badge.js"), "utf8")
  );
});

test("the grader client never uploads or fetches", () => {
  const source = fs.readFileSync(path.join(ROOT, "site", "assets", "check.js"), "utf8");
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /XMLHttpRequest/);
  assert.doesNotMatch(source, /sendBeacon/);
});
