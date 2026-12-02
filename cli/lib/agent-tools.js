/**
 * Agent-native verification and context-economics tools.
 *
 * Shared by the MCP server (`cli/mcp.js`) and tests:
 *   - `requiresSkill({ task, budget, agent, min_grade, limit })`
 *       Returns the minimal verified skill set for a task that fits inside a
 *       token budget, with per-skill match reasons and install state.
 *   - `attest({ skill_id, sha256, global })`
 *       Proves what was loaded: grade, security status, SHA-256 hashes,
 *       lockfile match, and local disk drift check.
 */

const fs = require("fs");
const path = require("path");
const { registry, search, suggest } = require("./search");
const { AGENT_TARGETS } = require("./agents");
const { getSecurityRecord } = require("./setup");
const { listInstalled, contentHash, sourceDirFor } = require("./installed");
const { readLock, gradeAtLeast, GRADE_ORDER } = require("./lock");

const DEFAULT_BUDGET = 6000;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 15;

function normalizeHash(value) {
  if (!value) return null;
  const trimmed = String(value).trim().toLowerCase();
  if (!trimmed) return null;
  return trimmed.startsWith("sha256:") ? trimmed.slice("sha256:".length) : trimmed;
}

function findSkillStrict(id) {
  const exact = registry.skills.find((entry) => entry.id === id);
  if (exact) return exact;
  const partial = registry.skills.filter((entry) => entry.id.endsWith(`/${id}`) || entry.name === id);
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) {
    throw new Error(`"${id}" matches ${partial.length} skills: ${partial.map((s) => s.id).join(", ")}`);
  }
  const near = suggest(id, 5);
  throw new Error(`unknown skill id: ${id}${near.length ? `. Did you mean: ${near.map((s) => s.id).join(", ")}` : ""}`);
}

/**
 * Select the minimal verified skill set for `task` under `budget` tokens.
 */
