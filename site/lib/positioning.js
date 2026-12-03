/**
 * Canonical positioning text for the site.
 *
 * Source of truth: POSITIONING.md at the repo root. Non-JS surfaces copy the
 * line verbatim and are checked by tests/positioning.test.js.
 */

const LINE = "Find the right AI skill for your task.";

const CLAUSES = "Curated by task, graded A-F, one-command install. Free and open.";

/** Short enough for a meta description (< 160 chars). */
const SHORT = `${LINE} ${CLAUSES}`;
const MACHINE_SHORT = SHORT;

/** Default <title> suffix when a page supplies no title. */
const TITLE = `Aidentity | ${LINE}`;

const PROOF = [
  { label: "Find", text: "Search by task, role, agent or format. 686 resources." },
  { label: "Grade", text: "12 structural signals, A-F, computed from the file bytes." },
  { label: "Scan", text: "Static scan, SHA-256 digest, 0 critical findings across 531 skills." },
  { label: "Install", text: "One command into Claude Code, Cursor, Codex, Gemini CLI, OpenCode or Copilot." },
];

const NO_CATCH =
  "MIT code · CC0 data · no tracking · no analytics · no account · no runtime network · 39 attributed upstream sources";

const NOT_CLAIMED = [
  "A passing static scan is not a runtime safety guarantee, model-compliance guarantee, or task-quality guarantee.",
  "A quality grade is structural. It is not a benchmark of whether a skill produces a correct result.",
  "Index-only entries were never scanned. They carry no grade, no context cost, and no install command.",
  "Generic resource discovery does not install files or execute scripts.",
  "Client feature parity is not assumed across rules, subagents, commands, hooks, and MCP configuration.",
];

module.exports = { LINE, CLAUSES, MACHINE_SHORT, SHORT, TITLE, PROOF, NO_CATCH, NOT_CLAIMED };
