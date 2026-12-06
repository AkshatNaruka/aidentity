const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const MCP = path.join(ROOT, "cli/mcp.js");
const EXIT_TIMEOUT_MS = 2000;

/** Spawn the stdio server and collect JSON-RPC frames as they arrive. */
function startServer() {
  const child = spawn(process.execPath, [MCP], { cwd: ROOT, stdio: ["pipe", "pipe", "pipe"] });
  const state = { child, frames: [], stderr: "", waiters: [], exited: null };
  let buffer = "";

  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newline);
      buffer = buffer.slice(newline + 1);
      if (!line.trim()) continue;
      const frame = JSON.parse(line);
      state.frames.push(frame);
      for (const waiter of state.waiters.slice()) {
        if (waiter.id === frame.id) {
          state.waiters.splice(state.waiters.indexOf(waiter), 1);
          clearTimeout(waiter.timer);
          waiter.resolve(frame);
        }
      }
    }
  });

  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    state.stderr += chunk;
  });

  child.on("exit", (code, signal) => {
    state.exited = { code, signal };
    for (const waiter of state.waiters.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.reject(new Error(`server exited while waiting for id ${waiter.id}`));
    }
  });

  return state;
}

function send(state, frame) {
  state.child.stdin.write(JSON.stringify(frame) + "\n");
}

function waitForFrame(state, id, timeoutMs = 5000) {
  const existing = state.frames.find((frame) => frame.id === id);
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`no response for id ${id}; frames=${JSON.stringify(state.frames)} stderr=${state.stderr}`)),
      timeoutMs
    );
    state.waiters.push({ id, timer, resolve, reject });
  });
}

/** Wait for the child to exit, failing fast if it outlives the deadline. */
function waitForExit(state, timeoutMs = EXIT_TIMEOUT_MS) {
  if (state.exited) return Promise.resolve(state.exited);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`server still alive after ${timeoutMs}ms (pid ${state.child.pid}); stderr=${state.stderr}`));
    }, timeoutMs);
    state.child.on("exit", (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
  });
}

/** CPU seconds burned by a pid, or null when it is already gone. */
function cpuSeconds(pid) {
  let out;
  try {
    out = execFileSync("ps", ["-p", String(pid), "-o", "cputime="], { encoding: "utf8" }).trim();
  } catch {
    return null;
  }
  if (!out) return null;
  const parts = out.split(":").map((part) => Number.parseFloat(part));
  if (parts.some((part) => Number.isNaN(part))) return null;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

async function cleanup(state) {
  if (!state.exited) {
    state.child.kill("SIGKILL");
    await new Promise((resolve) => state.child.on("exit", resolve));
  }
}

test("the server answers initialize and ping as valid JSON-RPC, then exits 0 when stdin closes", async () => {
  const state = startServer();
  try {
    send(state, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } });
    const init = await waitForFrame(state, 1);
    assert.equal(init.jsonrpc, "2.0");
    assert.equal(init.id, 1);
    assert.equal(init.result.serverInfo.name, "aidentity");

    send(state, { jsonrpc: "2.0", id: 2, method: "ping" });
    const pong = await waitForFrame(state, 2);
    assert.equal(pong.jsonrpc, "2.0");
    assert.equal(pong.id, 2);
    assert.deepEqual(pong.result, {});

    const started = Date.now();
    state.child.stdin.end();
    const exited = await waitForExit(state);
    assert.ok(Date.now() - started < EXIT_TIMEOUT_MS, "exits within 2 seconds of stdin closing");
    assert.equal(exited.code, 0, `expected exit code 0, got ${exited.code} (${exited.signal})`);
    assert.doesNotMatch(state.stderr, /uncaught|EPIPE/i, `no protocol noise on stderr: ${state.stderr}`);
  } finally {
    await cleanup(state);
  }
});

test("a broken stdout/stderr pipe ends the server immediately instead of spinning", async () => {
  const state = startServer();
  try {
    send(state, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } });
    await waitForFrame(state, 1);

    // Both client-facing pipes die while stdin stays open: the next response
    // is written into a pipe with no reader (EPIPE on both fds).
    state.child.stdout.destroy();
    state.child.stderr.destroy();

    send(state, { jsonrpc: "2.0", id: 2, method: "tools/list" });
    send(state, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_resources", arguments: { query: "memory", limit: 5 } } });

    const pid = state.child.pid;
    const started = Date.now();
    let maxCpu = 0;
    let exited = null;
    while (Date.now() - started < EXIT_TIMEOUT_MS) {
      exited = state.exited;
      if (exited) break;
      const used = cpuSeconds(pid);
      if (used !== null && used > maxCpu) maxCpu = used;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (!exited) exited = await waitForExit(state);

    const elapsed = Date.now() - started;
    assert.ok(elapsed < EXIT_TIMEOUT_MS, `exited within 2 seconds, took ${elapsed}ms`);
    assert.equal(exited.code, 0, `expected exit code 0, got ${exited.code} (${exited.signal})`);
    assert.ok(maxCpu < 0.5, `no CPU spin: burned ${maxCpu.toFixed(3)}s of CPU before exiting`);
  } finally {
    await cleanup(state);
  }
});
