/**
 * Canonical positioning text for the site.
 *
 * Source of truth: POSITIONING.md at the repo root. Non-JS surfaces copy the
 * line verbatim and are checked by tests/positioning.test.js.
 */

const LINE = "Check any AI skill before you install it.";

const CLAUSES = "A-F grade, 7-gate security scan, exact token cost. One command. Free and open.";

/**
 * Agent-facing machine files (llms.txt, .well-known/*, feed) must not claim a
 * fixed gate count — see the honesty guardrail in tests/seo-aeo-geo.test.js.
 * "Static security scan" is also plainer English than "7-gate".
 */
const MACHINE_CLAUSES = "A-F grade, static security scan, exact token cost. One command. Free and open.";

/** Short enough for a meta description (< 160 chars). */
const SHORT = `${LINE} ${CLAUSES}`;
const MACHINE_SHORT = `${LINE} ${MACHINE_CLAUSES}`;

/** Default <title> suffix when a page supplies no title. */
const TITLE = `Aidentity | ${LINE}`;

const PROOF = [
  { label: "Grade", text: "12 structural signals, A-F, computed from the file bytes." },
  { label: "Scan", text: "7 gates, SHA-256 digest, 0 critical findings across 531 skills." },
  { label: "Cost", text: "Always-loaded vs on-activation tokens; median 2,173." },
  { label: "Proof", text: "skills.lock and aidentity ci fail a PR on drift." },
];

const NO_CATCH =
  "MIT code · CC0 data · no tracking · no analytics · no account · no runtime network · 37 attributed upstream sources";

const NOT_CLAIMED = [
  "A passing static scan is not a runtime safety guarantee, model-compliance guarantee, or task-quality guarantee.",
  "A quality grade is structural. It is not a benchmark of whether a skill produces a correct result.",
  "Index-only entries were never scanned. They carry no grade, no context cost, and no install command.",
  "Generic resource discovery does not install files or execute scripts.",
  "Client feature parity is not assumed across rules, subagents, commands, hooks, and MCP configuration.",
];

module.exports = { LINE, CLAUSES, MACHINE_CLAUSES, SHORT, MACHINE_SHORT, TITLE, PROOF, NO_CATCH, NOT_CLAIMED };
