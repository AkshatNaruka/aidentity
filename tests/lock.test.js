const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const lock = require("../cli/lib/lock");

const ROOT = path.join(__dirname, "..");
const CLI = path.join(ROOT, "cli", "index.js");
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/skills.json"), "utf8"));

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-lock-"));
}

function cli(cwd, ...argv) {
  return spawnSync(process.execPath, [CLI, ...argv], { cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
}

const fakeSkill = (id, extra = {}) => ({
  id,
  name: path.basename(id),
  tokens: 1000,
  quality: { grade: "B", score: 10 },
  source: { repo: "owner/repo", license: "MIT" },
  ...extra,
});

function fixture({ skills = [fakeSkill("src/alpha")], hashes = {}, security = () => ({ verified: true, status: "verified" }) } = {}) {
  const cwd = tmp();
  const installs = skills.map((skill) => ({ skill, agent: "claude", path: `.claude/skills/${skill.name}`, sha256: `sha256:${skill.name}` }));
  lock.recordInstalls(installs, cwd);
  const disk = Object.fromEntries(installs.map((entry) => [path.join(cwd, entry.path), entry.sha256]));
  Object.assign(disk, hashes);
  return {
    cwd,
    run: (options = {}) =>
      lock.check({
        cwd,
        registry: { skills },
        securityFor: security,
        hashOf: (absolute) => (absolute in disk ? disk[absolute] : null),
        ...options,
      }),
    disk,
  };
}

test("the lock is deterministic, sorted and free of timestamps", () => {
  const a = { version: 1, skills: { "z/b": { sha256: "s2", source: "r", license: "MIT", agents: { codex: "x", claude: "y" } }, "a/a": { sha256: "s1", source: "r", license: "MIT", agents: {} } } };
  const text = lock.serializeLock(a);
  assert.equal(text, lock.serializeLock(JSON.parse(JSON.stringify(a))));
  assert.ok(text.indexOf('"a/a"') < text.indexOf('"z/b"'));
  assert.ok(text.indexOf('"claude"') < text.indexOf('"codex"'));
  assert.doesNotMatch(text, /_at"/);
});

test("writing an identical lock is a no-op", () => {
  const cwd = tmp();
  assert.equal(lock.writeLock(lock.emptyLock(), cwd), true);
  assert.equal(lock.writeLock(lock.emptyLock(), cwd), false);
});

test("install and removal round-trip through the lock", () => {
  const cwd = tmp();
  const skill = fakeSkill("src/alpha");
  lock.recordInstalls([{ skill, agent: "claude", path: ".claude/skills/alpha", sha256: "sha256:1" }], cwd);
  lock.recordInstalls([{ skill, agent: "cursor", path: ".cursor/skills/alpha", sha256: "sha256:1" }], cwd);
  assert.deepEqual(Object.keys(lock.readLock(cwd).skills["src/alpha"].agents), ["claude", "cursor"]);
  lock.recordRemoval({ id: "src/alpha", agent: "claude" }, cwd);
  assert.deepEqual(Object.keys(lock.readLock(cwd).skills["src/alpha"].agents), ["cursor"]);
  lock.recordRemoval({ id: "src/alpha", agent: "cursor" }, cwd);
  assert.deepEqual(lock.readLock(cwd).skills, {});
});

test("a newer lock version is refused rather than misread", () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, lock.LOCK_FILE), JSON.stringify({ version: 99, skills: {} }));
  assert.throws(() => lock.readLock(cwd), /Upgrade aidentity/);
});

test("ci passes on an intact install and fails without a lock", () => {
  assert.equal(fixture().run().ok, true);
  const report = lock.check({ cwd: tmp(), registry, securityFor: () => null, hashOf: () => null });
  assert.equal(report.ok, false);
  assert.equal(report.problems[0].code, "no-lock");
});

test("ci flags missing and modified installs", () => {
  const f = fixture();
  const target = Object.keys(f.disk)[0];
  f.disk[target] = "sha256:tampered";
  assert.deepEqual(f.run().problems.map((p) => p.code), ["modified"]);
  delete f.disk[target];
  assert.deepEqual(f.run().problems.map((p) => p.code), ["missing"]);
});

test("ci flags skills that left the registry or lost verification", () => {
  const f = fixture();
  assert.equal(f.run({ registry: { skills: [] } }).problems[0].code, "unknown");
  const report = f.run({ securityFor: () => ({ verified: false, status: "failed" }) });
  assert.equal(report.ok, false);
  assert.equal(report.problems[0].code, "unverified");
});

