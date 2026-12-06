const test = require("node:test");
const assert = require("node:assert/strict");

const { serialize, matchesIgnoringGeneratedAt } = require("../scripts/lib/registry-check");

const base = {
  name: "aidentity",
  version: "1.1.0",
  generated_at: "2026-12-05",
  total: 1,
  skills: [{ id: "demo" }],
};
const current = serialize(base);

test("the registry check ignores only the generation date", () => {
  assert.equal(matchesIgnoringGeneratedAt(current, { ...base, generated_at: "2026-12-06" }), true);
});

test("the registry check still catches real drift", () => {
  assert.equal(matchesIgnoringGeneratedAt(current, { ...base, total: 2 }), false);
  assert.equal(
    matchesIgnoringGeneratedAt(current, { ...base, skills: [{ id: "demo", tokens: 10 }] }),
    false
  );
});

test("the registry check rejects missing or invalid output", () => {
  assert.equal(matchesIgnoringGeneratedAt("", base), false);
  assert.equal(matchesIgnoringGeneratedAt("{", base), false);
});
