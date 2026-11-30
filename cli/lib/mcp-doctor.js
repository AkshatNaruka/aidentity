/**
 * Health checks for the Aidentity MCP server and the client configs that use it.
 *
 * A client only reports "connection closed", so the checks here replay a real
 * session against the exact command each client runs: initialize, tools/list,
 * and one tool call that reads the registry. Anything that would fail after the
 * handshake shows up too.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { CLIENTS, existingClients, readEntry } = require("./mcp-clients");

const HOME = os.homedir();
const CANONICAL_BIN = path.join(HOME, ".aidentity/bin/aidentity-mcp");
const CANONICAL_LIB = path.join(HOME, ".aidentity/lib/mcp-launcher.cjs");

const FRAMES = [
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "aidentity-doctor", version: "1.0.0" } },
  },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 99 } },
  { jsonrpc: "2.0", id: 2, method: "tools/list" },
  { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "find_skills_for_task", arguments: { task: "code review", limit: 2 } } },
  { jsonrpc: "2.0", id: 4, method: "resources/list" },
];

function minimalEnv(extra) {
  return {
    HOME,
    USER: process.env.USER || "",
    LOGNAME: process.env.LOGNAME || "",
    SHELL: "/bin/zsh",
    LANG: "en_US.UTF-8",
    TMPDIR: process.env.TMPDIR || "/tmp",
    PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
    ...(extra || {}),
  };
}

function commandOf(spec) {
  const command = Array.isArray(spec.command) ? spec.command : [spec.command];
  return { command: command[0], args: command.slice(1).concat(spec.args || []) };
}

/**
 * Run one full MCP session against a command. The frames go in at once and the
 * server exits when stdin closes, so spawnSync can capture everything.
 */
function probe(spec, { timeout = 25000, cwd = "/tmp" } = {}) {
  const { command, args } = commandOf(spec);
  const input = FRAMES.map((frame) => JSON.stringify(frame)).join("\n") + "\n";
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd,
    env: minimalEnv(spec.env),
    input,
    encoding: "utf8",
    timeout,
    maxBuffer: 64 * 1024 * 1024,
  });
  const ms = Date.now() - started;
  const stderr = (result.stderr || "").trim();
  const checks = [];

  const add = (name, ok, detail) => checks.push({ name, ok, detail });

  if (result.error && result.error.code === "ENOENT") {
    add("spawn", false, `command not found: ${command}`);
    return { ok: false, checks, stderr, ms, exit: null, command, args };
  }
  if (result.error && result.error.code === "ETIMEDOUT") {
    add("spawn", false, `no response within ${timeout}ms`);
    return { ok: false, checks, stderr, ms, exit: null, command, args };
  }

  const lines = (result.stdout || "").split("\n").filter((line) => line.trim());
  const frames = [];
  const bad = [];
  for (const line of lines) {
    try {
      frames.push(JSON.parse(line));
    } catch {
      bad.push(line.slice(0, 120));
    }
  }

  add("stdout is JSON-RPC only", bad.length === 0, bad.length ? `${bad.length} non-JSON line(s): ${bad[0]}` : `${frames.length} frames`);
  add("process exits cleanly on stdin close", result.status === 0, `exit ${result.status}${result.signal ? ` (${result.signal})` : ""}`);

  const byId = (id) => frames.find((frame) => frame && frame.id === id);
  const init = byId(1);
  add(
    "initialize returns the handshake",
    Boolean(init && init.result && init.result.serverInfo && init.result.serverInfo.name === "aidentity"),
    init && init.result && init.result.serverInfo
      ? `${init.result.serverInfo.name} ${init.result.serverInfo.version} · protocol ${init.result.protocolVersion}`
      : `no initialize result${stderr ? ` · stderr: ${stderr.split("\n").pop()}` : ""}`
  );

  const tools = byId(2);
  const toolList = tools && tools.result && Array.isArray(tools.result.tools) ? tools.result.tools : [];
  const names = toolList.map((tool) => tool.name);
  add(
    "tools/list advertises the registry tools",
    names.includes("find_skills_for_task") && names.includes("get_skill"),
    names.length ? `${names.length} tools` : "no tools"
  );

  const call = byId(3);
  const payload = (() => {
    if (!call || !call.result || !Array.isArray(call.result.content)) return null;
    try {
      return JSON.parse(call.result.content[0].text);
    } catch {
      return null;
    }
  })();
  add(
    "tool call reads the registry",
    Boolean(call && call.result && call.result.isError === false && payload && Array.isArray(payload.results)),
    payload && typeof payload.count === "number" ? `${payload.count} ranked skill(s)` : "no usable result"
  );

  const resources = byId(4);
  add(
    "resources/list returns the summaries",
    Boolean(resources && resources.result && Array.isArray(resources.result.resources)),
    resources && resources.result ? `${resources.result.resources.length} resources` : "no resources"
  );

  const repliedToNotification = frames.some((frame) => frame && frame.id === null && frame.error && frame.error.code === -32601);
  add("notifications are not answered", !repliedToNotification, repliedToNotification ? "server replied to a notification" : "silent, as required");

  return {
    ok: checks.every((check) => check.ok),
    checks,
    stderr,
    ms,
    exit: result.status,
    command,
    args,
  };
}

function launcherStatus() {
  const files = [
    { file: CANONICAL_BIN, label: "stable launcher" },
    { file: CANONICAL_LIB, label: "launcher core" },
  ];
  const missing = files.filter((item) => !fs.existsSync(item.file)).map((item) => item.label);
  const executable = fs.existsSync(CANONICAL_BIN) && (fs.statSync(CANONICAL_BIN).mode & 0o111) !== 0;
  return { ok: missing.length === 0 && executable, missing, executable, bin: CANONICAL_BIN };
}

/** Probe the stable launcher itself, independent of any client config. */
function probeLauncher() {
  const status = launcherStatus();
  if (!status.ok) return { ...status, checks: [{ name: "stable launcher", ok: false, detail: status.missing.join(", ") || "not executable" }] };
  return { ...status, ...probe({ command: CANONICAL_BIN, args: [] }) };
}

function clientReport() {
  return existingClients().map((client) => {
    const entry = readEntry(client);
    if (!entry.present) {
      return { client: client.key, label: client.label, file: client.file, status: "not-configured", ok: true, detail: "no aidentity entry" };
    }
    if (!entry.spec) {
      return { client: client.key, label: client.label, file: client.file, status: "broken", ok: false, detail: entry.error || "entry has no command" };
    }
    const result = probe(entry.spec);
    return {
      client: client.key,
      label: client.label,
      file: client.file,
      status: result.ok ? "ok" : "failed",
      ok: result.ok,
      detail: result.checks.find((check) => !check.ok)?.detail || `${result.ms}ms`,
      checks: result.checks,
      command: [result.command, ...result.args].join(" "),
      stderr: result.stderr ? result.stderr.split("\n").slice(-3).join(" | ") : "",
    };
  });
}

module.exports = { probe, clientReport, launcherStatus, probeLauncher, CANONICAL_BIN, CANONICAL_LIB, CLIENTS };
