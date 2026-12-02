/**
 * skills.lock — the reproducible, reviewable record of which skills a project
 * depends on.
 *
 * `.aidentity/installed.json` is a machine-local manifest. `skills.lock` lives
 * at the project root, is meant to be committed, and contains no timestamps,
 * so it only changes when the set of skills or their bytes change. That is what
 * makes it useful in code review and in CI:
 *
 *   aidentity add <id>   records the skill, its content hash, grade and cost
 *   aidentity ci         fails when installed skills drift from the lock,
 *                        lose verification, exceed a token budget, or fall
 *                        below a minimum grade
 *   aidentity sync       installs exactly what the lock says (like `npm ci`)
 *
 * Shape:
 *   {
 *     "version": 1,
 *     "policy": { "budget": 20000, "min_grade": "C" },     // optional
 *     "skills": {
 *       "<id>": {
 *         "sha256": "sha256:…",
 *         "source": "owner/repo",
 *         "license": "MIT",
 *         "grade": "B",
 *         "tokens": 808,
 *         "agents": { "claude": ".claude/skills/<name>" }
 *       }
 *     }
 *   }
 */

const fs = require("fs");
const path = require("path");

const LOCK_FILE = "skills.lock";
const LOCK_VERSION = 1;
const GRADE_ORDER = ["F", "D", "C", "B", "A"];

function lockPath(cwd = process.cwd()) {
  return path.join(cwd, LOCK_FILE);
}

function emptyLock() {
  return { version: LOCK_VERSION, skills: {} };
}

function readLock(cwd = process.cwd()) {
  const file = lockPath(cwd);
  if (!fs.existsSync(file)) return null;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`corrupt ${LOCK_FILE} at ${file}: ${error.message}`);
  }
  if (parsed.version && parsed.version > LOCK_VERSION) {
    throw new Error(`${LOCK_FILE} is version ${parsed.version}; this aidentity understands up to ${LOCK_VERSION}. Upgrade aidentity.`);
  }
  return {
    version: LOCK_VERSION,
    ...(parsed.policy ? { policy: parsed.policy } : {}),
    skills: parsed.skills && typeof parsed.skills === "object" ? parsed.skills : {},
  };
}

function sortObject(object) {
  return Object.fromEntries(Object.keys(object).sort().map((key) => [key, object[key]]));
}

/** Deterministic serialisation: sorted ids, sorted agents, no timestamps. */
function serializeLock(lock) {
  const skills = {};
  for (const id of Object.keys(lock.skills).sort()) {
    const entry = lock.skills[id];
    skills[id] = {
      sha256: entry.sha256,
      source: entry.source,
      license: entry.license,
      grade: entry.grade ?? null,
      tokens: entry.tokens ?? null,
      agents: sortObject(entry.agents || {}),
    };
  }
  const payload = { version: LOCK_VERSION };
  if (lock.policy && Object.keys(lock.policy).length) payload.policy = sortObject(lock.policy);
  payload.skills = skills;
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function writeLock(lock, cwd = process.cwd()) {
  const file = lockPath(cwd);
  const next = serializeLock(lock);
  // Never rewrite an identical file: keeps mtimes and git status quiet.
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === next) return false;
  fs.writeFileSync(file, next);
  return true;
}

/** Record installs. `installs` is `[{ skill, agent, path, sha256 }]`. */
function recordInstalls(installs, cwd = process.cwd()) {
  if (!installs.length) return false;
  const lock = readLock(cwd) || emptyLock();
  for (const { skill, agent, path: relPath, sha256 } of installs) {
    const previous = lock.skills[skill.id];
    // Keep other agents' records even when the bytes change: if they were not
    // reinstalled too, `ci` flags the mismatch instead of hiding it.
    const agents = { ...(previous ? previous.agents : {}) };
    agents[agent] = relPath;
    lock.skills[skill.id] = {
      sha256,
      source: skill.source.repo,
      license: skill.source.license,
      grade: skill.quality ? skill.quality.grade : null,
      tokens: skill.tokens ?? null,
      agents,
    };
  }
  return writeLock(lock, cwd);
}

/** Remove an agent install, or the whole entry when no agent is given. */
function recordRemoval({ id, agent }, cwd = process.cwd()) {
  const lock = readLock(cwd);
  if (!lock || !lock.skills[id]) return false;
  if (agent) {
    delete lock.skills[id].agents[agent];
    if (!Object.keys(lock.skills[id].agents).length) delete lock.skills[id];
  } else {
    delete lock.skills[id];
  }
  return writeLock(lock, cwd);
}

function gradeAtLeast(grade, minimum) {
  if (!minimum) return true;
  if (!grade) return false;
  return GRADE_ORDER.indexOf(grade) >= GRADE_ORDER.indexOf(minimum);
}

/**
 * Verify a project against its lock. Pure with respect to its inputs: the
 * caller passes the registry, a security lookup and a hash function, which
 * keeps this testable without the real package.
 *
 * Problem levels:
 *   error — `ci` fails: missing, modified, unknown, unverified, budget, grade
 *   warn  — `ci` passes unless --strict: the registry ships newer bytes
 */