function requiresSkill({
  task,
  budget = DEFAULT_BUDGET,
  agent = null,
  min_grade: minGrade = null,
  limit = DEFAULT_LIMIT,
  cwd = process.cwd(),
  global = false,
} = {}) {
  if (!task || typeof task !== "string" || !task.trim()) {
    throw new Error("task must be a non-empty string");
  }
  const tokenBudget = Number(budget);
  if (!Number.isFinite(tokenBudget) || tokenBudget <= 0) {
    throw new Error(`budget must be a positive number of tokens, got "${budget}"`);
  }
  const maxSkills = Number(limit);
  if (!Number.isInteger(maxSkills) || maxSkills < 1 || maxSkills > MAX_LIMIT) {
    throw new Error(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }
  if (agent && !AGENT_TARGETS[agent]) {
    throw new Error(`unknown agent "${agent}". Options: ${Object.keys(AGENT_TARGETS).join(", ")}`);
  }
  const effectiveMinGrade = minGrade ? String(minGrade).toUpperCase() : null;
  if (effectiveMinGrade && !GRADE_ORDER.includes(effectiveMinGrade)) {
    throw new Error(`min_grade must be one of ${GRADE_ORDER.slice().reverse().join(", ")}`);
  }

  const candidates = search(task, { limit: 40, distributable: true });
  const installed = listInstalled({ cwd, global });
  const installedById = new Map();
  for (const item of installed) {
    if (!installedById.has(item.id)) installedById.set(item.id, []);
    installedById.get(item.id).push(item);
  }

  const selected = [];
  const seenNames = new Set();
  const skippedOverBudget = [];
  let usedTokens = 0;
  let alwaysTokens = 0;
  let bodyTokens = 0;

  for (const candidate of candidates) {
    if (selected.length >= maxSkills) break;
    if (seenNames.has(candidate.name)) continue;

    const sec = getSecurityRecord(candidate.id);
    if (!sec || !sec.verified) continue;

    const grade = candidate.grade || null;
    if (effectiveMinGrade && !gradeAtLeast(grade, effectiveMinGrade)) continue;

    const skillTokens = candidate.tokens || 0;
    if (usedTokens + skillTokens > tokenBudget) {
      skippedOverBudget.push({
        id: candidate.id,
        name: candidate.name,
        grade,
        tokens: skillTokens,
        reason: `needs ${skillTokens} tokens, only ${tokenBudget - usedTokens} remaining in budget`,
      });
      continue;
    }

    const localEntries = installedById.get(candidate.id) || [];
    const matchingAgents = localEntries.map((entry) => entry.agent);
    const alreadyInstalled = agent ? matchingAgents.includes(agent) : matchingAgents.length > 0;
    const ctx = candidate.context || { always_tokens: 0, body_tokens: skillTokens, total_tokens: skillTokens };

    selected.push({
      id: candidate.id,
      name: candidate.name,
      category: candidate.category,
      grade,
      quality_score: candidate.quality_score ?? null,
      tokens: skillTokens,
      always_tokens: ctx.always_tokens,
      body_tokens: ctx.body_tokens,
      verified: true,
      sha256: sec.sha256 || null,
      license: candidate.license,
      source: candidate.source,
      reason: candidate.why || "matched task keywords",
      already_installed: alreadyInstalled,
      installed_agents: matchingAgents,
      install: agent ? `${candidate.install} --agent ${agent}` : candidate.install,
      content_url: candidate.content_url,
    });

    seenNames.add(candidate.name);
    usedTokens += skillTokens;
    alwaysTokens += ctx.always_tokens;
    bodyTokens += ctx.body_tokens;
  }

  const toInstall = selected.filter((entry) => !entry.already_installed).map((entry) => entry.id);
  const installCommand = toInstall.length
    ? `npx aidentity add ${toInstall.join(" ")}${agent ? ` --agent ${agent}` : ""}`
    : null;

  return {
    task: task.trim(),
    agent: agent || null,
    min_grade: effectiveMinGrade,
    budget: {
      limit: tokenBudget,
      used_tokens: usedTokens,
      always_tokens: alwaysTokens,
      body_tokens: bodyTokens,
      remaining_tokens: tokenBudget - usedTokens,
    },
    count: selected.length,
    skills: selected,
    skipped_over_budget: skippedOverBudget.slice(0, 5),
    install_command: installCommand,
  };
}

function attestSingleSkill(skill, { providedHash = null, lock = null, installed = [], cwd = process.cwd() } = {}) {
  const sec = getSecurityRecord(skill.id);
  const packageHash = skill.distributable && skill.path ? contentHash(sourceDirFor(skill)) : null;
  const lockEntry = lock && lock.skills ? lock.skills[skill.id] || null : null;
  const lockedHash = lockEntry ? lockEntry.sha256 : null;

  const issues = [];
  if (!sec || !sec.verified) {
    issues.push(`security status is ${sec ? sec.status : "unverified"}`);
  }

  // Gather local installs from both the manifest and skills.lock
  const localMap = new Map();
  for (const item of installed.filter((entry) => entry.id === skill.id)) {
    const key = `${item.agent}:${item.path}`;
    localMap.set(key, {
      agent: item.agent,
      path: item.path,
      present: item.present,
      status: item.status,
      disk_hash: item.current_hash,
      matches_package: Boolean(packageHash && item.current_hash === packageHash),
      matches_lock: lockedHash ? item.current_hash === lockedHash : null,
      source: "manifest",
    });
  }
  if (lockEntry && lockEntry.agents) {
    for (const [agent, relPath] of Object.entries(lockEntry.agents)) {
      const key = `${agent}:${relPath}`;
      if (localMap.has(key)) continue;
      const absolute = path.join(cwd, relPath);
      const present = fs.existsSync(absolute);
      const diskHash = present ? contentHash(absolute) : null;
      localMap.set(key, {
        agent,
        path: relPath,
        present,
        status: !present ? "missing" : diskHash === lockedHash ? "ok" : "modified",
        disk_hash: diskHash,
        matches_package: Boolean(packageHash && diskHash === packageHash),
        matches_lock: diskHash === lockedHash,
        source: "lock",
      });
    }
  }

  const localInstalls = Array.from(localMap.values());
  let drift = false;
  for (const entry of localInstalls) {
    if (!entry.present) {
      drift = true;
      issues.push(`${entry.agent}: ${entry.path} is missing on disk`);
    } else if (entry.status !== "ok") {
      drift = true;
      issues.push(`${entry.agent}: ${entry.path} has been modified since install`);
    } else if (entry.matches_lock === false) {
      drift = true;
      issues.push(`${entry.agent}: ${entry.path} does not match skills.lock`);
    } else if (packageHash && !entry.matches_package) {
      issues.push(`${entry.agent}: ${entry.path} differs from current registry bytes (outdated)`);
    }
  }

  const normalizedProvided = normalizeHash(providedHash);
  let providedMatches = null;
  if (normalizedProvided) {
    const known = [
      normalizeHash(sec && sec.sha256),
      normalizeHash(packageHash),
      normalizeHash(lockedHash),
    ].filter(Boolean);
    providedMatches = known.includes(normalizedProvided);
    if (!providedMatches) {
      issues.push(`provided sha256 (${providedHash}) does not match the verified skill hash`);
    }
  }

  const attested = Boolean(sec && sec.verified) && !drift && (normalizedProvided ? providedMatches === true : true);

  return {
    id: skill.id,
    name: skill.name,
    attested,
    verified: Boolean(sec && sec.verified),
    security_status: sec ? sec.status : "unverified",
    grade: skill.quality ? skill.quality.grade : null,
    quality_score: skill.quality ? skill.quality.score : null,
    tokens: skill.tokens ?? null,
    context: skill.context || null,
    license: skill.source.license,
    source: skill.source.repo,
    locked: Boolean(lockEntry),
    hashes: {
      registry_sha256: sec && sec.sha256 ? sec.sha256 : null,
      package_content_hash: packageHash,
      locked_hash: lockedHash,
      provided_hash: providedHash || null,
      provided_hash_matches: providedMatches,
    },
    local_installs: localInstalls,
    drift,
    issues,
  };
}

/**
 * Prove what was loaded: grade, verification status, hashes, and local drift.
 */
function attest({ skill_id: skillId = null, sha256 = null, cwd = process.cwd(), global = false } = {}) {
  const lock = global ? null : readLock(cwd);
  const installed = listInstalled({ cwd, global });

  if (skillId) {
    const skill = findSkillStrict(skillId);
    return {
      scope: "skill",
      ...attestSingleSkill(skill, { providedHash: sha256, lock, installed, cwd }),
    };
  }

  if (sha256) {
    const target = normalizeHash(sha256);
    if (!target) throw new Error("sha256 must be a non-empty hash string");

    let matched = registry.skills.find((skill) => {
      const sec = getSecurityRecord(skill.id);
      return sec && normalizeHash(sec.sha256) === target;
    });
    if (!matched) {
      const fromInstalled = installed.find(
        (item) => normalizeHash(item.content_hash) === target || normalizeHash(item.current_hash) === target
      );
      if (fromInstalled) matched = registry.skills.find((skill) => skill.id === fromInstalled.id);
    }
    if (!matched && lock && lock.skills) {
      const lockId = Object.keys(lock.skills).find((id) => normalizeHash(lock.skills[id].sha256) === target);
      if (lockId) matched = registry.skills.find((skill) => skill.id === lockId);
    }
    if (!matched) {
      matched = registry.skills.find(
        (skill) => skill.distributable && skill.path && normalizeHash(contentHash(sourceDirFor(skill))) === target
      );
    }

    if (!matched) {
      return {
        scope: "hash",
        attested: false,
        verified: false,
        provided_hash: sha256,
        match: null,
        issues: ["hash does not match any verified skill in the registry or local workspace"],
      };
    }

    return {
      scope: "hash",
      ...attestSingleSkill(matched, { providedHash: sha256, lock, installed, cwd }),
    };
  }

  // Workspace attestation: every installed or locked skill.
  const ids = new Set();
  for (const item of installed) {
    if (item.kind === "skill") ids.add(item.id);
  }
  if (lock && lock.skills) {
    for (const id of Object.keys(lock.skills)) ids.add(id);
  }

  const records = [];
  for (const id of Array.from(ids).sort()) {
    const skill = registry.skills.find((entry) => entry.id === id);
    if (!skill) {
      records.push({
        id,
        name: path.basename(id),
        attested: false,
        verified: false,
        security_status: "unknown",
        grade: null,
        quality_score: null,
        tokens: null,
        locked: Boolean(lock && lock.skills && lock.skills[id]),
        drift: true,
        issues: ["skill is no longer present in the registry"],
      });
      continue;
    }
    records.push(attestSingleSkill(skill, { lock, installed, cwd }));
  }

  const drifted = records.filter((r) => r.drift).length;
  const unverified = records.filter((r) => !r.verified).length;
  const attestedCount = records.filter((r) => r.attested).length;
  const totalTokens = records.reduce((sum, r) => sum + (r.tokens || 0), 0);

  return {
    scope: "workspace",
    cwd,
    global: Boolean(global),
    lock_exists: Boolean(lock),
    attested: records.every((r) => r.attested),
    summary: {
      total: records.length,
      attested: attestedCount,
      drifted,
      unverified,
      tokens: totalTokens,
    },
    skills: records,
  };
}

module.exports = {
  DEFAULT_BUDGET,
  DEFAULT_LIMIT,
  requiresSkill,
  attest,
};
