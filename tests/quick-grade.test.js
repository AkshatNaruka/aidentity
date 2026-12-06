const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { summarize, gradeFile } = require("../app/lib/quick-grade");

const SKILL = `---
name: demo-skill
description: Use when you need a repeatable demo workflow with a clear trigger, explicit steps, and a verification section that says how to confirm the result worked.
license: MIT
---

# Demo skill

## When to use
Use when demonstrating a skill file.

## Steps
1. Read the input.
2. Apply the change.
3. Verify the output.

## Example
\`\`\`bash
echo demo
\`\`\`

## Verification
Run the test and confirm it exits zero.

## Edge cases
If the input is empty, stop and report it.
`;

test("summarize turns a grade into a menubar-sized line", () => {
  const summary = summarize({
    name: "demo",
    grade: "B",
    score: 10,
    missing: ["verification"],
    context: { total_tokens: 1200 },
  });
  assert.equal(summary.title, "Aidentity: B");
  assert.equal(summary.body, "demo · 1,200 tokens · 10/12 signals");
  assert.equal(summary.detail, "Missing: verification");
});

test("summarize calls an ungraded entry indexed", () => {
  const summary = summarize({ name: "pointer", context: { total_tokens: 0 } });
  assert.equal(summary.grade, "indexed");
  assert.equal(summary.score, null);
  assert.match(summary.body, /indexed|0 tokens/);
  assert.equal(summary.detail, "All recorded signals present.");
});

test("gradeFile grades a real SKILL.md without Electron", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-quick-grade-"));
  const skillDir = path.join(dir, "demo-skill");
  fs.mkdirSync(skillDir);
  const file = path.join(skillDir, "SKILL.md");
  fs.writeFileSync(file, SKILL);
  try {
    const report = gradeFile(file);
    assert.equal(report.grade, "A");
    assert.equal(report.score, 12);
    assert.ok(report.context.total_tokens > 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
