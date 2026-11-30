const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");

function cli(...args) {
  const result = spawnSync(process.execPath, ["cli/index.js", ...args], { cwd: ROOT, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

function mcp(requests) {
  const input = requests.map((params, index) => JSON.stringify({ jsonrpc: "2.0", id: index + 1, method: "tools/call", params })).join("\n") + "\n";
  const result = spawnSync(process.execPath, ["cli/mcp.js"], { cwd: ROOT, encoding: "utf8", input });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split("\n").map((line) => JSON.parse(line).result);
}

test("three task powers compose existing resources with workflows and acceptance checks", () => {
  const data = cli("powers", "--json");
  assert.equal(data.powers.length, 3);
  const catalog = require("../registry/catalog.json");
  for (const power of data.powers) {
    assert.equal(power.mode, "guided");
    assert.ok(power.workflow.length >= 3);
    assert.ok(power.acceptance.length >= 2);
    for (const id of power.resources) assert.ok(catalog.entries.some((entry) => entry.id === id), id);
    assert.ok(catalog.entries.some((entry) => entry.id === `power/${power.id}`));
  }
});

test("CLI and MCP expose identical power metadata and exact resource IDs", () => {
  const power = cli("power", "fix-a-bug", "--json");
  const [remote, resources, detail] = mcp([
    { name: "get_power", arguments: { id: "fix-a-bug" } },
    { name: "search_resources", arguments: { query: "project memory", type: "memory" } },
    { name: "get_resource", arguments: { id: "template/expo/AGENTS" } },
  ]);
  assert.equal(remote.isError, false);
  assert.deepEqual(JSON.parse(remote.content[0].text), power);
  assert.equal(resources.isError, false);
  assert.equal(JSON.parse(resources.content[0].text).entries[0].id, "memory/project-memory");
  assert.equal(JSON.parse(detail.content[0].text).install, null);
});

test("MCP rejects unknown resources and never gives index-only content a hosted path", () => {
  const pointer = require("../registry/catalog.json").entries.find((entry) => !entry.distributable);
  const [unknown, reference] = mcp([
    { name: "get_power", arguments: { id: "missing" } },
    { name: "get_resource", arguments: { id: pointer.id } },
  ]);
  assert.equal(unknown.isError, true);
  assert.equal(reference.isError, false);
  assert.equal(JSON.parse(reference.content[0].text).path, null);
});

test('merged MCP exposes resource discovery and install lifecycle from the same public contract', () => {
  const input = JSON.stringify({jsonrpc:'2.0', id:1, method:'tools/list'})+'\n';
  const result = spawnSync(process.execPath, ['cli/mcp.js'], {cwd:ROOT,encoding:'utf8',input});
  assert.equal(result.status, 0, result.stderr);
  const tools = JSON.parse(result.stdout.trim()).result.tools;
  const names = tools.map(tool => tool.name);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(tools, require('../cli/lib/mcp-tools')());
  for(const name of ['search_resources','list_powers','find_skills_for_task','installed_skills','remove_skill','doctor']) assert.ok(names.includes(name));
});
