#!/usr/bin/env node

/**
 * `aidentity check` — grade any skill without installing anything.
 *
 * The zero-commitment first step. It reads bytes, never executes them, never
 * writes, never opens a socket, and never needs an account. A local file is
 * explicitly reported as "not scanned": a structural grade is not a security
 * verdict. That distinction is the whole point of the command.
 *
 * Targets:
 *   a local SKILL.md path
 *   a skill directory containing SKILL.md
 *   a registry id (exact, /suffix, or name)
 */

const fs = require("fs");
const path = require("path");

const { scoreSkill, parseFrontmatter } = require("../../scripts/lib/quality");
const { renderBadge, badgeMarkdown } = require("./badge");
const REGISTRY = require("../../registry/skills.json");
const SECURITY = require("../../registry/security.json");

const SIGNAL_TOTAL = 12;

class CheckError extends Error {
  constructor(message, code = 2) {
    super(message);
    this.code = code;
  }
}

function resolveRegistryId(target) {
  const exact = REGISTRY.skills.find((skill) => skill.id === target);
  if (exact) return exact;

  const partial = REGISTRY.skills.filter(
    (skill) => skill.id.endsWith(`/${target}`) || skill.name === target
  );
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) {
    throw new CheckError(
      `"${target}" matches ${partial.length} skills. Be more specific:\n  ${partial.map((s) => s.id).join("\n  ")}`
    );
  }
  return null;
}

function localSkillFile(target) {
  const resolved = path.resolve(process.cwd(), target);
  if (!fs.existsSync(resolved)) return null;
  const stat = fs.statSync(resolved);
  if (stat.isDirectory()) {
    const candidate = path.join(resolved, "SKILL.md");
    return fs.existsSync(candidate) ? candidate : null;
  }
  return resolved;
}

/**
 * @param {string} target - path, directory, or registry id
 * @returns {object} a deterministic report object
 */
function check(target) {
  if (!target) throw new CheckError("usage: aidentity check <path-to-SKILL.md | skill-id>");

  const file = localSkillFile(target);

  if (file) {
    const raw = fs.readFileSync(file, "utf8");
    const fm = parseFrontmatter(raw);
    const dirName = path.basename(path.dirname(file));
    const result = scoreSkill({ frontmatter: fm, raw, skillDir: path.dirname(file), dirName });

    return {
      source: "local",
      id: null,
      name: fm.name || dirName,
      path: path.relative(process.cwd(), file),
      grade: result.grade,
      score: result.score,
      signals_total: SIGNAL_TOTAL,
      missing: result.missing,
      context: result.context,
      license: fm.license || "not declared",
      scan: "not scanned (local file)",
      verified: false,
      sha256: null,
      badge: null,
      note: "Structural grade only. No security scan was run on this file.",
    };
  }

  const skill = resolveRegistryId(target);
  if (!skill) {
    throw new CheckError(
      `No file at "${target}" and no registry skill with that id.\n  Try: npx aidentity search "${target}"`
    );
  }

  const record = SECURITY.skills && SECURITY.skills[skill.id];
  const scanned = Boolean(record && record.verified);

  return {
    source: "registry",
    id: skill.id,
    name: skill.name,
    path: skill.path || null,
    grade: skill.quality ? skill.quality.grade : null,
    score: skill.quality ? skill.quality.score : null,
    signals_total: SIGNAL_TOTAL,
    missing: skill.quality ? skill.quality.missing : [],
    context: skill.context || null,
    license: skill.source.license || "not declared",
    scan: scanned ? "verified" : skill.indexed_only ? "unscanned (index-only)" : "failed",
    verified: scanned,
    sha256: record && record.sha256 ? record.sha256 : null,
    badge: skill.quality ? badgeMarkdown(skill.id, { grade: skill.quality.grade, tokens: skill.tokens }) : null,
    note: skill.indexed_only
      ? "Index-only entry: content was never scanned and carries no grade."
      : "Static scan evidence, not a runtime safety guarantee.",
  };
}

/** Human-readable, deterministic. Colour is applied by the CLI layer, not here. */
function formatReport(report) {
  const lines = [];
  const add = (label, value) => lines.push(`${label.padEnd(20)}${value}`);

  add("name", report.name);
  if (report.id) add("id", report.id);
  add(
    "grade",
    report.grade ? `${report.grade}  (${report.score}/${report.signals_total})` : "ungraded"
  );
  add("missing", report.missing.length ? report.missing.join(", ") : "none");
  if (report.context) {
    const { always_tokens: always, body_tokens: body, total_tokens: total } = report.context;
    add("context", `${always} always + ${body} on use = ${total} tokens`);
  } else {
    add("context", "not measured");
  }
  add("license", report.license);
  add("scan", report.scan);
  if (report.sha256) add("sha256", report.sha256.slice(0, 16));
  add(
    "badge",
    report.source === "registry"
      ? `npx aidentity badge ${report.id} --markdown`
      : "npx aidentity check <path> --svg > badge.svg"
  );
  lines.push("");
  lines.push(report.note);
  return lines.join("\n");
}

/** A self-contained SVG the publisher can save next to their own README. */
function renderLocalBadge(report) {
  return renderBadge({
    grade: report.grade,
    tokens: report.context ? report.context.total_tokens : 0,
    indexedOnly: !report.grade,
  });
}

module.exports = { check, formatReport, renderLocalBadge, CheckError, SIGNAL_TOTAL };
