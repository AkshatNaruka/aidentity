const test = require("node:test");
const assert = require("node:assert/strict");

const { search, searchReport, queryCoverage, recommend } = require("../cli/lib/search");

test("an exact query is reported as exact with no gap", () => {
  const report = searchReport("postgres migrations");
  assert.ok(report.results.length > 0);
  assert.equal(report.exact, true);
  assert.equal(report.gap, null);
  assert.deepEqual(report.suggestions, []);
});

test("a query with no matching top term names the missing term", () => {
  const report = searchReport("figma to code");
  assert.equal(report.exact, false);
  assert.equal(report.gap, "figma");
  assert.ok(report.missing.includes("figma"));
  // The nearest entries are still returned so the user can browse substitutes.
  assert.ok(report.results.length > 0);
});

test("a partly covered query reports the distinctive missing term, not the generic one", () => {
  const report = searchReport("stripe billing");
  assert.equal(report.exact, false);
  assert.equal(report.gap, "stripe");
});

test("an exact skill id wins outright", () => {
  const results = search("supabase-postgres-best-practices");
  assert.equal(results[0].id, "supabase/supabase-postgres-best-practices");
  assert.equal(results[0].exact, true);
});

test("coverage lists terms the registry has never seen", () => {
  const { uncovered } = queryCoverage("zzzunknowntoken");
  assert.ok(uncovered.includes("zzzunknowntoken"));
  assert.deepEqual(queryCoverage("postgres migrations").uncovered, []);
});

test("recommend reports the gap while still offering related skills", () => {
  const result = recommend("build a stripe billing flow");
  assert.equal(result.exact, false);
  assert.equal(result.gap, "stripe");
  assert.ok(result.skills.length > 0);
});

test("every search result carries an exact flag", () => {
  for (const result of search("postgres migrations")) {
    assert.equal(typeof result.exact, "boolean");
  }
});

test("searchReport returns a stable object shape", () => {
  const report = searchReport("figma");
  for (const key of ["query", "count", "exact", "uncovered", "missing", "gap", "results", "suggestions"]) {
    assert.ok(key in report, `missing ${key}`);
  }
});
