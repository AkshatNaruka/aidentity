const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { requiresSkill, attest } = require("../cli/lib/agent-tools");
const { gradeAtLeast } = require("../cli/lib/lock");
const { getSecurityRecord } = require("../cli/lib/setup");

const ROOT = path.join(__dirname, "..");
const CLI = path.join(ROOT, "cli/index.js");
const MCP = path.join(ROOT, "cli/mcp.js");
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/skills.json"), "utf8"));

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-agent-tools-"));
}

function mcpCall(name, args, cwd = ROOT) {
  const input = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) + "\n";
  const result = spawnSync(process.execPath, [MCP], { cwd, encoding: "utf8", input });
  assert.equal(result.status, 0, result.stderr);
  const frame = JSON.parse(result.stdout.trim().split("\n")[0]);
  return { isError: frame.result.isError, payload: JSON.parse(frame.result.content[0].text) };
}

test("requires_skill never exceeds the token budget and only returns verified skills", () => {
  const result = requiresSkill({ task: "postgres migrations and rls policies", budget: 2500, agent: "claude" });
  assert.ok(result.count >= 1, "should find at least one matching skill");
  assert.ok(result.budget.used_tokens <= result.budget.limit, "budget invariant must hold");
  assert.equal(result.budget.remaining_tokens, result.budget.limit - result.budget.used_tokens);
  assert.equal(result.budget.always_tokens + result.budget.body_tokens, result.budget.used_tokens);

  for (const skill of result.skills) {
    assert.equal(skill.verified, true);
    assert.ok(skill.reason && skill.reason.length > 0);
    assert.match(skill.install, /--agent claude$/);
  }
  assert.ok(result.install_command && result.install_command.includes("--agent claude"));
});

test("requires_skill enforces min_grade and skips skills that exceed remaining budget", () => {
  const strict = requiresSkill({ task: "react frontend design", budget: 1500, min_grade: "B" });
  assert.ok(strict.budget.used_tokens <= 1500);
  for (const skill of strict.skills) {
    assert.equal(gradeAtLeast(skill.grade, "B"), true, `${skill.id} grade ${skill.grade} < B`);
  }

  const tiny = requiresSkill({ task: "postgres migrations", budget: 100 });
  assert.equal(tiny.count, 0);
  assert.equal(tiny.budget.used_tokens, 0);
  assert.ok(tiny.skipped_over_budget.length > 0);
  assert.equal(tiny.install_command, null);
});

test("requires_skill validates inputs", () => {
  assert.throws(() => requiresSkill({ task: "" }), /non-empty string/);
  assert.throws(() => requiresSkill({ task: "postgres", budget: 0 }), /positive number/);
  assert.throws(() => requiresSkill({ task: "postgres", agent: "not-an-agent" }), /unknown agent/);
  assert.throws(() => requiresSkill({ task: "postgres", min_grade: "Z" }), /min_grade/);
});

