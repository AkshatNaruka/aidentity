/**
 * Client config adapters for the Aidentity MCP server.
 *
 * Every agent keeps its MCP servers in a different file and shape. This module
 * knows where each one lives, reads its `aidentity` entry, and rewrites only
 * that entry, leaving the rest of the file byte-for-byte alone wherever the
 * format allows it.
 *
 * Writers are conservative: they back up, patch, then re-parse the result and
 * refuse to save anything that no longer parses.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");

const HOME = os.homedir();

const CLIENTS = [
  {
    key: "claude",
    label: "Claude Code",
    file: path.join(HOME, ".claude.json"),
    format: "json",
    keyPath: ["mcpServers", "aidentity"],
  },
  {
    key: "cursor",
    label: "Cursor",
    file: path.join(HOME, ".cursor/mcp.json"),
    format: "json",
    keyPath: ["mcpServers", "aidentity"],
  },
  {
    key: "gemini",
    label: "Gemini CLI",
    file: path.join(HOME, ".gemini/settings.json"),
    format: "json",
    keyPath: ["mcpServers", "aidentity"],
  },
  {
    key: "antigravity",
    label: "Antigravity plugin config",
    file: path.join(HOME, ".gemini/config/mcp_config.json"),
    format: "json",
    keyPath: ["mcpServers", "aidentity"],
  },
  {
    key: "antigravity-app",
    label: "Antigravity app config",
    file: path.join(HOME, ".gemini/antigravity/mcp_config.json"),
    format: "json",
    keyPath: ["mcpServers", "aidentity"],
  },
  {
    key: "pi",
    label: "Pi",
    file: path.join(HOME, ".pi/agent/mcp.json"),
    format: "json",
    keyPath: ["mcpServers", "aidentity"],
  },
  {
    key: "opencode",
    label: "opencode",
    file: path.join(HOME, ".config/opencode/opencode.jsonc"),
    format: "jsonc",
    keyPath: ["mcp", "servers", "aidentity"],
    commandIsArray: true,
    envKey: "environment",
  },
  {
    key: "codex",
    label: "Codex CLI",
    file: path.join(HOME, ".codex/config.toml"),
    format: "toml",
    section: "mcp_servers.aidentity",
  },
];

function readText(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

/** Strip comments and trailing commas from JSONC so JSON.parse can read it. */
function parseJsonc(text) {
  let out = "";
  let inString = false;
  let stringQuote = "";
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (inString) {
      out += char;
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === stringQuote) inString = false;
      continue;
    }
    if (char === '"' || char === "'") {
      inString = true;
      stringQuote = char;
      out += char;
      continue;
    }
    if (char === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      out += "\n";
      continue;
    }
    if (char === "/" && next === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
      i += 1;
      continue;
    }
    out += char;
  }
  // Drop trailing commas before ] or }.
  return out.replace(/,(\s*[}\]])/g, "$1");
}

function getIn(object, keyPath) {
  let node = object;
  for (const key of keyPath) {
    if (!node || typeof node !== "object" || !(key in node)) return undefined;
    node = node[key];
  }
  return node;
}

function setIn(object, keyPath, value) {
  let node = object;
  for (const key of keyPath.slice(0, -1)) {
    if (!node[key] || typeof node[key] !== "object" || Array.isArray(node[key])) node[key] = {};
    node = node[key];
  }
  node[keyPath[keyPath.length - 1]] = value;
}

function normalizeSpec(entry) {
  if (!entry || typeof entry !== "object") return null;
  const command = Array.isArray(entry.command) ? entry.command : entry.command ? [entry.command] : [];
  if (!command.length) return null;
  return {
    command: command[0],
    args: Array.isArray(entry.command) ? command.slice(1) : entry.args || [],
    env: entry.env || entry.environment || {},
  };
}

