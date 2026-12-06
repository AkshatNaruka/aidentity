#!/usr/bin/env node

/**
 * Probe a deployed Aidentity site for the files and markup AI search engines
 * actually read. Run after a deploy, or against a local preview.
 *
 * Usage:
 *   node scripts/check-ai-surface.js
 *   node scripts/check-ai-surface.js https://aidentity.dev
 */

const DEFAULT_BASE = process.env.SITE_URL || "http://localhost:4173";

function validateRobots(body) {
  const required = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot", "Bingbot", "Sitemap:"];
  const missing = required.filter((token) => !body.includes(token));
  return { ok: missing.length === 0, detail: missing.length ? `missing ${missing.join(", ")}` : "AI crawlers and sitemap allowed" };
}

function validateSitemap(body) {
  const required = ["/learn/", "/data/", "/catalog.csv", "/check/"];
  const missing = required.filter((token) => !body.includes(token));
  return { ok: missing.length === 0, detail: missing.length ? `missing ${missing.join(", ")}` : "learn, data, CSV, and grader listed" };
}

function validateCsv(body) {
  const header = String(body).split(/\r?\n/, 1)[0];
  const required = ["id", "type", "name", "license", "distributable", "grade", "tokens", "url"];
  const columns = header.split(",");
  const missing = required.filter((column) => !columns.includes(column));
  return { ok: missing.length === 0, detail: missing.length ? `missing columns ${missing.join(", ")}` : "CSV header is complete" };
}

function validateHtmlSchema(body, type) {
  const blocks = [...String(body).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  const types = [];
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block);
      for (const node of parsed["@graph"] || [parsed]) if (node && node["@type"]) types.push(node["@type"]);
    } catch {
      return { ok: false, detail: "invalid JSON-LD" };
    }
  }
  const ok = types.includes(type);
  return { ok, detail: ok ? `${type} present` : `${type} missing (found ${types.join(", ") || "none"})` };
}

const CHECKS = [
  { path: "/robots.txt", label: "robots.txt", validate: validateRobots },
  { path: "/llms.txt", label: "llms.txt", validate: (body) => ({ ok: body.includes("## Learn") && body.includes("## Open Data"), detail: "learn and data sections" }) },
  { path: "/llms-full.txt", label: "llms-full.txt", validate: (body) => ({ ok: body.length > 1000, detail: `${body.length} bytes` }) },
  { path: "/ai.txt", label: "ai.txt", validate: (body) => ({ ok: body.includes("Citation: allowed"), detail: "citation policy present" }) },
  { path: "/.well-known/ai-catalog.json", label: "AI catalog", validate: (body) => ({ ok: Boolean(JSON.parse(body)["@context"] || JSON.parse(body).resources), detail: "valid JSON manifest" }) },
  { path: "/sitemap.xml", label: "sitemap.xml", validate: validateSitemap },
  { path: "/catalog.csv", label: "catalog.csv", validate: validateCsv },
  { path: "/learn/", label: "learn hub", validate: (body) => validateHtmlSchema(body, "CollectionPage") },
  { path: "/learn/what-is-an-agent-skill/", label: "learn article", validate: (body) => validateHtmlSchema(body, "FAQPage") },
  { path: "/data/", label: "data page", validate: (body) => validateHtmlSchema(body, "Dataset") },
  { path: "/check/", label: "grader", validate: (body) => validateHtmlSchema(body, "FAQPage") },
  { path: "/best-agent-skills/", label: "best skills page", validate: (body) => validateHtmlSchema(body, "FAQPage") },
];

async function run(base = DEFAULT_BASE) {
  const root = String(base).replace(/\/$/, "");
  const results = [];
  for (const check of CHECKS) {
    const url = `${root}${check.path}`;
    try {
      const response = await fetch(url, { headers: { "user-agent": "aidentity-ai-surface-check/1.0" } });
      const body = await response.text();
      if (!response.ok) {
        results.push({ ...check, ok: false, detail: `HTTP ${response.status}` });
        continue;
      }
      results.push({ ...check, ...check.validate(body) });
    } catch (error) {
      results.push({ ...check, ok: false, detail: error.message });
    }
  }
  return results;
}

function print(results) {
  for (const result of results) {
    console.log(`${result.ok ? "PASS" : "FAIL"}  ${result.label.padEnd(20)} ${result.detail}`);
  }
  const failed = results.filter((result) => !result.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  return failed === 0 ? 0 : 1;
}

if (require.main === module) {
  run(process.argv[2])
    .then((results) => {
      process.exitCode = print(results);
    })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}

module.exports = { validateRobots, validateSitemap, validateCsv, validateHtmlSchema, CHECKS, run };
