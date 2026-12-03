#!/usr/bin/env node

/**
 * Quality scoring for agent skills.
 *
 * Twelve deterministic, structural signals — one point each — mirroring the
 * SkillsBench 12-point scale so the score is comparable to published research.
 * Nothing here reads network state or asks a model for an opinion: two runs on
 * the same bytes always produce the same grade.
 *
 * Usage (from scripts/build-registry.js):
 *   const { scoreSkill } = require("./lib/quality");
 *   const quality = scoreSkill({ frontmatter, raw, skillDir, dirName });
 */

const fs = require("fs");
const path = require("path");

/**
 * Minimal YAML-frontmatter reader for a SKILL.md file. Handles quoted scalars,
 * folded blocks (`|`, `>`), and nested keys — enough for the spec's frontmatter.
 * Shared by the CLI `check` command so it grades the same bytes as the builder.
 */
function parseFrontmatter(raw) {
  if (!raw.startsWith("---")) return {};
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return {};
  const out = {};
  let key = null;
  let buffer = [];
  for (const line of raw.slice(3, end).split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (match && !line.startsWith(" ")) {
      if (key && buffer.length) out[key] = buffer.join(" ").replace(/\s+/g, " ").trim();
      key = match[1];
      const rest = match[2].trim();
      buffer = rest && !/^[|>][-+]?$/.test(rest) ? [rest.replace(/^["']|["']$/g, "")] : [];
      continue;
    }
    if (key && line.trim() && !/^[|>][-+]?$/.test(line.trim())) buffer.push(line.trim());
  }
  if (key && buffer.length) out[key] = buffer.join(" ").replace(/\s+/g, " ").trim();
  return out;
}

const TRIGGER_RE = new RegExp(
  [
    "use (it |this )?when",
    "use (it |this )?for",
    "use (it |this )?before",
    "use this skill",
    "load (it|this skill|this) (when|before|for)",
    "trigger(?:s|ed)? (?:on|when)",
    "when the user",
    "when you(?:'re| are)?",
    "when (?:working|doing|handling|building|debugging|editing|writing|asked|reviewing|deploying)",
    "before (?:writing|using|running|editing|changing|you|making|merging|shipping)",
    "applies (?:when|to)",
  ].join("|"),
  "i"
);

const STEPS_RE = /(^|\n)\s*(?:\d+[.)]\s+\S|step\s+\d+|#{1,6}\s*.*\b(steps?|process|workflow|procedure|instructions?|how to)\b)/im;

const EXAMPLE_RE = /(^|\n)\s*(?:```|~~~)|(^|\n)#{1,6}\s*.*\b(example|examples|usage|sample|demo)\b/im;

const VERIFY_RE =
  /\b(verif(?:y|ies|ication)|expected (?:output|result|behaviou?r)|validate|check that|confirm that|assert|smoke test|run the tests?)\b/i;

const EDGE_RE =
  /\b(edge cases?|common (?:mistakes?|errors?|pitfalls?|failures?)|troubleshoot\w*|if .{0,60}\bfails?\b|error handling|failure modes?|known limitations?)\b/i;

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const MAX_BODY_TOKENS = 6000;
const SMALL_BODY_TOKENS = 800;

const SIGNAL_LABELS = {
  name: "Declares a name",
  name_valid: "Name matches the spec",
  description: "Has a description",
  description_specific: "Description is specific",
  trigger: "Says when to use it",
  steps: "Has step-by-step instructions",
  examples: "Includes examples",
  verification: "Tells the agent how to verify",
  edge_cases: "Covers failure modes",
  context_budget: "Fits a context budget",
  disclosure: "Uses progressive disclosure",
  license: "Declares a license",
};

// Score -> grade. Calibrated from the live registry distribution so that A is
// genuinely scarce. See docs/superpowers/specs/2026-12-02-scope-expansion-design.md.
const GRADES = [
  { min: 11, grade: "A" },
  { min: 10, grade: "B" },
  { min: 8, grade: "C" },
  { min: 6, grade: "D" },
  { min: 0, grade: "F" },
];

function gradeFor(score) {
  return GRADES.find((entry) => score >= entry.min).grade;
}

function bodyOf(raw) {
  if (!raw.startsWith("---")) return raw;
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return raw;
  const after = raw.indexOf("\n", end + 4);
  return after === -1 ? "" : raw.slice(after + 1);
}

function tokenCount(text) {
  return Math.max(0, Math.round(Buffer.byteLength(text, "utf8") / 4));
}

function listDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function listSupportingFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "SKILL.md")
    .map((entry) => entry.name);
}

/**
 * @param {object} input
 * @param {Record<string,string>} input.frontmatter
 * @param {string} input.raw            full SKILL.md
 * @param {string} input.skillDir       absolute path of the skill directory
 * @param {string} input.dirName        directory name the spec requires a match against
 */
function scoreSkill({ frontmatter, raw, skillDir, dirName }) {
  const name = (frontmatter.name || "").trim();
  const description = (frontmatter.description || "").replace(/\s+/g, " ").trim();
  const license = (frontmatter.license || "").trim();
  const body = bodyOf(raw);

  const subdirs = listDirs(skillDir);
  const supportingFiles = listSupportingFiles(skillDir);
  const hasReferences = subdirs.includes("references");
  const hasCompanions = supportingFiles.length > 0 || hasReferences || subdirs.includes("scripts") || subdirs.includes("assets");

  const bodyTextTokens = tokenCount(body);
  const totalTokens = tokenCount(raw);
  const alwaysTokens = Math.max(1, Math.round(Buffer.byteLength(`${name} ${description}`, "utf8") / 4));
  // Everything the window gains when the skill activates: the rest of the file.
  const activationTokens = Math.max(0, totalTokens - alwaysTokens);

  const signals = [];

  if (name) signals.push("name");
  if (name && name.length <= 64 && NAME_RE.test(name) && name === dirName) signals.push("name_valid");
  if (description) signals.push("description");
  if (description.length >= 120) signals.push("description_specific");
  if (TRIGGER_RE.test(description)) signals.push("trigger");
  if (STEPS_RE.test(body)) signals.push("steps");
  if (EXAMPLE_RE.test(body)) signals.push("examples");
  if (VERIFY_RE.test(body)) signals.push("verification");
  if (EDGE_RE.test(body)) signals.push("edge_cases");
  if (bodyTextTokens <= MAX_BODY_TOKENS || hasReferences) signals.push("context_budget");
  if (hasCompanions || bodyTextTokens < SMALL_BODY_TOKENS) signals.push("disclosure");
  if (license) signals.push("license");

  const score = signals.length;

  return {
    score,
    grade: gradeFor(score),
    signals,
    missing: Object.keys(SIGNAL_LABELS).filter((key) => !signals.includes(key)),
    context: {
      always_tokens: alwaysTokens,
      body_tokens: activationTokens,
      total_tokens: totalTokens,
    },
  };
}

module.exports = { scoreSkill, gradeFor, bodyOf, tokenCount, parseFrontmatter, SIGNAL_LABELS, GRADES, NAME_RE };
