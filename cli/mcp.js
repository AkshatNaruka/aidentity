#!/usr/bin/env node
/**
 * Aidentity MCP server (stdio, zero dependencies).
 *
 * Tools:
 *   search_skills(query, category, source, limit)
 *   find_skills_for_task(task, limit)      ranked, with a reason for each match
 *   recommend(task, limit)                 bundle + skills + context cost
 *   get_skill(id)                          metadata, security and full SKILL.md
 *   list_bundles()
 *   list_roles()
 *   setup_role(role, profile, task, platform, global, dry_run)
 *   verify_skill_security(id)
 *   install_skill(id, platform, global, dry_run)
 *   installed_skills(global)
 *   remove_skill(id, platform, global)
 *   doctor(global)
 *
 * Resources:
 *   aidentity://registry/summary
 *   aidentity://security/summary
 *   aidentity://skill/{id}
 *
 * Install and remove are dry-run unless dry_run is explicitly false.
 */

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { registry, bundles, search, recommend, suggest } = require("./lib/search");
const { AGENT_TARGETS } = require("./lib/agents");
const {
  rolesData,
  securityData,
  getSecurityRecord,
  buildRolePlan,
  generateSetupPrompt,
  executeSetup,
} = require("./lib/setup");
const {
  installSkills,
  removeSkill,
  listInstalled,
  doctor,
} = require("./lib/installed");
const { requiresSkill, attest } = require("./lib/agent-tools");

const ROOT = path.join(__dirname, "..");
const PLATFORMS = Object.fromEntries(
  Object.entries(AGENT_TARGETS).map(([key, target]) => [key, target.skillsDir])
);

const SITE = "https://akshatnaruka.github.io/aidentity";

const TOOLS = require("./lib/mcp-tools")(Object.keys(PLATFORMS));

const RESOURCES = [
  {
    uri: "aidentity://registry/summary",
    name: "Registry summary",
    description: "Counts, categories, sources and the endpoint list for the Aidentity registry.",
    mimeType: "application/json",
  },
  {
    uri: "aidentity://security/summary",
    name: "Security summary",
    description: "Registry-wide security verification results and policy.",
    mimeType: "application/json",
  },
];

function findSkill(id) {
  const exact = registry.skills.find((entry) => entry.id === id);
  if (exact) return exact;
  const partial = registry.skills.filter((entry) => entry.id.endsWith(`/${id}`) || entry.name === id);
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) throw new Error(`"${id}" matches ${partial.length} skills: ${partial.map((s) => s.id).join(", ")}`);
  const near = suggest(id, 5);
  throw new Error(`unknown skill id: ${id}${near.length ? `. Did you mean: ${near.map((s) => s.id).join(", ")}` : ""}`);
}

function getSkill(id) {
  const skill = findSkill(id);
  const sec = getSecurityRecord(skill.id);
  let content = null;
  if (skill.distributable && skill.path) {
    const file = path.join(ROOT, skill.path);
    if (fs.existsSync(file)) content = fs.readFileSync(file, "utf8");
  }
  return {
    id: skill.id,
    name: skill.name,
    description: skill.description,
    category: skill.category,
    tags: skill.tags,
    status: skill.status,
    license: skill.source.license,
    source: skill.source.repo,
    author: skill.source.author,
    tokens: skill.tokens || null,
    quality: skill.quality || null,
    context: skill.context || null,
    security: {
      status: sec.status,
      verified: Boolean(sec.verified),
      risk_level: sec.risk_level,
      files_scanned: sec.files_scanned,
      sha256: sec.sha256,
    },
    install: skill.install,
    page: `${SITE}/skills/${skill.id}/`,
    upstream: skill.upstream ? skill.upstream.url : skill.source.url,
    content,
  };
}

