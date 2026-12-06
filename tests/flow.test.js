const test = require("node:test");
const assert = require("node:assert/strict");

const { FLOW, resolved, matchFlow, findSkill } = require("../cli/lib/flow");
const { recommend } = require("../cli/lib/search");

test("flow has seven ordered, unique steps", () => {
  assert.equal(FLOW.length, 7);
  assert.deepEqual(
    FLOW.map((step) => step.slug),
    ["frame", "research", "spec", "tickets", "implement", "review", "retro"]
  );
  assert.equal(new Set(FLOW.map((step) => step.slug)).size, FLOW.length);
});

test("every flow skill resolves from the registry and carries a grade", () => {
  for (const step of resolved()) {
    assert.ok(step.primary, `${step.slug}: primary skill missing`);
    assert.ok(step.primary.grade, `${step.slug}: primary grade missing`);
    if (step.entrySkill) assert.ok(step.entrySkill.grade, `${step.slug}: entry grade missing`);
    for (const alt of step.alternatives) assert.ok(alt.grade, `${step.slug}: alternative grade missing`);
  }
});

test("every step has acceptance checks and a worked example", () => {
  for (const step of resolved()) {
    assert.ok(step.acceptance.length >= 2, `${step.slug}: acceptance checks`);
    assert.ok(step.example && step.example.before && step.example.after, `${step.slug}: example`);
  }
});

test("matchFlow maps task words to the right step", () => {
  assert.deepEqual(matchFlow("research the auth library").map((step) => step.slug), ["research"]);
  assert.ok(matchFlow("write a spec").some((step) => step.slug === "spec"));
  assert.ok(matchFlow("build the feature").some((step) => step.slug === "implement"));
  assert.equal(matchFlow("stripe billing").length, 0);
});

test("recommend includes the matching flow step", () => {
  const result = recommend("write a spec for user settings", 3);
  assert.ok(Array.isArray(result.flow));
  assert.ok(result.flow.some((step) => step.step === "spec"));
  for (const step of result.flow) {
    assert.match(step.url, new RegExp(`/flow/${step.step}/$`));
    if (step.skill) assert.ok(findSkill(step.skill.id), `${step.step}: skill id resolves`);
  }
});
