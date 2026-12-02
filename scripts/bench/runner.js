/**
 * Benchmark harness for Aidentity skills.
 *
 * Runs a suite of reproducible tasks against a user-supplied `--agent-cmd`,
 * once without the skill (baseline) and once with the skill attached, then
 * scores pass_rate, delta_vs_baseline, and token cost.
 *
 * Zero runtime dependencies; Node >= 18.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..", "..");
const BENCH_DIR = path.join(ROOT, "bench");
const DEFAULT_TIMEOUT_MS = 60_000;

function round(value, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** Validate a benchmark suite object and return normalized fields. */
function validateSuite(suite, sourcePath = "<inline>") {
  if (!suite || typeof suite !== "object") {
    throw new Error(`invalid benchmark suite (${sourcePath}): expected a JSON object`);
  }
  const tasks = Array.isArray(suite) ? suite : suite.tasks;
  if (!Array.isArray(tasks) || !tasks.length) {
    throw new Error(`invalid benchmark suite (${sourcePath}): tasks must be a non-empty array`);
  }

  const normalizedTasks = tasks.map((task, idx) => {
    if (!task || typeof task !== "object" || typeof task.prompt !== "string" || !task.prompt.trim()) {
      throw new Error(`invalid task #${idx + 1} in ${sourcePath}: prompt must be a non-empty string`);
    }
    const expect = task.expect && typeof task.expect === "object" ? task.expect : {};
    for (const key of ["contains", "not_contains", "regex", "not_regex", "files"]) {
      if (expect[key] !== undefined && (!Array.isArray(expect[key]) || !expect[key].every((v) => typeof v === "string"))) {
        throw new Error(`invalid task #${idx + 1} in ${sourcePath}: expect.${key} must be an array of strings`);
      }
    }
    for (const pattern of [...(expect.regex || []), ...(expect.not_regex || [])]) {
      try {
        new RegExp(pattern, "i");
      } catch (error) {
        throw new Error(`invalid regex "${pattern}" in task #${idx + 1} (${sourcePath}): ${error.message}`);
      }
    }
    return {
      id: task.id || `task-${String(idx + 1).padStart(2, "0")}`,
      prompt: task.prompt,
      expect: {
        contains: expect.contains || [],
        not_contains: expect.not_contains || [],
        regex: expect.regex || [],
        not_regex: expect.not_regex || [],
        files: expect.files || [],
        case_sensitive: Boolean(expect.case_sensitive),
      },
    };
  });

  const rel = sourcePath.startsWith(BENCH_DIR)
    ? path.relative(BENCH_DIR, sourcePath).replace(/\.json$/, "").split(path.sep).join("/")
    : null;
  const inferredCategory = rel && rel.includes("/") ? rel.split("/")[0] : "custom";

  return {
    id: (suite && suite.id) || rel || path.basename(sourcePath, ".json"),
    category: (suite && suite.category) || inferredCategory,
    name: (suite && suite.name) || path.basename(sourcePath, ".json"),
    description: (suite && suite.description) || "",
    path: sourcePath,
    in_repo: Boolean(rel),
    tasks: normalizedTasks,
  };
}

/** Discover all in-repo benchmark suites under `bench/<category>/<suite>.json`. */
function listSuites(benchDir = BENCH_DIR) {
  if (!fs.existsSync(benchDir)) return [];
  const suites = [];
  for (const entry of fs.readdirSync(benchDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const catDir = path.join(benchDir, entry.name);
    for (const file of fs.readdirSync(catDir, { withFileTypes: true })) {
      if (!file.isFile() || !file.name.endsWith(".json")) continue;
      const full = path.join(catDir, file.name);
      const raw = JSON.parse(fs.readFileSync(full, "utf8"));
      suites.push(validateSuite(raw, full));
    }
  }
  return suites.sort((a, b) => a.id.localeCompare(b.id));
}

/** Resolve a suite from an explicit path/id or from the skill's category. */
function resolveSuite({ skill, suiteArg = null, benchDir = BENCH_DIR }) {
  const suites = listSuites(benchDir);

  if (suiteArg) {
    const resolvedPath = path.resolve(suiteArg);
    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      const raw = JSON.parse(fs.readFileSync(resolvedPath, "utf8"));
      return validateSuite(raw, resolvedPath);
    }
    const exact = suites.find((s) => s.id === suiteArg || path.basename(s.id) === suiteArg || s.category === suiteArg);
    if (exact) return exact;
    const available = suites.map((s) => s.id).join(", ") || "none";
    throw new Error(`unknown benchmark suite "${suiteArg}". Available suites: ${available}`);
  }

  if (skill) {
    const byCategory = suites.find((s) => s.category === skill.category);
    if (byCategory) return byCategory;
  }

  const available = suites.map((s) => s.id).join(", ") || "none";
  throw new Error(
    `no default benchmark suite for category "${skill ? skill.category : "unknown"}". Pass --suite <id|path>. Available suites: ${available}`
  );
}

