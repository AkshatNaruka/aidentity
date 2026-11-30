#!/usr/bin/env node
/**
 * Stable launcher for the Aidentity stdio MCP server.
 *
 * Clients point at this file instead of a package path, so a half-written
 * working tree, a moved checkout, or a switched Node version cannot break the
 * handshake. It picks the healthiest Aidentity install, then loads that copy's
 * cli/mcp.js in this process (one process, one stdio pair).
 *
 * Candidate order:
 *   1. $AIDENTITY_ROOT, when set
 *   2. the checkout this launcher lives in, when it is healthy
 *   3. the global npm install
 *   4. the stable npm snapshot (~/.local/share/aidentity-stable)
 *   5. any healthy checkout as a last resort
 *
 * Modes:
 *   (default)      serve MCP on stdin/stdout
 *   --print-target  print the chosen package root and exit
 *   --check         print a JSON health report and exit
 *
 * stdout carries JSON-RPC only while serving. Diagnostics go to stderr and
 * ~/.aidentity/logs/mcp.log.
 */

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { createRequire } = require("module");

const HOME = os.homedir();
const LOG = path.join(HOME, ".aidentity/logs/mcp.log");
const STABLE = path.join(HOME, ".local/share/aidentity-stable/node_modules/aidentity");
const GLOBAL = path.join(HOME, ".local/lib/node_modules/aidentity");

const BASE_REQUIRED = ["package.json", "cli/mcp.js", "registry/catalog.json", "registry/skills.json"];
const IN_PROGRESS = ["MERGE_HEAD", "rebase-merge", "rebase-apply", "CHERRY_PICK_HEAD", "REVERT_HEAD"];
const REQUIRED_LIBS = [
  "cli/lib/search.js",
  "cli/lib/agents.js",
  "cli/lib/setup.js",
  "cli/lib/installed.js",
  "cli/lib/mcp-tools.js",
  "cli/lib/resources.js",
  "cli/lib/powers.js",
];

const args = process.argv.slice(2);
const MODE = args.includes("--print-target") ? "target" : args.includes("--check") ? "check" : "serve";

function log(message) {
  if (MODE !== "serve") return;
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    fs.mkdirSync(path.dirname(LOG), { recursive: true });
    try {
      if (fs.statSync(LOG).size > 262144) fs.writeFileSync(LOG, "");
    } catch {}
    fs.appendFileSync(LOG, line);
  } catch {}
  try {
    process.stderr.write(`aidentity-mcp: ${message}\n`);
  } catch {}
}

function hasConflictMarkers(file) {
  try {
    return /^<<<<<<< |^>>>>>>> /m.test(fs.readFileSync(file, "utf8"));
  } catch {
    return false;
  }
}

function gitOperationInProgress(root) {
  const gitDir = path.join(root, ".git");
  try {
    if (fs.statSync(gitDir).isFile()) return []; // worktree pointer, treat as clean
  } catch {
    return [];
  }
  return IN_PROGRESS.filter((name) => fs.existsSync(path.join(gitDir, name)));
}

function health(root) {
  const problems = [];
  for (const rel of [...BASE_REQUIRED, ...REQUIRED_LIBS]) {
    if (!fs.existsSync(path.join(root, rel))) problems.push(`missing ${rel}`);
  }
  for (const rel of ["cli/mcp.js", ...REQUIRED_LIBS]) {
    const file = path.join(root, rel);
    if (fs.existsSync(file) && hasConflictMarkers(file)) problems.push(`unresolved conflict in ${rel}`);
  }
  try {
    JSON.parse(fs.readFileSync(path.join(root, "registry/catalog.json"), "utf8"));
  } catch (error) {
    problems.push(`registry/catalog.json unreadable (${error.message})`);
  }
  if (!problems.length) {
    const busy = gitOperationInProgress(root);
    if (busy.length) problems.push(`git operation in progress (${busy.join(", ")})`);
  }
  return { ok: problems.length === 0, problems };
}

function candidateRoots() {
  const self = path.resolve(__dirname, "..");
  const list = [];
  const push = (root, label) => {
    if (!root) return;
    const resolved = path.resolve(root);
    if (list.some((item) => item.root === resolved)) return;
    list.push({ root: resolved, label });
  };
  push(process.env.AIDENTITY_ROOT, "AIDENTITY_ROOT");
  push(self, "launcher checkout");
  push(GLOBAL, "global npm install");
  push(STABLE, "stable snapshot");
  push(path.join(HOME, "Desktop/aidentity"), "home checkout");
  return list;
}

function resolveTarget() {
  const inspected = [];
  let fallback = null;
  for (const candidate of candidateRoots()) {
    const result = health(candidate.root);
    inspected.push({ ...candidate, ...result });
    if (result.ok) return { root: candidate.root, label: candidate.label, inspected };
    if (!fallback && fs.existsSync(path.join(candidate.root, "cli/mcp.js"))) {
      fallback = candidate;
    }
  }
  if (fallback) {
    inspected.push({ ...fallback, ok: false, problems: ["used as a last resort"] });
    return { root: fallback.root, label: `${fallback.label} (unhealthy, last resort)`, inspected };
  }
  return { root: null, label: null, inspected };
}

function start() {
  const target = resolveTarget();
  if (MODE === "check") {
    process.stdout.write(
      JSON.stringify(
        {
          ok: Boolean(target.root),
          chosen: target.root,
          label: target.label,
          candidates: target.inspected,
        },
        null,
        2
      ) + "\n"
    );
    process.exit(target.root ? 0 : 1);
  }
  if (MODE === "target") {
    if (!target.root) {
      process.stderr.write("aidentity-mcp: no usable installation found\n");
      process.exit(1);
    }
    process.stdout.write(target.root + "\n");
    process.exit(0);
  }
  if (!target.root) {
    log("no usable Aidentity installation found; run: aidentity mcp install");
    process.exit(1);
  }
  try {
    const requireFromRoot = createRequire(path.join(target.root, "cli/mcp.js"));
    requireFromRoot(path.join(target.root, "cli/mcp.js"));
    log(`serving from ${target.label}: ${target.root}`);
  } catch (error) {
    log(`failed to load ${target.root}: ${(error && error.stack) || error}`);
    process.exit(1);
  }
}

start();
