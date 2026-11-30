const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const MCP = path.join(ROOT, "cli/mcp.js");
const LAUNCHER = path.join(ROOT, "cli/mcp-launcher.cjs");
const doctor = require("../cli/lib/mcp-doctor");
const clients = require("../cli/lib/mcp-clients");

/** Run a raw JSON-RPC session and return the parsed response frames. */
function session(frames, { command = process.execPath, args = [MCP], cwd = ROOT, env = {} } = {}) {
  const input = frames.map((frame) => (typeof frame === "string" ? frame : JSON.stringify(frame))).join("\n") + "\n";
  const result = spawnSync(command, args, { cwd, env: { ...process.env, ...env }, encoding: "utf8", input });
  const lines = (result.stdout || "").split("\n").filter((line) => line.trim());
  return {
    status: result.status,
    stdout: result.stdout || "",
    stderr: result.stderr || "",
    frames: lines.map((line) => JSON.parse(line)),
  };
}

const initialize = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } };

test("a notification never receives a response", () => {
  const { frames } = session([
    initialize,
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 1 } },
    { jsonrpc: "2.0", method: "notifications/progress", params: { progressToken: 1 } },
  ]);
  assert.equal(frames.length, 1);
  assert.equal(frames[0].id, 1);
});

test("the server answers the handshake, tools, prompts, and templates", () => {
  const { frames } = session([
    initialize,
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "prompts/list" },
    { jsonrpc: "2.0", id: 4, method: "resources/templates/list" },
    { jsonrpc: "2.0", id: 5, method: "ping" },
  ]);
  const byId = (id) => frames.find((frame) => frame.id === id);
  assert.equal(byId(1).result.serverInfo.name, "aidentity");
  assert.ok(byId(2).result.tools.some((tool) => tool.name === "find_skills_for_task"));
  assert.deepEqual(byId(3).result.prompts, []);
  assert.deepEqual(byId(4).result.resourceTemplates, []);
  assert.deepEqual(byId(5).result, {});
});

test("malformed input produces protocol errors, not a crash", () => {
  const { status, frames } = session([
    "{not json",
    JSON.stringify({ jsonrpc: "2.0", id: 7, method: "tools/does-not-exist" }),
    JSON.stringify({ jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "nope" } }),
  ]);
  assert.equal(status, 0);
  assert.equal(frames[0].error.code, -32700);
  assert.equal(frames[1].error.code, -32601);
  assert.ok(frames[2].result.isError, "an unknown tool is reported as a tool error");
});

test("the server works from an unrelated working directory", () => {
  const { frames } = session(
    [{ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "find_skills_for_task", arguments: { task: "postgres", limit: 1 } } }],
    { cwd: os.tmpdir() }
  );
  assert.equal(frames[0].result.isError, false);
  assert.equal(JSON.parse(frames[0].result.content[0].text).count, 1);
});

test("the doctor replays a real session and reports every check", () => {
  const report = doctor.probe({ command: process.execPath, args: [MCP] });
  assert.equal(report.ok, true, JSON.stringify(report.checks.filter((check) => !check.ok)));
  const names = report.checks.map((check) => check.name);
  assert.ok(names.includes("notifications are not answered"));
  assert.ok(names.includes("tool call reads the registry"));
  assert.equal(report.checks.every((check) => check.ok), true);
});

test("the doctor fails loudly when a client points at a missing file", () => {
  const report = doctor.probe({ command: process.execPath, args: [path.join(ROOT, "cli/does-not-exist.js")] });
  assert.equal(report.ok, false);
  assert.ok(report.checks.some((check) => !check.ok));
});

test("the launcher falls back to a healthy install when AIDENTITY_ROOT is broken", () => {
  const broken = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-broken-"));
  const result = spawnSync(process.execPath, [LAUNCHER, "--check"], {
    encoding: "utf8",
    env: { ...process.env, AIDENTITY_ROOT: broken },
  });
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.notEqual(report.chosen, broken);
  assert.ok(report.candidates.some((candidate) => candidate.root === broken && candidate.ok === false));
});

test("the launcher serves MCP for the checkout it lives in", () => {
  const result = spawnSync(process.execPath, [LAUNCHER], {
    encoding: "utf8",
    input: JSON.stringify(initialize) + "\n",
    env: { ...process.env, AIDENTITY_ROOT: ROOT },
  });
  assert.equal(result.status, 0, result.stderr);
  const frame = JSON.parse(result.stdout.trim().split("\n")[0]);
  assert.equal(frame.result.serverInfo.name, "aidentity");
});

test("the shell launcher resolves Node without relying on PATH", () => {
  const result = spawnSync("/bin/bash", [path.join(ROOT, "cli/mcp-launcher.sh")], {
    encoding: "utf8",
    input: JSON.stringify(initialize) + "\n",
    env: { HOME: os.homedir(), PATH: "/usr/bin:/bin", AIDENTITY_ROOT: ROOT },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout.trim().split("\n")[0]).result.serverInfo.name, "aidentity");
});

test("JSONC entries are read and rewritten without losing comments", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-jsonc-"));
  const file = path.join(dir, "opencode.jsonc");
  fs.writeFileSync(
    file,
    [
      "{",
      "  // keep this comment",
      '  "mcp": {',
      '    "servers": {',
      '      "aidentity": {',
      '        "type": "local",',
      '        "command": ["/old/path.sh"],',
      '        "environment": { "PATH": "/old" }',
      "      },",
      '      "other": { "command": ["/keep/me"] }',
      "    }",
      "  }",
      "}",
      "",
    ].join("\n")
  );
  const client = { ...clients.CLIENTS.find((entry) => entry.key === "opencode"), file };
  const result = clients.applyEntry(client, { command: "/new/path", args: [], env: { PATH: "/usr/bin" } });
  assert.equal(result.status, "updated");
  const text = fs.readFileSync(file, "utf8");
  assert.ok(text.includes("// keep this comment"), "comments survive");
  assert.ok(text.includes("/keep/me"), "neighbouring entries survive");
  const entry = clients.readEntry(client);
  assert.equal(entry.spec.command, "/new/path");
  assert.equal(entry.spec.env.PATH, "/usr/bin");
});

test("a broken client config is never written", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aidentity-bad-"));
  const file = path.join(dir, "mcp.json");
  fs.writeFileSync(file, "{ this is not json ");
  const client = { ...clients.CLIENTS.find((entry) => entry.key === "cursor"), file };
  assert.throws(() => clients.applyEntry(client, { command: "/x", args: [] }), /does not parse/);
  assert.equal(fs.readFileSync(file, "utf8"), "{ this is not json ");
});

test("install reports a dry run without touching anything", () => {
  const result = spawnSync(process.execPath, ["cli/index.js", "mcp", "install", "--dry-run", "--json"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.ok(report.launcher.every((action) => action.action === "write"));
  assert.ok(report.clients.every((client) => ["would-update", "unchanged", "absent"].includes(client.status)));
});
