/**
 * Ensure site/dist exists and is newer than the site sources before a test
 * reads it.
 *
 * CI runs `npm test` before `node site/build.js`, so a test that reads
 * site/dist at load time cannot assume the site has been built. Building here
 * also makes each test file runnable on its own and keeps local runs honest
 * after any edit to the generator or its lib modules.
 *
 * site/build.js has its own build lock, so concurrent test processes safely
 * share one build instead of racing.
 */

const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const DIST = path.join(ROOT, "site", "dist");
const INDEX = path.join(DIST, "index.html");

const WATCHED = [
  "site/build.js",
  "site/lib/discovery.js",
  "site/lib/product.js",
  "site/lib/quality.js",
  "site/lib/check.js",
  "site/lib/shell.js",
  "site/lib/tasks.js",
  "site/lib/task-pages.js",
  "site/lib/positioning.js",
  "site/assets/workbench.css",
  "site/assets/check.js",
  "scripts/lib/quality-core.js",
  "cli/lib/badge.js",
];

function ensureSite() {
  let stale = !fs.existsSync(INDEX);
  if (!stale) {
    const builtAt = fs.statSync(INDEX).mtimeMs;
    stale = WATCHED.some((file) => {
      const full = path.join(ROOT, file);
      return fs.existsSync(full) && fs.statSync(full).mtimeMs > builtAt;
    });
  }
  if (!stale) return;

  const build = spawnSync(process.execPath, ["site/build.js"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr || build.stdout || "site build failed");
  assert.ok(fs.existsSync(INDEX), "site build did not produce site/dist/index.html");
}

module.exports = { ensureSite, ROOT, DIST, INDEX };