/** Evaluate deterministic assertions against command output and workdir files. */
function evaluateExpectations(expect, { stdout = "", workdir = null, exitStatus = 0 }) {
  const failures = [];
  if (exitStatus !== 0) {
    failures.push(`agent command exited with code ${exitStatus}`);
  }

  const haystack = expect.case_sensitive ? stdout : stdout.toLowerCase();
  const flags = expect.case_sensitive ? "" : "i";

  for (const needle of expect.contains || []) {
    const target = expect.case_sensitive ? needle : needle.toLowerCase();
    if (!haystack.includes(target)) {
      failures.push(`missing expected text: ${JSON.stringify(needle)}`);
    }
  }

  for (const forbidden of expect.not_contains || []) {
    const target = expect.case_sensitive ? forbidden : forbidden.toLowerCase();
    if (haystack.includes(target)) {
      failures.push(`found forbidden text: ${JSON.stringify(forbidden)}`);
    }
  }

  for (const pattern of expect.regex || []) {
    if (!new RegExp(pattern, flags).test(stdout)) {
      failures.push(`output did not match /${pattern}/${flags}`);
    }
  }

  for (const pattern of expect.not_regex || []) {
    if (new RegExp(pattern, flags).test(stdout)) {
      failures.push(`output matched forbidden /${pattern}/${flags}`);
    }
  }

  if (workdir && expect.files && expect.files.length) {
    const rootResolved = path.resolve(workdir);
    for (const relFile of expect.files) {
      const target = path.resolve(rootResolved, relFile);
      if (!target.startsWith(rootResolved + path.sep) && target !== rootResolved) {
        failures.push(`invalid expected file path outside workdir: ${relFile}`);
        continue;
      }
      if (!fs.existsSync(target)) {
        failures.push(`missing expected file: ${relFile}`);
      }
    }
  }

  return { passed: failures.length === 0, failures };
}

/** Build the prompt text sent to stdin for a given task and mode. */
function buildStdinPrompt(task, { mode, skill, skillContent }) {
  if (mode === "skill" && skill && skillContent) {
    return `<skill id="${skill.id}">\n${skillContent.trim()}\n</skill>\n\n<task>\n${task.prompt}\n</task>\n`;
  }
  return `${task.prompt}\n`;
}