function installFromArgs(args) {
  const ids = Array.isArray(args.ids) && args.ids.length ? args.ids : String(args.id || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!ids.length) throw new Error("provide id or ids");
  const platform = args.platform;
  if (!PLATFORMS[platform]) throw new Error(`platform must be one of: ${Object.keys(PLATFORMS).join(", ")}`);
  const dryRun = args.dry_run !== false;

  const skills = ids.map(findSkill);
  for (const skill of skills) {
    if (!skill.distributable || !skill.path) {
      throw new Error(`${skill.id} is index-only (${skill.source.license}); read it at ${skill.upstream ? skill.upstream.url : skill.source.url}`);
    }
    const sec = getSecurityRecord(skill.id);
    if (!sec.verified) throw new Error(`security verification failed for ${skill.id} (${sec.status}); installation blocked.`);
  }

  const result = installSkills(skills, {
    agentKey: platform,
    global: Boolean(args.global),
    cwd: process.cwd(),
    dryRun,
    allSkills: registry.skills,
  });

  return {
    dry_run: dryRun,
    platform,
    requested: ids,
    installed: result.installed.map((entry) => ({
      id: entry.id,
      destination: entry.destination,
      content_hash: entry.hash,
    })),
    failed: result.failed,
    note: dryRun ? "dry run: nothing was written. Call again with dry_run:false to install." : undefined,
  };
}

// The catalog is read on every resource call; stat it and reuse the parsed
// copy until the file's mtime moves, so a hot tool call is not a disk read.
const CATALOG_PATH = path.join(ROOT, "registry/catalog.json");
let catalogCache = null;

