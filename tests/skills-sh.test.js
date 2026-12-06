const test = require("node:test");
const assert = require("node:assert/strict");

const { parseSkillId, upstreamUrl, pointerTemplate, formatResults } = require("../scripts/skills-sh");

test("parseSkillId requires owner/repo/skill", () => {
  assert.deepEqual(parseSkillId("mattpocock/skills/grill-me"), {
    owner: "mattpocock",
    repo: "skills",
    skill: "grill-me",
    id: "mattpocock/skills/grill-me",
  });
  assert.throws(() => parseSkillId("mattpocock/skills"), /owner\/repo\/skill/);
});

test("upstreamUrl resolves the GitHub repository", () => {
  assert.equal(upstreamUrl("mattpocock/skills/grill-me"), "https://github.com/mattpocock/skills");
});

test("pointerTemplate is index-only and never installable", () => {
  const pointer = pointerTemplate({ id: "mattpocock/skills/grill-me", installs: 100 });
  assert.equal(pointer.distributable, false);
  assert.equal(pointer.path, null);
  assert.equal(pointer.install, null);
  assert.equal(pointer.upstream.url, "https://github.com/mattpocock/skills");
  assert.match(pointer.source.note, /Pointer only/);
});

test("formatResults prints installs and the upstream URL", () => {
  const text = formatResults([
    { id: "mattpocock/skills/grill-me", installs: 1668646 },
    { id: "coreyhaines31/marketingskills/ai-seo", installs: 183304 },
  ]);
  assert.match(text, /mattpocock\/skills\/grill-me\t1,668,646/);
  assert.match(text, /https:\/\/github.com\/coreyhaines31\/marketingskills/);
});
