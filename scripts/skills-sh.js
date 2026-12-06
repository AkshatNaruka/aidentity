#!/usr/bin/env node

/**
 * Read-only lookup against the skills.sh search API.
 *
 * The catalog can only host what its license allows. This tool finds the long
 * tail and prints a pointer template, so a contributor can add an index-only
 * entry without copying the upstream file.
 *
 * Usage:
 *   node scripts/skills-sh.js search "grill" --limit 5
 *   node scripts/skills-sh.js search "seo" --json
 *   node scripts/skills-sh.js get mattpocock/skills/grill-me
 */

const API = "https://www.skills.sh/api/search";

function parseSkillId(id) {
  const parts = String(id || "").split("/").filter(Boolean);
  if (parts.length !== 3) throw new Error(`Expected owner/repo/skill, got: ${id}`);
  return { owner: parts[0], repo: parts[1], skill: parts[2], id: parts.join("/") };
}

function upstreamUrl(id) {
  const { owner, repo } = parseSkillId(id);
  return `https://github.com/${owner}/${repo}`;
}

function pointerTemplate(result, { sourceKey, license = "LicenseRef-Unverified" } = {}) {
  const { owner, repo, skill, id } = parseSkillId(result.id);
  const key = sourceKey || `${owner}-${repo}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return {
    id: `${key}/${skill}`,
    name: skill,
    description: "",
    category: "general",
    tags: [],
    status: "stable",
    path: null,
    upstream: {
      repo: `${owner}/${repo}`,
      url: upstreamUrl(id),
      path: null,
    },
    source: {
      key,
      repo: `${owner}/${repo}`,
      url: upstreamUrl(id),
      author: owner,
      license,
      note:
        license === "LicenseRef-Unverified"
          ? "Upstream license not verified. Pointer only; do not copy the content."
          : `Upstream license recorded as ${license}. Pointer only until redistribution is reviewed.`,
    },
    distributable: false,
    install: null,
  };
}

function formatResults(results) {
  if (!results.length) return "No skills found.";
  const rows = results.map((result) => {
    const installs = Number(result.installs || 0).toLocaleString("en-US");
    return `${result.id}\t${installs}\t${upstreamUrl(result.id)}`;
  });
  return ["id\tinstalls\tupstream", ...rows].join("\n");
}

async function search(query, limit = 5) {
  const url = `${API}?q=${encodeURIComponent(query)}`;
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`skills.sh returned ${response.status}`);
  const payload = await response.json();
  return (payload.skills || []).slice(0, limit);
}

async function main(argv) {
  const [command, ...rest] = argv;
  if (!command || command === "--help" || command === "-h") {
    console.log("Usage: node scripts/skills-sh.js search <query> [--limit N] [--json]");
    console.log("       node scripts/skills-sh.js get <owner/repo/skill>");
    return 0;
  }

  if (command === "search") {
    const query = rest.find((value) => !value.startsWith("--"));
    if (!query) throw new Error("search needs a query");
    const limitIndex = rest.indexOf("--limit");
    const limit = limitIndex >= 0 ? Number(rest[limitIndex + 1]) : 5;
    const results = await search(query, Number.isFinite(limit) ? limit : 5);
    if (rest.includes("--json")) console.log(JSON.stringify(results, null, 2));
    else console.log(formatResults(results));
    return 0;
  }

  if (command === "get") {
    const id = rest[0];
    if (!id) throw new Error("get needs an owner/repo/skill id");
    const { skill } = parseSkillId(id);
    const results = await search(skill, 20);
    const exact = results.find((result) => result.id === id);
    if (!exact) throw new Error(`skills.sh did not return an exact match for ${id}`);
    console.log(JSON.stringify(pointerTemplate(exact), null, 2));
    return 0;
  }

  throw new Error(`Unknown command: ${command}`);
}

if (require.main === module) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}

module.exports = { parseSkillId, upstreamUrl, pointerTemplate, formatResults, search };
