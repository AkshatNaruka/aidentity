/**
 * Install the stable MCP launcher and point every detected agent at it.
 *
 * The launcher lives outside any checkout (~/.aidentity) so that editing,
 * rebuilding, or reverting the repository cannot break an agent's MCP server.
 * It then chooses the healthiest Aidentity install at runtime.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { CLIENTS, existingClients, applyEntry, readEntry } = require("./mcp-clients");

const HOME = os.homedir();
const PACKAGE_ROOT = path.join(__dirname, "..", "..");

const BIN_DIR = path.join(HOME, ".aidentity/bin");
const LIB_DIR = path.join(HOME, ".aidentity/lib");
const LOG_DIR = path.join(HOME, ".aidentity/logs");
const BIN = path.join(BIN_DIR, "aidentity-mcp");
const CORE = path.join(LIB_DIR, "mcp-launcher.cjs");

// Configs written before this module existed point here; keep it working.
const LEGACY = path.join(HOME, ".config/opencode/scripts/aidentity-mcp.sh");

const SOURCE_SH = path.join(PACKAGE_ROOT, "cli/mcp-launcher.sh");
const SOURCE_CJS = path.join(PACKAGE_ROOT, "cli/mcp-launcher.cjs");

function nodePath() {
  const dirs = [
    path.dirname(process.execPath),
    "/opt/homebrew/bin",
    path.join(HOME, ".local/bin"),
    "/usr/local/bin",
    "/usr/bin",
    "/bin",
    "/usr/sbin",
    "/sbin",
  ];
  return [...new Set(dirs.filter(Boolean))].join(":");
}

function canonicalSpec() {
  return { command: BIN, args: [], env: { PATH: nodePath() } };
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function installLauncher({ dryRun }) {
  const actions = [];
  if (dryRun) {
    actions.push({ action: "write", file: CORE });
    actions.push({ action: "write", file: BIN, mode: "755" });
    actions.push({ action: "write", file: LEGACY, mode: "755" });
    return actions;
  }
  ensureDir(BIN_DIR);
  ensureDir(LIB_DIR);
  ensureDir(LOG_DIR);

  const core = fs.readFileSync(SOURCE_CJS, "utf8");
  const current = fs.existsSync(CORE) ? fs.readFileSync(CORE, "utf8") : null;
  if (current !== core) {
    fs.writeFileSync(CORE, core, { mode: 0o755 });
    actions.push({ action: "write", file: CORE, mode: "755" });
  } else {
    actions.push({ action: "keep", file: CORE, mode: "755" });
  }

  const bin = fs.readFileSync(SOURCE_SH, "utf8");
  if (!fs.existsSync(BIN) || fs.readFileSync(BIN, "utf8") !== bin) {
    fs.writeFileSync(BIN, bin, { mode: 0o755 });
    actions.push({ action: "write", file: BIN, mode: "755" });
  } else {
    actions.push({ action: "keep", file: BIN, mode: "755" });
  }
  fs.chmodSync(BIN, 0o755);
  fs.chmodSync(CORE, 0o755);

  // Legacy path becomes a shim so configs that still reference it keep working
  // and pick up the stable launcher instead of a stale copy.
  const shim = `#!/bin/bash\n# Deprecated path. Kept working as a shim for older client configs.\nexec "${BIN}" "$@"\n`;
  if (!fs.existsSync(LEGACY) || fs.readFileSync(LEGACY, "utf8") !== shim) {
    ensureDir(path.dirname(LEGACY));
    fs.writeFileSync(LEGACY, shim, { mode: 0o755 });
    actions.push({ action: "write", file: LEGACY, mode: "755" });
  } else {
    actions.push({ action: "keep", file: LEGACY, mode: "755" });
  }
  fs.chmodSync(LEGACY, 0o755);
  return actions;
}

function install({ dryRun = false } = {}) {
  const launcher = installLauncher({ dryRun });
  const spec = canonicalSpec();
  const clients = [];
  for (const client of CLIENTS) {
    if (!fs.existsSync(client.file)) {
      clients.push({ client: client.key, label: client.label, file: client.file, status: "absent" });
      continue;
    }
    try {
      const result = applyEntry(client, spec, { dryRun });
      const label = client.label;
      clients.push({ ...result, label });
    } catch (error) {
      clients.push({ client: client.key, label: client.label, file: client.file, status: "failed", error: error.message });
    }
  }
  return { launcher, clients, spec, packageRoot: PACKAGE_ROOT, bin: BIN, core: CORE };
}

function status() {
  return CLIENTS.map((client) => {
    const entry = readEntry(client);
    return {
      client: client.key,
      label: client.label,
      file: client.file,
      exists: entry.exists,
      configured: entry.present,
      command: entry.spec ? [entry.spec.command, ...entry.spec.args].join(" ") : null,
      canonical: entry.spec ? entry.spec.command === BIN : false,
      error: entry.error,
    };
  });
}

module.exports = { install, status, canonicalSpec, nodePath, BIN, CORE, LEGACY, existingClients };