test("attest proves grade, hashes, lockfile status, and detects local drift", () => {
  const cwd = tmp();
  const id = "supabase/supabase-postgres-best-practices";
  const sec = getSecurityRecord(id);
  assert.equal(sec.verified, true);

  // Before installing: attest by skill_id and by registry sha256
  const pre = attest({ skill_id: id, sha256: sec.sha256, cwd });
  assert.equal(pre.scope, "skill");
  assert.equal(pre.attested, true);
  assert.equal(pre.verified, true);
  assert.equal(pre.hashes.provided_hash_matches, true);
  assert.equal(pre.drift, false);

  // Wrong sha256 fails attestation
  const wrongHash = attest({ skill_id: id, sha256: "0".repeat(64), cwd });
  assert.equal(wrongHash.attested, false);
  assert.equal(wrongHash.hashes.provided_hash_matches, false);

  // Lookup by sha256 alone resolves the skill
  const byHash = attest({ sha256: `sha256:${sec.sha256}`, cwd });
  assert.equal(byHash.scope, "hash");
  assert.equal(byHash.id, id);
  assert.equal(byHash.attested, true);

  // Unknown sha256 returns unattested
  const unknown = attest({ sha256: "f".repeat(64), cwd });
  assert.equal(unknown.attested, false);
  assert.equal(unknown.match, null);

  // Install skill into temp workspace and attest workspace
  const add = spawnSync(process.execPath, [CLI, "add", id, "--agent", "claude"], { cwd, encoding: "utf8" });
  assert.equal(add.status, 0, add.stderr);

  const wsOk = attest({ cwd });
  assert.equal(wsOk.scope, "workspace");
  assert.equal(wsOk.lock_exists, true);
  assert.equal(wsOk.attested, true);
  assert.equal(wsOk.summary.total, 1);
  assert.equal(wsOk.summary.drifted, 0);

  // Tamper with installed file -> drift detected
  const skillFile = path.join(cwd, wsOk.skills[0].local_installs[0].path, "SKILL.md");
  fs.appendFileSync(skillFile, "\ntampered\n");
  const wsDrifted = attest({ cwd });
  assert.equal(wsDrifted.attested, false);
  assert.equal(wsDrifted.summary.drifted, 1);
  assert.equal(wsDrifted.skills[0].drift, true);

  // Sync repairs drift -> attested again
  const sync = spawnSync(process.execPath, [CLI, "sync"], { cwd, encoding: "utf8" });
  assert.equal(sync.status, 0, sync.stderr);
  assert.equal(attest({ cwd }).attested, true);
});

test("MCP server serves requires_skill and attest over JSON-RPC", () => {
  const req = mcpCall("requires_skill", { task: "postgres database schema", budget: 2000, agent: "claude" });
  assert.equal(req.isError, false);
  assert.ok(req.payload.count >= 1);
  assert.ok(req.payload.budget.used_tokens <= 2000);

  const att = mcpCall("attest", { skill_id: req.payload.skills[0].id });
  assert.equal(att.isError, false);
  assert.equal(att.payload.attested, true);
  assert.equal(att.payload.verified, true);
});

test("aidentity mcp --install works as an alias for aidentity mcp install", () => {
  const result = spawnSync(process.execPath, [CLI, "mcp", "--install", "--dry-run", "--json"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.ok(Array.isArray(report.launcher) && report.launcher.length > 0);
  assert.ok(Array.isArray(report.clients) && report.clients.length > 0);
});

test("site build emits .well-known/aidentity.json, updated agent.json, and llms.txt MCP links", () => {
  // Do NOT spawn site/build.js here: it removes site/dist before renaming,
  // which wipes files out from under other test files running in parallel.
  // Use the shared helper, which reuses the build npm test already produced.
  require("./helpers/ensure-site").ensureSite();

  const dist = path.join(ROOT, "site", "dist");
  const descriptor = JSON.parse(fs.readFileSync(path.join(dist, ".well-known/aidentity.json"), "utf8"));
  assert.equal(descriptor.name, "aidentity");
  assert.equal(descriptor.registry.total, registry.total);
  assert.ok(descriptor.mcp.tools.includes("requires_skill"));
  assert.ok(descriptor.mcp.tools.includes("attest"));
  assert.equal(descriptor.ci.lockfile, "skills.lock");

  const agentManifest = JSON.parse(fs.readFileSync(path.join(dist, "agent.json"), "utf8"));
  assert.ok(agentManifest.endpoints.aidentity_descriptor.endsWith("/.well-known/aidentity.json"));
  assert.ok(agentManifest.mcp.tools.some((tool) => tool.name === "requires_skill"));
  assert.ok(agentManifest.mcp.tools.some((tool) => tool.name === "attest"));

  const llms = fs.readFileSync(path.join(dist, "llms.txt"), "utf8");
  assert.ok(llms.includes("aidentity mcp install"));
  assert.ok(llms.includes("requires_skill"));
  assert.ok(llms.includes("attest"));
  assert.ok(llms.includes(".well-known/aidentity.json"));
});
