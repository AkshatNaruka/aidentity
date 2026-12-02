const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const {
  listSuites,
  resolveSuite,
  validateSuite,
  evaluateExpectations,
  runBenchmark,
} = require("../scripts/bench/runner");

const ROOT = path.join(__dirname, "..");
const CLI = path.join(ROOT, "cli/index.js");
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/skills.json"), "utf8"));

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-bench-test-"));
}

test("all in-repo benchmark suites are valid and contain 12 tasks", () => {
  const suites = listSuites();
  assert.ok(suites.length >= 3, "expected at least 3 in-repo suites");
  for (const suite of suites) {
    assert.equal(suite.in_repo, true);
    assert.equal(suite.tasks.length, 12, `${suite.id} should have 12 tasks`);
    const ids = new Set(suite.tasks.map((t) => t.id));
    assert.equal(ids.size, suite.tasks.length, `${suite.id} task ids must be unique`);
  }
});

test("evaluateExpectations checks contains, not_contains, regex, files, and exit code", () => {
  const workdir = tmp();
  fs.writeFileSync(path.join(workdir, "out.sql"), "CREATE INDEX CONCURRENTLY idx ON orders(id);");

  const ok = evaluateExpectations(
    {
      contains: ["create index concurrently"],
      not_contains: ["DROP TABLE"],
      regex: ["orders\\(id\\)"],
      not_regex: ["sequential scan"],
      files: ["out.sql"],
    },
    { stdout: "CREATE INDEX CONCURRENTLY idx ON orders(id);", workdir, exitStatus: 0 }
  );
  assert.equal(ok.passed, true);
  assert.deepEqual(ok.failures, []);

  const fail = evaluateExpectations(
    {
      contains: ["MISSING_TOKEN"],
      not_contains: ["FORBIDDEN"],
      files: ["missing.txt", "../escape.txt"],
    },
    { stdout: "contains FORBIDDEN text", workdir, exitStatus: 1 }
  );
  assert.equal(fail.passed, false);
  assert.ok(fail.failures.some((f) => /exited with code 1/.test(f)));
  assert.ok(fail.failures.some((f) => /missing expected text/.test(f)));
  assert.ok(fail.failures.some((f) => /forbidden text/.test(f)));
  assert.ok(fail.failures.some((f) => /missing expected file/.test(f)));
  assert.ok(fail.failures.some((f) => /outside workdir/.test(f)));
});

test("runBenchmark computes baseline vs with-skill delta, verifies files, and saves JSON", () => {
  const dir = tmp();
  const suiteFile = path.join(dir, "mini.json");
  const outFile = path.join(dir, "report.json");
  fs.writeFileSync(
    suiteFile,
    JSON.stringify({
      id: "custom/mini",
      category: "database",
      name: "Mini suite",
      tasks: [
        {
          id: "t1",
          prompt: "Add concurrent index",
          expect: { contains: ["CREATE INDEX CONCURRENTLY"], files: ["migration.sql"] },
        },
        {
          id: "t2",
          prompt: "Use skip locked",
          expect: { contains: ["SKIP LOCKED"] },
        },
      ],
    })
  );

  // Mock agent script: passes t2 in both modes, passes t1 only when skill mode is active
  const mockAgent = path.join(dir, "mock-agent.js");
  fs.writeFileSync(
    mockAgent,
    [
      'const fs = require("fs");',
      'const path = require("path");',
      'const mode = process.env.AIDENTITY_BENCH_MODE;',
      'const taskId = process.env.AIDENTITY_BENCH_TASK_ID;',
      'const workdir = process.env.AIDENTITY_BENCH_WORKDIR;',
      'if (taskId === "t1") {',
      '  if (mode === "skill" && process.env.AIDENTITY_BENCH_SKILL_PATH && fs.existsSync(process.env.AIDENTITY_BENCH_SKILL_PATH)) {',
      '    fs.writeFileSync(path.join(workdir, "migration.sql"), "CREATE INDEX CONCURRENTLY ...");',
      '    console.log("CREATE INDEX CONCURRENTLY idx ON orders(customer_id);");',
      '  } else {',
      '    console.log("CREATE INDEX idx ON orders(customer_id);");',
      '  }',
      '} else {',
      '  console.log("SELECT * FROM job_queue FOR UPDATE SKIP LOCKED;");',
      '}',
    ].join("\n")
  );

  const skill = registry.skills.find((s) => s.id === "supabase/supabase-postgres-best-practices");
  const suite = resolveSuite({ skill, suiteArg: suiteFile });
  const report = runBenchmark({
    skill,
    suite,
    agentCmd: `${JSON.stringify(process.execPath)} ${JSON.stringify(mockAgent)}`,
    outFile,
  });

  assert.equal(report.baseline.passed, 1);
  assert.equal(report.baseline.total, 2);
  assert.equal(report.baseline.pass_rate, 0.5);
  assert.equal(report.with_skill.passed, 2);
  assert.equal(report.with_skill.pass_rate, 1);
  assert.equal(report.score.delta_vs_baseline, 0.5);
  assert.equal(report.score.tokens, skill.tokens);
  assert.ok(fs.existsSync(outFile));
  assert.equal(JSON.parse(fs.readFileSync(outFile, "utf8")).score.delta_vs_baseline, 0.5);
});

test("CLI bench --list, --dry-run, missing --agent-cmd, and index-only rejection", () => {
  const list = spawnSync(process.execPath, [CLI, "bench", "--list", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(list.status, 0, list.stderr);
  const suites = JSON.parse(list.stdout);
  assert.ok(suites.some((s) => s.id === "database/postgres" && s.task_count === 12));

  const dry = spawnSync(
    process.execPath,
    [CLI, "bench", "supabase/supabase-postgres-best-practices", "--dry-run", "--json"],
    { cwd: ROOT, encoding: "utf8" }
  );
  assert.equal(dry.status, 0, dry.stderr);
  const preview = JSON.parse(dry.stdout);
  assert.equal(preview.dry_run, true);
  assert.equal(preview.suite.id, "database/postgres");

  const noCmd = spawnSync(process.execPath, [CLI, "bench", "supabase/supabase-postgres-best-practices"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(noCmd.status, 1);
  assert.match(noCmd.stderr, /--agent-cmd is required/);

  const pointer = registry.skills.find((s) => !s.distributable);
  if (pointer) {
    const blocked = spawnSync(process.execPath, [CLI, "bench", pointer.id, "--suite", "database/postgres", "--dry-run"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.equal(blocked.status, 1);
    assert.match(blocked.stderr, /index-only/);
  }
});

test("validateSuite rejects malformed suites", () => {
  assert.throws(() => validateSuite({ tasks: [] }), /non-empty array/);
  assert.throws(() => validateSuite({ tasks: [{ prompt: "" }] }), /non-empty string/);
  assert.throws(() => validateSuite({ tasks: [{ prompt: "ok", expect: { regex: ["[invalid"] } }] }), /invalid regex/);
});