function getCatalog() {
  const mtimeMs = fs.statSync(CATALOG_PATH).mtimeMs;
  if (!catalogCache || catalogCache.mtimeMs !== mtimeMs) {
    catalogCache = { mtimeMs, data: JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8")) };
  }
  return catalogCache.data;
}

function callTool(name, args = {}) {
  switch (name) {
    case "search_resources": {
      const catalog = getCatalog();
      const { searchResources } = require("./lib/resources");
      if (args.limit !== undefined && (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 100)) throw new Error("limit must be an integer from 1 to 100");
      if (args.query !== undefined && typeof args.query !== "string") throw new Error("query must be a string");
      const entries = searchResources(catalog.entries, { query: args.query || "", type: args.type ?? null });
      return { total: entries.length, entries: entries.slice(0, args.limit || 20) };
    }
    case "get_resource":
      return require("./lib/resources").findResource(getCatalog().entries, args.id);
    case "list_powers":
      return require("./lib/powers").loadPowers();
    case "get_power":
      return require("./lib/powers").getPower(args.id);
    case "requires_skill":
      return requiresSkill({
        task: args.task,
        budget: args.budget,
        agent: args.agent,
        min_grade: args.min_grade,
        limit: args.limit,
        cwd: process.cwd(),
      });
    case "attest":
      return attest({
        skill_id: args.skill_id,
        sha256: args.sha256,
        global: Boolean(args.global),
        cwd: process.cwd(),
      });
    case "find_skills_for_task": {
      const results = search(args.task || "", {
        limit: args.limit || 6,
        category: args.category,
        distributable: Boolean(args.distributable_only),
      });
      return {
        task: args.task,
        count: results.length,
        results,
        suggestions: results.length ? [] : suggest(args.task || "", 5),
      };
    }
    case "search_skills":
      return search(args.query || "", {
        limit: args.limit || 8,
        category: args.category,
        source: args.source,
      });
    case "recommend":
      return recommend(args.task || "", args.limit || 5);
    case "get_skill":
      return getSkill(args.id);
    case "list_bundles":
      return bundles.map((bundle) => {
        const skills = bundle.skills.map((id) => registry.skills.find((s) => s.id === id)).filter(Boolean);
        return {
          slug: bundle.slug,
          name: bundle.name,
          description: bundle.description,
          skills: skills.length,
          tokens: skills.reduce((sum, skill) => sum + (skill.tokens || 0), 0),
          ids: skills.map((skill) => skill.id),
          install: `npx aidentity add ${skills.map((skill) => skill.id).join(" ")}`,
        };
      });
    case "list_roles":
      return rolesData.roles.map((r) => ({
        slug: r.slug,
        name: r.name,
        aliases: r.aliases || [],
        description: r.description,
        skills_count: (r.skills || []).length,
        rules_count: (r.rules || []).length,
        agents_count: (r.agents || []).length,
        setup_command: `npx aidentity setup ${r.slug} --profile <individual|enterprise>`,
      }));
    case "setup_role": {
      const plan = buildRolePlan({
        role: args.role,
        profile: args.profile || "individual",
        task: args.task || "",
        agent: args.platform || "claude",
      });
      const execution = executeSetup(plan, {
        global: Boolean(args.global),
        dryRun: args.dry_run !== false,
      });
      return { ...plan, prompt: generateSetupPrompt(plan), execution };
    }
    case "verify_skill_security": {
      if (args.id) {
        const skill = findSkill(args.id);
        return { id: skill.id, name: skill.name, license: skill.source.license, ...getSecurityRecord(skill.id) };
      }
      return {
        name: securityData.name,
        version: securityData.version,
        total_skills: securityData.total_skills,
        verified_skills: securityData.verified_skills,
        failed_skills: securityData.failed_skills,
        total_files_scanned: securityData.total_files_scanned,
        critical_findings: securityData.critical_findings,
        advisories: securityData.advisories,
        policy: securityData.policy,
      };
    }
    case "install_skill":
      return installFromArgs(args);
    case "installed_skills": {
      const items = listInstalled({ global: Boolean(args.global), cwd: process.cwd() });
      const tokens = items.reduce((sum, item) => {
        const skill = registry.skills.find((entry) => entry.id === item.id);
        return sum + (skill && skill.tokens ? skill.tokens : 0);
      }, 0);
      return { count: items.length, tokens, items };
    }
    case "remove_skill": {
      if (args.dry_run !== false) {
        const items = listInstalled({ global: Boolean(args.global), cwd: process.cwd() })
          .filter((item) => item.id === args.id);
        return { dry_run: true, would_remove: items, note: "call again with dry_run:false to remove." };
      }
      return removeSkill({
        id: args.id,
        agent: args.platform,
        global: Boolean(args.global),
        cwd: process.cwd(),
      });
    }
    case "doctor":
      return doctor({ global: Boolean(args.global), cwd: process.cwd() });
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

// ---------------------------------------------------------------------------
// Resources
// ---------------------------------------------------------------------------

function listResources() {
  return RESOURCES;
}

function readResource(uri) {
  if (uri === "aidentity://registry/summary") {
    return {
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          name: "aidentity",
          version: registry.version,
          generated_at: registry.generated_at,
          total: registry.total,
          distributable: registry.distributable,
          by_source: registry.by_source,
          endpoints: {
            registry: `${SITE}/registry.json`,
            search: `${SITE}/search.json`,
            security: `${SITE}/security.json`,
            llms: `${SITE}/llms.txt`,
          },
        },
        null,
        2
      ),
    };
  }
  if (uri === "aidentity://security/summary") {
    return {
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          total_skills: securityData.total_skills,
          verified_skills: securityData.verified_skills,
          critical_findings: securityData.critical_findings,
          policy: securityData.policy,
        },
        null,
        2
      ),
    };
  }
  const match = uri.match(/^aidentity:\/\/skill\/(.+)$/);
  if (match) {
    const skill = getSkill(decodeURIComponent(match[1]));
    return { uri, mimeType: "text/markdown", text: skill.content || skill.description };
  }
  throw new Error(`unknown resource: ${uri}`);
}

// stdout carries JSON-RPC only. If the client goes away mid-write the pipe
// raises EPIPE, which must not take the process down with an unhandled error.
// A dead stderr is just as fatal to logging: writing to it raises a new error
// from inside the error handler, so remember it and stop logging entirely.
let outputClosed = false;
let stderrClosed = false;
let shuttingDown = false;
let rl = null;

process.stderr.on("error", () => {
  stderrClosed = true;
});

function note(message) {
  if (stderrClosed) return;
  try {
    process.stderr.write(`aidentity-mcp: ${message}\n`);
  } catch {
    // stderr is best-effort; never let logging break the protocol.
  }
}

