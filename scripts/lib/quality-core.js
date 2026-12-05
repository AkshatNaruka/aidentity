#!/usr/bin/env node

/**
 * Pure, environment-agnostic quality scoring for agent skills.
 *
 * This is the single source of truth for the twelve structural signals. It has
 * no filesystem, network or Node-only dependency, so the same code grades a
 * file in the CLI, the registry builder, and the browser grader at /check/.
 * The CLI wrapper in ./quality.js supplies directory evidence (companion
 * folders) that a pasted SKILL.md cannot provide.
 *
 * Twelve deterministic, structural signals — one point each — mirroring the
 * SkillsBench 12-point scale so the score is comparable to published research.
 * Nothing here reads network state or asks a model for an opinion: two runs on
 * the same bytes always produce the same grade.
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AidentityQuality = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /** UTF-8 byte length without assuming Node's Buffer or the browser's TextEncoder. */
  function byteLength(text) {
    if (typeof Buffer !== "undefined" && typeof Buffer.byteLength === "function") {
      return Buffer.byteLength(text, "utf8");
    }
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(text).length;
    }
    return unescape(encodeURIComponent(text)).length;
  }

  /**
   * Minimal YAML-frontmatter reader for a SKILL.md file. Handles quoted scalars,
   * folded blocks (`|`, `>`), and nested keys — enough for the spec's frontmatter.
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

  const SIGNAL_KEYS = Object.keys(SIGNAL_LABELS);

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
    return Math.max(0, Math.round(byteLength(text) / 4));
  }

  /**
   * @param {object} input
   * @param {Record<string,string>} input.frontmatter
   * @param {string} input.raw            full SKILL.md
   * @param {string|null} [input.dirName] directory name the spec requires a match
   *   against. Pass null/undefined when grading a pasted file with no folder;
   *   the name is then checked for format only.
   * @param {boolean} [input.hasReferences] skill directory has a references/ folder
   * @param {boolean} [input.hasScripts]    skill directory has a scripts/ folder
   * @param {boolean} [input.hasAssets]     skill directory has an assets/ folder
   * @param {string[]} [input.supportingFiles] other files in the skill directory
   */
  function scoreSkillCore({ frontmatter, raw, dirName = null, hasReferences = false, hasScripts = false, hasAssets = false, supportingFiles = [] }) {
    const fm = frontmatter || {};
    const name = (fm.name || "").trim();
    const description = (fm.description || "").replace(/\s+/g, " ").trim();
    const license = (fm.license || "").trim();
    const body = bodyOf(raw || "");

    const companions = Array.isArray(supportingFiles) ? supportingFiles.length > 0 : false;
    const hasCompanions = companions || hasReferences || hasScripts || hasAssets;

    const bodyTextTokens = tokenCount(body);
    const totalTokens = tokenCount(raw || "");
    const alwaysTokens = Math.max(1, Math.round(byteLength(`${name} ${description}`) / 4));
    // Everything the window gains when the skill activates: the rest of the file.
    const activationTokens = Math.max(0, totalTokens - alwaysTokens);

    const signals = [];

    if (name) signals.push("name");
    const nameFormatOk = name && name.length <= 64 && NAME_RE.test(name);
    const dirMatches = !dirName || name === dirName;
    if (nameFormatOk && dirMatches) signals.push("name_valid");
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
      missing: SIGNAL_KEYS.filter((key) => !signals.includes(key)),
      context: {
        always_tokens: alwaysTokens,
        body_tokens: activationTokens,
        total_tokens: totalTokens,
      },
    };
  }

  /**
   * Infer companion folders from the body of a pasted SKILL.md. A skill that
   * ships references/, scripts/ or assets/ almost always links to them, which is
   * the only evidence available without a directory.
   */
  function inferCompanions(raw) {
    const text = String(raw || "");
    return {
      hasReferences: /(^|[\s(`[])(\.\/)?references\//i.test(text),
      hasScripts: /(^|[\s(`[])(\.\/)?scripts\//i.test(text),
      hasAssets: /(^|[\s(`[])(\.\/)?assets\//i.test(text),
    };
  }

  /** Grade a raw SKILL.md with no directory, inferring companion folders from links. */
  function gradeText(raw, { dirName = null } = {}) {
    const frontmatter = parseFrontmatter(raw || "");
    return scoreSkillCore({ frontmatter, raw: raw || "", dirName, ...inferCompanions(raw) });
  }

  return {
    byteLength,
    parseFrontmatter,
    scoreSkillCore,
    gradeText,
    inferCompanions,
    gradeFor,
    bodyOf,
    tokenCount,
    SIGNAL_LABELS,
    SIGNAL_KEYS,
    GRADES,
    NAME_RE,
    MAX_BODY_TOKENS,
    SMALL_BODY_TOKENS,
  };
});