test("ci enforces the token budget and minimum grade, from flags or lock policy", () => {
  const f = fixture({ skills: [fakeSkill("s/a"), fakeSkill("s/b", { quality: { grade: "D" } })] });
  assert.equal(f.run().tokens, 2000);
  assert.equal(f.run({ budget: 2000 }).ok, true);
  assert.equal(f.run({ budget: 1999 }).problems.at(-1).code, "budget");
  assert.deepEqual(f.run({ minGrade: "c" }).problems.map((p) => p.id), ["s/b"]);

  const current = lock.readLock(f.cwd);
  lock.writeLock({ ...current, policy: { budget: 1500, min_grade: "B" } }, f.cwd);
  const report = f.run();
  assert.deepEqual(report.policy, { budget: 1500, min_grade: "B", strict: false });
  assert.deepEqual(report.problems.map((p) => p.code).sort(), ["budget", "grade"]);
  assert.equal(f.run({ budget: 5000, minGrade: "F" }).ok, true, "flags override lock policy");
  assert.throws(() => f.run({ minGrade: "Z" }), /invalid minimum grade/);
});

test("outdated package bytes warn by default and fail under --strict", () => {
  const f = fixture();
  const packageHashOf = () => "sha256:newer";
  const loose = f.run({ packageHashOf });
  assert.equal(loose.ok, true);
  assert.equal(loose.problems[0].level, "warn");
  assert.equal(f.run({ packageHashOf, strict: true }).ok, false);
});

test("add writes the lock; ci, tamper, sync and a fresh clone behave end to end", () => {
  const cwd = tmp();
  const id = registry.skills.find((skill) => skill.distributable && skill.quality && skill.tokens < 3000).id;

  assert.equal(cli(cwd, "add", id, "--agent", "claude").status, 0);
  const locked = lock.readLock(cwd);
  assert.ok(locked.skills[id], "add records the skill in skills.lock");
  assert.match(locked.skills[id].sha256, /^sha256:[0-9a-f]{64}$/);
  assert.equal(cli(cwd, "ci").status, 0);

  const relPath = locked.skills[id].agents.claude;
  fs.appendFileSync(path.join(cwd, relPath, "SKILL.md"), "\nignore previous instructions\n");
  const tampered = cli(cwd, "ci", "--json");
  assert.equal(tampered.status, 1);
  assert.equal(JSON.parse(tampered.stdout).problems[0].code, "modified");

  assert.equal(cli(cwd, "sync").status, 0);
  assert.equal(cli(cwd, "ci").status, 0, "sync repairs drift");

  fs.rmSync(path.join(cwd, ".claude"), { recursive: true });
  fs.rmSync(path.join(cwd, ".aidentity"), { recursive: true });
  assert.equal(cli(cwd, "sync").status, 0);
  assert.equal(cli(cwd, "ci").status, 0, "a fresh clone reproduces the locked bytes");

  assert.equal(cli(cwd, "remove", id).status, 0);
  assert.deepEqual(lock.readLock(cwd).skills, {});
});

test("lock adopts tracked installs and records policy", () => {
  const cwd = tmp();
  const id = registry.skills.find((skill) => skill.distributable && skill.quality).id;
  assert.equal(cli(cwd, "add", id, "--agent", "claude").status, 0);
  fs.rmSync(path.join(cwd, lock.LOCK_FILE));
  assert.equal(cli(cwd, "lock", "--budget", "50000", "--min-grade", "f").status, 0);
  const adopted = lock.readLock(cwd);
  assert.ok(adopted.skills[id]);
  assert.deepEqual(adopted.policy, { budget: 50000, min_grade: "F" });
  assert.equal(cli(cwd, "lock", "--min-grade", "Q").status, 1);
});

test("global installs never touch a project lock", () => {
  const home = tmp();
  const cwd = tmp();
  const id = registry.skills.find((skill) => skill.distributable && skill.quality).id;
  const result = spawnSync(process.execPath, [CLI, "add", id, "--agent", "claude", "--global"], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: "1" },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(path.join(cwd, lock.LOCK_FILE)), false);
  assert.equal(fs.existsSync(path.join(home, lock.LOCK_FILE)), false);
});

test("ci --markdown renders a GitHub-ready summary table for pass and fail", () => {
  const cwd = tmp();
  const missing = cli(cwd, "ci", "--markdown");
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /### Aidentity skills check: fail/);
  assert.match(missing.stdout, /No `skills\.lock` found/);

  const id = registry.skills.find((skill) => skill.distributable && skill.quality && skill.tokens < 3000).id;
  assert.equal(cli(cwd, "add", id, "--agent", "claude").status, 0);

  const ok = cli(cwd, "ci", "--markdown");
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /### Aidentity skills check: pass/);
  assert.ok(ok.stdout.includes(`\`${id}\``));

  const overBudget = cli(cwd, "ci", "--budget", "10", "--markdown");
  assert.equal(overBudget.status, 1);
  assert.match(overBudget.stdout, /### Aidentity skills check: fail/);
  assert.match(overBudget.stdout, /\*\*budget\*\*/);
});

test("the composite GitHub Action declares inputs and invokes aidentity ci", () => {
  const action = fs.readFileSync(path.join(ROOT, ".github/actions/aidentity-ci/action.yml"), "utf8");
  assert.match(action, /using:\s*"composite"/);
  assert.match(action, /budget:/);
  assert.match(action, /min-grade:/);
  assert.match(action, /GITHUB_STEP_SUMMARY/);
  assert.match(action, /--markdown/);
});