function readEntry(client) {
  const text = readText(client.file);
  if (text === null) return { client, exists: false, present: false, spec: null, error: null };
  if (client.format === "toml") {
    const section = tomlSection(text, client.section);
    if (!section) return { client, exists: true, present: false, spec: null, error: null };
    const command = (section.match(/^\s*command\s*=\s*"([^"]*)"/m) || [])[1] || "";
    const argsRaw = (section.match(/^\s*args\s*=\s*\[([^\]]*)\]/m) || [])[1] || "";
    const args = [...argsRaw.matchAll(/"([^"]*)"/g)].map((match) => match[1]);
    return {
      client,
      exists: true,
      present: true,
      spec: command ? { command, args, env: {} } : null,
      error: command ? null : "section has no command",
    };
  }
  let parsed;
  try {
    parsed = client.format === "jsonc" ? parseJsonc(text) && JSON.parse(parseJsonc(text)) : JSON.parse(text);
  } catch (error) {
    return { client, exists: true, present: false, spec: null, error: `${path.basename(client.file)} does not parse: ${error.message}` };
  }
  const entry = getIn(parsed, client.keyPath);
  if (!entry) return { client, exists: true, present: false, spec: null, error: null };
  const spec = normalizeSpec(entry);
  return { client, exists: true, present: true, spec, error: spec ? null : "entry has no command" };
}

function tomlSection(text, section) {
  const header = `[${section}]`;
  const start = text.indexOf(header);
  if (start === -1) return null;
  const rest = text.slice(start + header.length);
  const nextHeader = rest.search(/\n\[[^\]]+\]/);
  return nextHeader === -1 ? rest : rest.slice(0, nextHeader);
}

function backup(file) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const target = `${file}.bak-${stamp}`;
  fs.copyFileSync(file, target);
  return target;
}

function writeAtomic(file, contents) {
  const temp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(temp, contents);
  fs.renameSync(temp, file);
}

function writeJson(client, spec) {
  const text = fs.readFileSync(client.file, "utf8");
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`${path.basename(client.file)} does not parse: ${error.message}`);
  }
  const existing = getIn(parsed, client.keyPath) || {};
  const entry = {
    ...existing,
    type: existing.type || "stdio",
    command: client.commandIsArray ? [spec.command, ...spec.args] : spec.command,
  };
  if (!client.commandIsArray) entry.args = spec.args;
  if (Object.keys(spec.env).length) entry[client.envKey || "env"] = spec.env;
  else delete entry[client.envKey || "env"];
  setIn(parsed, client.keyPath, entry);
  const next = JSON.stringify(parsed, null, 2) + "\n";
  JSON.parse(next);
  writeAtomic(client.file, next);
}

/** Index of the "}" that closes the object opened at braceStart, or -1. */
function objectEnd(text, braceStart) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = braceStart; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Rewrite only the aidentity block so JSONC comments survive. */
function writeJsonc(client, spec) {
  const text = fs.readFileSync(client.file, "utf8");
  const marker = text.indexOf('"aidentity"');
  if (marker === -1) throw new Error(`no aidentity entry in ${path.basename(client.file)}; add it manually`);
  const braceStart = text.indexOf("{", marker);
  if (braceStart === -1) throw new Error(`aidentity entry in ${path.basename(client.file)} is not an object`);
  const end = objectEnd(text, braceStart);
  if (end === -1) throw new Error(`could not find the end of the aidentity entry in ${path.basename(client.file)}`);
  const block = text.slice(braceStart, end + 1);

  let patched = block.replace(/("command"\s*:\s*)\[[^\]]*\]/, (match, prefix) => `${prefix}${JSON.stringify([spec.command, ...spec.args])}`);
  if (patched === block) patched = block.replace(/"command"\s*:\s*"[^"]*"/, () => `"command": ${JSON.stringify(spec.command)}`);

  const envKey = client.envKey || "environment";
  if (Object.keys(spec.env).length) {
    const envMatch = new RegExp(`"${envKey}"\\s*:\\s*`).exec(patched);
    const lineStart = patched.lastIndexOf("\n", envMatch.index) + 1;
    const indent = (patched.slice(lineStart, envMatch.index).match(/^[ \t]*/) || [""])[0];
    const envJson = JSON.stringify(spec.env, null, 2).replace(/\n/g, "\n" + indent);
    if (envMatch) {
      const envBrace = patched.indexOf("{", envMatch.index + envMatch[0].length - 1);
      const envEnd = envBrace === -1 ? -1 : objectEnd(patched, envBrace);
      if (envEnd !== -1) patched = patched.slice(0, envBrace) + envJson + patched.slice(envEnd + 1);
    } else {
      patched = patched.replace(/\n(\s*)\}$/, `,\n$1  "${envKey}": ${envJson}\n$1}`);
    }
  }
  const next = text.slice(0, braceStart) + patched + text.slice(end + 1);
  parseJsonc(next);
  writeAtomic(client.file, next);
}

