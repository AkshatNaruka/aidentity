/**
 * Ensure site/dist exists and is newer than the homepage source before a test
 * reads it.
 *
 * CI runs `npm test` before `node site/build.js`, so a test that reads
 * site/dist at load time cannot assume the site has been built. Building here
 * also makes each test file runnable on its own and keeps local runs honest
 * after an edit to site/lib/discovery.js.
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
const HOME_SOURCE = path.join(ROOT, "site", "lib", "discovery.js");

function ensureSite() {
  let stale = !fs.existsSync(INDEX);
  if (!stale && fs.existsSync(HOME_SOURCE)) {
    stale = fs.statSync(HOME_SOURCE).mtimeMs > fs.statSync(INDEX).mtimeMs;
  }
  if (!stale) return;

  const build = spawnSync(process.execPath, ["site/build.js"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr || build.stdout || "site build failed");
  assert.ok(fs.existsSync(INDEX), "site build did not produce site/dist/index.html");
}

module.exports = { ensureSite, ROOT, DIST, INDEX };