function check({
  cwd = process.cwd(),
  registry,
  securityFor,
  hashOf,
  packageHashOf,
  budget,
  minGrade,
  strict = false,
}) {
  const lock = readLock(cwd);
  if (!lock) {
    return {
      ok: false,
      lock: lockPath(cwd),
      lock_exists: false,
      entries: [],
      tokens: 0,
      problems: [{ level: "error", id: null, code: "no-lock", message: `no ${LOCK_FILE} in ${cwd}. Install a skill with aidentity add, or run aidentity lock to adopt existing installs.` }],
    };
  }

  const policy = lock.policy || {};
  const effectiveBudget = budget != null ? Number(budget) : policy.budget != null ? Number(policy.budget) : null;
  const effectiveMinGrade = (minGrade || policy.min_grade || "").toUpperCase() || null;
  if (effectiveMinGrade && !GRADE_ORDER.includes(effectiveMinGrade)) {
    throw new Error(`invalid minimum grade "${effectiveMinGrade}". Use one of ${GRADE_ORDER.slice().reverse().join(", ")}.`);
  }
  if (effectiveBudget != null && !Number.isFinite(effectiveBudget)) {
    throw new Error(`invalid budget "${budget ?? policy.budget}". Use a number of tokens.`);
  }

  const problems = [];
  const entries = [];
  let tokens = 0;

  for (const [id, entry] of Object.entries(lock.skills).sort(([a], [b]) => a.localeCompare(b))) {
    const skill = registry.skills.find((candidate) => candidate.id === id);
    const local = [];
    const add = (level, code, message) => {
      const problem = { level, id, code, message };
      local.push(problem);
      problems.push(problem);
    };

    if (!skill) {
      add("error", "unknown", "not in the registry any more");
    } else {
      const security = securityFor(id);
      if (!security || !security.verified) add("error", "unverified", `security status is ${security ? security.status : "unknown"}`);
      const grade = skill.quality ? skill.quality.grade : null;
      if (!gradeAtLeast(grade, effectiveMinGrade)) add("error", "grade", `${grade || "ungraded"} is below the minimum ${effectiveMinGrade}`);
      tokens += skill.tokens || entry.tokens || 0;
      if (packageHashOf) {
        const packaged = packageHashOf(skill);
        if (packaged && packaged !== entry.sha256) {
          add(strict ? "error" : "warn", "outdated", "the registry ships different bytes; run aidentity update and commit the new lock");
        }
      }
    }

    const agents = Object.entries(entry.agents || {});
    if (!agents.length) add("error", "no-install", "locked but not installed for any agent");
    for (const [agent, relPath] of agents) {
      const absolute = path.join(cwd, relPath);
      const actual = hashOf(absolute);
      if (!actual) add("error", "missing", `${agent}: ${relPath} is missing`);
      else if (actual !== entry.sha256) add("error", "modified", `${agent}: ${relPath} does not match the locked hash`);
    }

    entries.push({
      id,
      grade: skill && skill.quality ? skill.quality.grade : entry.grade,
      tokens: skill ? skill.tokens : entry.tokens,
      agents: Object.keys(entry.agents || {}),
      status: local.some((p) => p.level === "error") ? "fail" : local.length ? "warn" : "ok",
      problems: local,
    });
  }

  if (effectiveBudget != null && tokens > effectiveBudget) {
    problems.push({
      level: "error",
      id: null,
      code: "budget",
      message: `locked skills cost ~${tokens} tokens, over the ${effectiveBudget}-token budget by ${tokens - effectiveBudget}`,
    });
  }

  return {
    ok: !problems.some((problem) => problem.level === "error"),
    lock: lockPath(cwd),
    lock_exists: true,
    policy: { budget: effectiveBudget, min_grade: effectiveMinGrade, strict },
    entries,
    tokens,
    problems,
  };
}

/** Markdown report for a GitHub job summary or `gh pr comment --body-file`. */
function renderMarkdown(report) {
  const lines = [`### Aidentity skills check: ${report.ok ? "pass" : "fail"}`, ""];
  if (!report.lock_exists) {
    lines.push(`No \`${LOCK_FILE}\` found. Run \`npx aidentity lock\` and commit it.`);
    return `${lines.join("\n")}\n`;
  }
  const { budget, min_grade: minGrade } = report.policy;
  lines.push(
    `${report.entries.length} locked skill${report.entries.length === 1 ? "" : "s"} · ~${report.tokens.toLocaleString("en-US")} tokens` +
      (budget != null ? ` of a ${budget.toLocaleString("en-US")}-token budget` : "") +
      (minGrade ? ` · minimum grade ${minGrade}` : ""),
    ""
  );
  if (report.entries.length) {
    lines.push("| | Skill | Grade | Tokens | Agents | Notes |", "|---|---|---|---:|---|---|");
    for (const entry of report.entries) {
      const mark = entry.status === "ok" ? "✅" : entry.status === "warn" ? "⚠️" : "❌";
      const notes = entry.problems.map((problem) => `${problem.code}: ${problem.message}`).join("<br>").replace(/\|/g, "\\|");
      lines.push(`| ${mark} | \`${entry.id}\` | ${entry.grade || "-"} | ${entry.tokens ?? "?"} | ${entry.agents.join(", ")} | ${notes} |`);
    }
    lines.push("");
  }
  for (const problem of report.problems.filter((p) => !p.id)) lines.push(`- ❌ **${problem.code}**: ${problem.message}`);
  return `${lines.join("\n").trimEnd()}\n`;
}

module.exports = {
  LOCK_FILE,
  LOCK_VERSION,
  GRADE_ORDER,
  lockPath,
  emptyLock,
  readLock,
  writeLock,
  serializeLock,
  recordInstalls,
  recordRemoval,
  gradeAtLeast,
  check,
  renderMarkdown,
};