function writeToml(client, spec) {
  const text = fs.readFileSync(client.file, "utf8");
  const header = `[${client.section}]`;
  const start = text.indexOf(header);
  if (start === -1) {
    const block = `\n${header}\ncommand = ${JSON.stringify(spec.command)}\nargs = []\n`;
    writeAtomic(client.file, text.replace(/\s*$/, "\n") + block);
    return;
  }
  const bodyStart = start + header.length;
  const rest = text.slice(bodyStart);
  const nextHeaderOffset = rest.search(/\n\[[^\]]+\]/);
  const body = nextHeaderOffset === -1 ? rest : rest.slice(0, nextHeaderOffset);
  const tail = nextHeaderOffset === -1 ? "" : rest.slice(nextHeaderOffset);
  let patched = body;
  const indentOf = (key) => (body.match(new RegExp(`^([ \\t]*)${key}[ \\t]*=`, "m")) || ["", ""])[1];
  const pad = indentOf("command");
  patched = /^[ \t]*command[ \t]*=.*$/m.test(patched)
    ? patched.replace(/^[ \t]*command[ \t]*=.*$/m, `${pad}command = ${JSON.stringify(spec.command)}`)
    : `${pad}command = ${JSON.stringify(spec.command)}\n${patched}`;
  patched = /^[ \t]*args[ \t]*=.*$/m.test(patched)
    ? patched.replace(/^[ \t]*args[ \t]*=.*$/m, `${indentOf("args")}args = []`)
    : `${patched.replace(/\s*$/, "")}\n${pad}args = []\n`;
  writeAtomic(client.file, text.slice(0, bodyStart) + patched + tail);
}

/**
 * Point a client at `spec.command`. Returns what happened; never throws for a
 * missing file, only for an unparseable or unwritable one.
 */
function applyEntry(client, spec, { dryRun = false } = {}) {
  if (!fs.existsSync(client.file)) return { client: client.key, status: "absent", file: client.file };
  const current = readEntry(client);
  const desired = { command: spec.command, args: spec.args || [], env: spec.env || {} };
  const same =
    current.present &&
    current.spec &&
    current.spec.command === desired.command &&
    JSON.stringify(current.spec.args) === JSON.stringify(desired.args) &&
    JSON.stringify(current.spec.env || {}) === JSON.stringify(desired.env);
  if (same) return { client: client.key, status: "unchanged", file: client.file };

  if (dryRun) return { client: client.key, status: "would-update", file: client.file, from: current.spec, to: desired };

  const copied = backup(client.file);
  if (client.format === "toml") writeToml(client, desired);
  else if (client.format === "jsonc") writeJsonc(client, desired);
  else writeJson(client, desired);

  const after = readEntry(client);
  if (!after.present || !after.spec) {
    fs.copyFileSync(copied, client.file);
    throw new Error(`patch did not produce a readable aidentity entry in ${path.basename(client.file)}; restored backup`);
  }
  return { client: client.key, status: "updated", file: client.file, backup: copied, from: current.spec, to: after.spec };
}

function existingClients() {
  return CLIENTS.filter((client) => fs.existsSync(client.file));
}

module.exports = {
  CLIENTS,
  existingClients,
  readEntry,
  applyEntry,
  parseJsonc,
  normalizeSpec,
};
