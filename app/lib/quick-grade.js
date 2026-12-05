/**
 * Quick grade for the menubar. Electron-free so the logic can run under
 * `node --test` on any platform; main.js only supplies the file dialog.
 */

const path = require("node:path");

function summarize(report) {
  const grade = report.grade || "indexed";
  const tokens = (report.context && report.context.total_tokens) || 0;
  const score = Number.isFinite(report.score) ? report.score : null;
  const missing = Array.isArray(report.missing) ? report.missing : [];
  const label = report.name || path.basename(report.path || "skill");
  return {
    grade,
    tokens,
    score,
    missing,
    title: `Aidentity: ${grade}`,
    body: `${label} · ${tokens.toLocaleString("en-US")} tokens${score != null ? ` · ${score}/12 signals` : ""}`,
    detail: missing.length ? `Missing: ${missing.join(", ")}` : "All recorded signals present.",
  };
}

function gradeFile(file, deps = {}) {
  const check = deps.check || require("../../cli/lib/check").check;
  return check(file);
}

module.exports = { summarize, gradeFile };
