#!/usr/bin/env node
/**
 * Aidentity MCP server (stdio, zero dependencies).
 *
 * Tools:
 *   search_skills(query, limit)
 *   recommend(task, limit)
 *   get_skill(id)
 *   list_bundles()
 *   list_roles()
 *   setup_role(role, profile, task, platform, global, dry_run)
 *   verify_skill_security(id)
 *   install_skill(id, platform, global, dry_run)
 *
 * Install is dry-run unless dry_run is explicitly false.
 */

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { registry, bundles, search, recommend } = require("./lib/recommend");
const {
  rolesData,
  securityData,
  getSecurityRecord,
  buildRolePlan,
  generateSetupPrompt,
  executeSetup,
} = require("./lib/setup");

const ROOT = path.join(__dirname, "..");
const PLATFORMS = {
  claude: ".claude/skills",
  cursor: ".cursor/skills",
  codex: ".codex/skills",
  gemini: ".gemini/skills",
  opencode: ".opencode/skills",
  copilot: ".github/skills",
};

const TOOLS = require("./lib/mcp-tools")(Object.keys(PLATFORMS));

function getSkill(id) {
  const skill = registry.skills.find((entry) => entry.id === id);
  if (!skill) throw new Error(`unknown skill id: ${id}`);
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
    security: {
      status: sec.status,
      verified: Boolean(sec.verified),
      risk_level: sec.risk_level,
      files_scanned: sec.files_scanned,
      sha256: sec.sha256,
    },
    install: skill.install,
    page: `https://akshatnaruka.github.io/aidentity/skills/${skill.id}/`,
    upstream: skill.upstream ? skill.upstream.url : skill.source.url,
    content,
  };
}

function installSkill({ id, platform, global = false, dry_run = true }) {
  if (!PLATFORMS[platform]) throw new Error(`platform must be one of: ${Object.keys(PLATFORMS).join(", ")}`);
  const skill = registry.skills.find((entry) => entry.id === id);
  if (!skill) throw new Error(`unknown skill id: ${id}`);
  if (!skill.distributable || !skill.path) {
    throw new Error(`${id} is index-only (${skill.source.license}); install it from ${skill.upstream ? skill.upstream.url : skill.source.url}`);
  }
  const sec = getSecurityRecord(skill.id);
  if (!sec.verified) {
    throw new Error(`security verification failed for ${id} (${sec.status}); installation blocked.`);
  }
  const base = global
    ? path.join(process.env.HOME || process.env.USERPROFILE, PLATFORMS[platform])
    : path.join(process.cwd(), PLATFORMS[platform]);
  const destination = path.join(base, path.basename(skill.id));
  if (dry_run) {
    return {
      dry_run: true,
      source: path.dirname(skill.path),
      destination,
      skill: skill.id,
      security: { verified: true, sha256: sec.sha256 },
    };
  }
  if (fs.existsSync(destination)) throw new Error(`${destination} already exists`);
  fs.mkdirSync(base, { recursive: true });
  fs.cpSync(path.join(ROOT, path.dirname(skill.path)), destination, { recursive: true });
  return { dry_run: false, installed: skill.id, destination, security: { verified: true, sha256: sec.sha256 } };
}

function callTool(name, args = {}) {
  switch (name) {
    case "search_resources": {
      const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/catalog.json"), "utf8"));
      const { searchResources } = require("./lib/resources");
      if (args.limit !== undefined && (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 100)) throw new Error("limit must be an integer from 1 to 100");
      if (args.query !== undefined && typeof args.query !== "string") throw new Error("query must be a string");
      const entries = searchResources(catalog.entries, { query: args.query || "", type: args.type ?? null });
      return { total: entries.length, entries: entries.slice(0, args.limit || 20) };
    }
    case "get_resource":
      return require("./lib/resources").findResource(JSON.parse(fs.readFileSync(path.join(ROOT, "registry/catalog.json"), "utf8")).entries, args.id);
    case "list_powers":
      return require("./lib/powers").loadPowers();
    case "get_power":
      return require("./lib/powers").getPower(args.id);
    case "search_skills":
      return search(args.query || "", args.limit || 8);
    case "recommend":
      return recommend(args.task || "", args.limit || 5);
    case "get_skill":
      return getSkill(args.id);
    case "list_bundles":
      return bundles.map((bundle) => ({
        slug: bundle.slug,
        name: bundle.name,
        description: bundle.description,
        skills: bundle.skills.length,
        install: `node scripts/install.js ${bundle.slug} --platform <name>`,
      }));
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
      return {
        ...plan,
        prompt: generateSetupPrompt(plan),
        execution,
      };
    }
    case "verify_skill_security": {
      if (args.id) {
        const skill = registry.skills.find((entry) => entry.id === args.id);
        if (!skill) throw new Error(`unknown skill id: ${args.id}`);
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
      return installSkill(args);
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  const text = line.trim();
  if (!text) return;
  let request;
  try {
    request = JSON.parse(text);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } });
    return;
  }
  const { id, method, params } = request;
  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "aidentity", version: require("../package.json").version },
      },
    });
    return;
  }
  if (method === "notifications/initialized") return;
  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }
  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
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
});
