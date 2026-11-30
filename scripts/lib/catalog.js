const fs = require("fs");
const path = require("path");

const RESOURCE_TYPES = require("../../registry/catalog.schema.json").properties.entries.items.properties.type.enum;
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const read = (root, file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

function frontmatter(raw) {
  if (!raw.startsWith("---")) return {};
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return {};
  const out = {};
  let key;
  let parts = [];
  const flush = () => {
    if (key && parts.length) out[key] = parts.join(" ").replace(/\s+/g, " ").trim().replace(/^["']|["']$/g, "");
    parts = [];
  };
  for (const line of raw.slice(3, end).split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (match) {
      flush();
      key = match[1];
      if (!["|", ">", "|-", ">-"].includes(match[2].trim())) parts.push(match[2].trim());
    } else if (key && line.trim()) parts.push(line.trim());
  }
  flush();
  return out;
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith(".")) return [];
    const file = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Catalog resource is a symlink: ${file}`);
    return entry.isDirectory() ? walk(file) : [file];
  }).sort(compare);
}

function validateCatalog(catalog, root) {
  const seen = new Set();
  const byType = {};
  const bySource = {};
  const realRoot = fs.realpathSync(root);
  for (const entry of catalog.entries) {
    if (typeof entry.id !== "string" || !entry.id || seen.has(entry.id)) throw new Error(`Duplicate or missing resource ID: ${entry.id}`);
    seen.add(entry.id);
    if (!RESOURCE_TYPES.includes(entry.type)) throw new Error(`Unknown resource type: ${entry.type}`);
    for (const field of ["name", "description", "license", "status"]) {
      if (typeof entry[field] !== "string" || !entry[field].trim()) throw new Error(`${entry.id}: missing ${field}`);
    }
    if (!entry.source?.key || entry.source.license !== entry.license) throw new Error(`${entry.id}: inconsistent source/license`);
    if (typeof entry.distributable !== "boolean" || !(entry.install === null || typeof entry.install === "string")) {
      throw new Error(`${entry.id}: invalid distribution metadata`);
    }
    if (!entry.distributable) {
      if (entry.path !== null || entry.install !== null || !/^https:\/\//.test(entry.upstream?.url || "")) {
        throw new Error(`${entry.id}: index-only resources need null path/install and an upstream URL`);
      }
    } else {
      if (typeof entry.path !== "string" || !entry.path || entry.path.includes("\\") || path.isAbsolute(entry.path) || entry.path.split("/").includes("..")) {
        throw new Error(`${entry.id}: invalid resource path`);
      }
      const target = path.resolve(root, entry.path);
      if (!fs.existsSync(target)) throw new Error(`${entry.id}: missing hosted file ${entry.path}`);
      const relative = path.relative(realRoot, fs.realpathSync(target));
      if (relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative) || !fs.statSync(target).isFile()) {
        throw new Error(`${entry.id}: resource path escapes root or is not a file`);
      }
    }
    byType[entry.type] = (byType[entry.type] || 0) + 1;
    bySource[entry.source.key] = (bySource[entry.source.key] || 0) + 1;
  }
  for (const entry of catalog.entries) {
    for (const id of entry.resources || []) {
      if (!seen.has(id)) throw new Error(`${entry.id}: unknown resource reference ${id}`);
    }
  }
  if (catalog.total !== catalog.entries.length || JSON.stringify(catalog.by_type) !== JSON.stringify(byType) || JSON.stringify(catalog.by_source) !== JSON.stringify(bySource)) {
    throw new Error("Catalog counts do not match entries");
  }
  return catalog;
}

function buildCatalog(root) {
  const registry = read(root, "registry/skills.json");
  const sources = read(root, "registry/sources.json").sources;
  const local = { key: "aidentity", ...sources.aidentity };
  const writing = { ...local, license: "CC-BY-4.0" };
  const entries = registry.skills.map((skill) => ({
    id: skill.id, type: "skill", name: skill.name, description: skill.description,
    category: skill.category, tags: skill.tags, status: skill.status, path: skill.path,
    source: skill.source, license: skill.source.license, distributable: skill.distributable,
    install: skill.distributable ? skill.install : null,
    ...(!skill.distributable ? { upstream: skill.upstream || { url: skill.source.url } } : {}),
  }));

  if (fs.existsSync(path.join(root, "registry/tools.json"))) {
    for (const tool of read(root, "registry/tools.json").tools) {
      const repo = tool.url.replace(/^https:\/\/github.com\//, "");
      const key = `tool/${tool.id}`;
      sources[key] = { repo, url: tool.url, license: tool.license };
      entries.push({
        id: `tool/${tool.id}`, type: "tool", name: tool.name, description: tool.description,
        category: tool.category, tags: [tool.category], status: "stable", path: "tools/README.md",
        source: { key, ...sources[key] },
        license: tool.license, distributable: true, install: tool.install,
      });
    }
  }

  const directories = { rule: "rules", hook: "hooks", command: "commands", agent: "agents", prompt: "prompts", template: "templates" };
  for (const [type, dir] of Object.entries(directories)) {
    for (const file of walk(path.join(root, dir))) {
      const rel = path.relative(root, file).split(path.sep).join("/");
      if (/^README(?:\.|$)/i.test(path.basename(file)) || rel.includes("/fabric-patterns/")) continue;
      if (type === "template" ? !/(?:^|\/)(AGENTS|CLAUDE)\.md$/.test(rel) : !/\.(md|js|sh)$/.test(file)) continue;
      const raw = fs.readFileSync(file, "utf8");
      const fm = frontmatter(raw);
      const scoped = rel.slice(dir.length + 1).replace(/\.(md|js|sh)$/, "");
      const base = path.basename(scoped);
      const title = raw.match(/^#\s+(.+)$/m)?.[1]?.trim();
      const unreviewed = type === "agent" && /^(agents\/imported\/|agents\/free-models\/)/.test(rel);
      if (unreviewed) sources["unreviewed-agent"] = {
        repo: local.repo, url: local.url, license: "LicenseRef-Unverified", publish: false,
        note: "Existing agent reference. Original authorship and redistribution terms need review.",
      };
      const source = unreviewed ? { key: "unreviewed-agent", ...sources["unreviewed-agent"] }
        : type === "rule" ? { key: "everything-claude-code", ...sources["everything-claude-code"] } : local;
      entries.push({
        id: fm.id || `${type}/${scoped}`, type, name: fm.name || base,
        description: fm.description || `${type[0].toUpperCase() + type.slice(1)} instructions: ${title || scoped}.`,
        category: fm.category || type, tags: fm.tags ? fm.tags.split(",").map((tag) => tag.trim()).filter(Boolean) : [],
        status: unreviewed ? "unreviewed" : "stable", path: unreviewed ? null : rel,
        source, license: source.license, distributable: !unreviewed, install: null,
        ...(unreviewed ? { upstream: { url: `${local.url}/blob/main/${rel}` } } : {}),
      });
    }
  }

  if (fs.existsSync(path.join(root, "registry/resources.json"))) {
    for (const resource of read(root, "registry/resources.json").resources) {
      entries.push({ ...resource, source: { ...local, license: resource.license }, install: null });
    }
  }
  if (fs.existsSync(path.join(root, "bundles/bundles.json"))) {
    for (const bundle of read(root, "bundles/bundles.json").bundles) {
      entries.push({
        id: `bundle/${bundle.slug}`, type: "bundle", name: bundle.name, description: bundle.description,
        category: "bundle", tags: [bundle.slug], status: "stable", path: "bundles/bundles.json",
        source: writing, license: writing.license, distributable: true, install: null, resources: bundle.skills,
      });
    }
  }
  entries.sort((a, b) => compare(a.type, b.type) || compare(a.id, b.id));
  if (fs.existsSync(path.join(root, "powers/powers.json"))) {
    const { loadPowers } = require("../../cli/lib/powers");
    for (const power of loadPowers(root, entries).powers) entries.push({
      id: `power/${power.id}`, type: "power", name: power.name, description: power.description,
      category: "workflow", tags: [power.id], status: "stable", path: "powers/powers.json",
      source: writing, license: power.license, distributable: true, install: null, resources: power.resources,
    });
    entries.sort((a, b) => compare(a.type, b.type) || compare(a.id, b.id));
  }
  const byType = {};
  const bySource = {};
  for (const entry of entries) {
    byType[entry.type] = (byType[entry.type] || 0) + 1;
    bySource[entry.source.key] = (bySource[entry.source.key] || 0) + 1;
  }
  return validateCatalog({
    $schema: "./catalog.schema.json", name: "aidentity", version: "2.0.0",
    generated_at: new Date().toISOString().slice(0, 10), total: entries.length,
    by_type: byType, by_source: bySource, sources, entries,
  }, root);
}

module.exports = { buildCatalog, validateCatalog };
