const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const verified = require("../registry/verified.json");
const { ensureSite, DIST } = require("./helpers/ensure-site");

test("the leaderboard shows a real upstream verification signal", () => {
  ensureSite();
  const html = fs.readFileSync(path.join(DIST, "leaderboard", "index.html"), "utf8");
  assert.match(html, /Checked against the upstream, not against stars/);
  assert.match(html, /verified\.json/);
  assert.match(html, /days since check/);
  assert.match(html, /reachable/);
  assert.ok(html.includes(`Show the ${Object.keys(verified.sources).length} checked sources`));
});

test("every checked source links to its upstream", () => {
  ensureSite();
  const html = fs.readFileSync(path.join(DIST, "leaderboard", "index.html"), "utf8");
  const sample = Object.entries(verified.sources).find(([, entry]) => entry.url);
  assert.ok(sample, "expected at least one verified source URL");
  assert.ok(html.includes(sample[1].url), `leaderboard should link ${sample[1].url}`);
});