/** Execute one task via `--agent-cmd` inside an isolated temporary directory. */
function runTask(task, { agentCmd, mode, skill = null, skillPath = null, skillContent = null, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const workdir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-bench-"));
  const started = Date.now();
  try {
    const stdin = buildStdinPrompt(task, { mode, skill, skillContent });
    const env = {
      ...process.env,
      AIDENTITY_BENCH_MODE: mode,
      AIDENTITY_BENCH_PROMPT: task.prompt,
      AIDENTITY_BENCH_TASK_ID: task.id,
      AIDENTITY_BENCH_WORKDIR: workdir,
    };
    if (mode === "skill" && skill && skillPath) {
      env.AIDENTITY_BENCH_SKILL_ID = skill.id;
      env.AIDENTITY_BENCH_SKILL_PATH = skillPath;
      env.AIDENTITY_BENCH_SKILL_DIR = path.dirname(skillPath);
    }

    const result = spawnSync(agentCmd, {
      shell: true,
      cwd: workdir,
      env,
      input: stdin,
      encoding: "utf8",
      timeout: timeoutMs,
      maxBuffer: 10 * 1024 * 1024,
    });

    const durationMs = Date.now() - started;
    const timedOut = Boolean(result.error && result.error.code === "ETIMEDOUT");
    const exitStatus = timedOut ? 124 : result.status === null ? 1 : result.status;
    const evaluation = evaluateExpectations(task.expect, {
      stdout: result.stdout || "",
      workdir,
      exitStatus,
    });
    if (timedOut) evaluation.failures.unshift(`agent command timed out after ${timeoutMs}ms`);
    else if (result.error) evaluation.failures.unshift(`spawn error: ${result.error.message}`);

    return {
      id: task.id,
      passed: evaluation.passed && !timedOut && !result.error,
      exit_status: exitStatus,
      duration_ms: durationMs,
      failures: evaluation.failures,
    };
  } finally {
    fs.rmSync(workdir, { recursive: true, force: true });
  }
}

function summarizePass(results) {
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const durationMs = results.reduce((sum, r) => sum + r.duration_ms, 0);
  return {
    passed,
    total,
    pass_rate: total ? round(passed / total, 4) : 0,
    duration_ms: durationMs,
    tasks: results,
  };
}

/**
 * Run a benchmark suite for a skill (baseline vs with-skill).
 */
function runBenchmark({
  skill,
  suite,
  agentCmd = null,
  baseline = true,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  dryRun = false,
  outFile = null,
  onProgress = null,
}) {
  if (!skill) throw new Error("skill is required");
  if (!skill.distributable || !skill.path) {
    throw new Error(`${skill.id} is index-only (${skill.source.license}); cannot benchmark bytes we do not host`);
  }
  const skillPath = path.join(ROOT, skill.path);
  if (!fs.existsSync(skillPath)) {
    throw new Error(`skill file missing on disk: ${skill.path}`);
  }
  const skillContent = fs.readFileSync(skillPath, "utf8");

  if (dryRun) {
    return {
      dry_run: true,
      skill: {
        id: skill.id,
        name: skill.name,
        grade: skill.quality ? skill.quality.grade : null,
        tokens: skill.tokens ?? null,
      },
      suite: {
        id: suite.id,
        name: suite.name,
        category: suite.category,
        in_repo: suite.in_repo,
        task_count: suite.tasks.length,
        tasks: suite.tasks.map((t) => t.id),
      },
      agent_cmd: agentCmd || null,
      baseline: Boolean(baseline),
      timeout_ms: timeoutMs,
    };
  }

  if (!agentCmd || typeof agentCmd !== "string" || !agentCmd.trim()) {
    throw new Error(
      `--agent-cmd is required to execute a benchmark (e.g. --agent-cmd "claude -p"). Use --dry-run to preview the suite.`
    );
  }

  let baselineSummary = null;
  if (baseline) {
    const baselineTasks = [];
    for (const task of suite.tasks) {
      const res = runTask(task, { agentCmd, mode: "baseline", timeoutMs });
      baselineTasks.push(res);
      if (onProgress) onProgress({ mode: "baseline", task: res });
    }
    baselineSummary = summarizePass(baselineTasks);
  }

  const skillTasks = [];
  for (const task of suite.tasks) {
    const res = runTask(task, { agentCmd, mode: "skill", skill, skillPath, skillContent, timeoutMs });
    skillTasks.push(res);
    if (onProgress) onProgress({ mode: "skill", task: res });
  }
  const withSkillSummary = summarizePass(skillTasks);

  const delta = baselineSummary ? round(withSkillSummary.pass_rate - baselineSummary.pass_rate, 4) : null;
  const tokens = skill.tokens ?? null;
  const tokensPerPoint =
    delta !== null && delta > 0 && tokens ? Math.round(tokens / (delta * 100)) : null;

  const report = {
    version: 1,
    generated_at: new Date().toISOString(),
    directional: true,
    reproducible: suite.in_repo,
    skill: {
      id: skill.id,
      name: skill.name,
      category: skill.category,
      grade: skill.quality ? skill.quality.grade : null,
      quality_score: skill.quality ? skill.quality.score : null,
      tokens,
    },
    suite: {
      id: suite.id,
      name: suite.name,
      category: suite.category,
      in_repo: suite.in_repo,
      task_count: suite.tasks.length,
    },
    agent_cmd: agentCmd,
    score: {
      pass_rate: withSkillSummary.pass_rate,
      baseline_pass_rate: baselineSummary ? baselineSummary.pass_rate : null,
      delta_vs_baseline: delta,
      tokens,
      tokens_per_pp_lift: tokensPerPoint,
    },
    baseline: baselineSummary,
    with_skill: withSkillSummary,
  };

  if (outFile) {
    const target = path.resolve(outFile);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `${JSON.stringify(report, null, 2)}\n`);
    report.saved_to = target;
  }

  return report;
}

module.exports = {
  BENCH_DIR,
  DEFAULT_TIMEOUT_MS,
  validateSuite,
  listSuites,
  resolveSuite,
  evaluateExpectations,
  buildStdinPrompt,
  runTask,
  runBenchmark,
};