// The single exit path. Closing readline stops further reads, and the drain
// wait keeps buffered responses from being truncated by process.exit().
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  try {
    if (rl) rl.close();
  } catch {
    // closing readline must never block the exit.
  }
  const exit = () => {
    try {
      process.exit(code);
    } catch {
      // a failing exit must not re-enter note() and spin.
    }
  };
  if (!outputClosed && process.stdout && process.stdout.writableLength > 0) {
    // Bounded: a drain that never arrives (the pipe died under the buffer)
    // still leaves the process within a second instead of hanging on.
    const timer = setTimeout(exit, 1000);
    process.stdout.once("drain", () => {
      clearTimeout(timer);
      exit();
    });
    return;
  }
  exit();
}

function send(message) {
  if (outputClosed) return;
  try {
    process.stdout.write(JSON.stringify(message) + "\n");
  } catch (error) {
    outputClosed = true;
    note(`stdout closed: ${error.message}`);
  }
}

process.stdout.on("error", (error) => {
  outputClosed = true;
  note(`stdout error: ${error.message}`);
  shutdown(0);
});
// A tool handler must never be able to kill the connection. Report on stderr
// and keep serving: the client can retry the call. With both pipes gone there
// is nobody left to answer, so stop instead of spinning.
process.on("uncaughtException", (error) => {
  note(`uncaught exception: ${(error && error.stack) || error}`);
  if (outputClosed && stderrClosed) shutdown(0);
});
process.on("unhandledRejection", (reason) => {
  note(`unhandled rejection: ${(reason && reason.stack) || reason}`);
});

rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  try {
    handleLine(line);
  } catch (error) {
    note(`failed to handle a request: ${(error && error.stack) || error}`);
  }
});

// The client is gone as soon as the input side ends or a signal arrives.
rl.on("close", () => shutdown(0));
process.stdin.on("end", () => shutdown(0));
process.stdin.on("close", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
// A stdio server whose parent died is reparented to init and has nobody left
// to answer; it must never outlive the client that spawned it.
setInterval(() => {
  if (process.ppid === 1) shutdown(0);
}, 10_000).unref();

function handleLine(line) {
  const text = line.trim();
  if (!text) return;
  let request;
  try {
    request = JSON.parse(text);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } });
    return;
  }
  if (!request || typeof request !== "object" || Array.isArray(request)) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "invalid request" } });
    return;
  }
  const { id, method } = request;
  const params = request.params || {};
  const hasId = Object.prototype.hasOwnProperty.call(request, "id");

  // Notifications carry no id and must never receive a response. Replying to
  // one is a protocol violation and makes some clients drop the connection.
  if (!hasId) return;
  if (typeof method !== "string") {
    send({ jsonrpc: "2.0", id, error: { code: -32600, message: "method must be a string" } });
    return;
  }
  if (method.startsWith("notifications/")) return;

  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {}, resources: { subscribe: false, listChanged: false } },
        serverInfo: { name: "aidentity", version: require("../package.json").version },
        instructions:
          "Aidentity indexes verified AI agent skills with quality grades and token costs. Call requires_skill before starting unfamiliar work to pick a minimal verified set under your token budget, get_skill to read instructions, install_skill to add it, and attest to prove grade, hash, and drift status.",
      },
    });
    return;
  }
  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }
  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }
  if (method === "resources/list") {
    send({ jsonrpc: "2.0", id, result: { resources: listResources() } });
    return;
  }
  // Advertised capabilities are tools and resources, but clients still probe
  // these; answering with an empty result is cheaper than a protocol error.
  if (method === "resources/templates/list") {
    send({ jsonrpc: "2.0", id, result: { resourceTemplates: [] } });
    return;
  }
  if (method === "prompts/list") {
    send({ jsonrpc: "2.0", id, result: { prompts: [] } });
    return;
  }
  if (method === "logging/setLevel") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }
  if (method === "resources/read") {
    try {
      send({ jsonrpc: "2.0", id, result: { contents: [readResource(params?.uri)] } });
    } catch (error) {
      send({ jsonrpc: "2.0", id, error: { code: -32602, message: error.message } });
    }
    return;
  }
  if (method === "tools/call") {
    try {
      const result = callTool(params?.name, params?.arguments || {});
      send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], isError: false },
      });
    } catch (error) {
      send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: `Error: ${error.message}` }], isError: true },
      });
    }
    return;
  }
  send({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
}
