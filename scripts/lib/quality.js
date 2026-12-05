#!/usr/bin/env node

/**
 * Quality scoring for agent skills (filesystem wrapper).
 *
 * The twelve-signal rubric lives in ./quality-core.js so the CLI, the registry
 * builder and the browser grader at /check/ grade identical bytes identically.
 * This wrapper adds the one thing a pasted file cannot provide: evidence from
 * the skill directory (references/, scripts/, assets/ and supporting files).
 *
 * Usage (from scripts/build-registry.js):
 *   const { scoreSkill } = require("./lib/quality");
 *   const quality = scoreSkill({ frontmatter, raw, skillDir, dirName });
 */

const fs = require("fs");
const core = require("./quality-core");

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
  const subdirs = listDirs(skillDir);
  return core.scoreSkillCore({
    frontmatter,
    raw,
    dirName,
    hasReferences: subdirs.includes("references"),
    hasScripts: subdirs.includes("scripts"),
    hasAssets: subdirs.includes("assets"),
    supportingFiles: listSupportingFiles(skillDir),
  });
}

module.exports = { ...core, scoreSkill };
