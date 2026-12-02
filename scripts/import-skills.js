#!/usr/bin/env node

/**
 * Import skills from upstream repositories.
 *
 * Driven by registry/imports.json. The licence gate is the point of this
 * script: a skill is vendored only when its source declares an allowlisted
 * licence AND the repository actually ships a LICENSE file whose text matches
 * that licence. Everything else becomes a pointer entry — metadata only, no
 * content, no implied verification.
 *
 * This makes the safe outcome the default and keeps scripts/check-licenses.js
 * satisfied by construction.
 *
 * Usage:
 *   node scripts/import-skills.js --dry-run
 *   node scripts/import-skills.js
 *   node scripts/import-skills.js --check   # exit 1 if any manifest entry is missing
 */

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const https = require("https");

const ROOT = path.join(__dirname, "..");
const SKILLS_DIR = path.join(ROOT, "skills");
const REGISTRY_DIR = path.join(ROOT, "registry");
const SOURCES_FILE = path.join(REGISTRY_DIR, "sources.json");
const POINTERS_DIR = path.join(REGISTRY_DIR, "pointers");
const IMPORTS_FILE = path.join(REGISTRY_DIR, "imports.json");
const REGISTRY_FILE = path.join(REGISTRY_DIR, "skills.json");

// Redistribution allowlist. Anything outside this set is a pointer, full stop.
const ALLOWED_LICENSES = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "MPL-2.0",
  "CC0-1.0",
  "CC-BY-4.0",
  "Unlicense",
]);

// A declared licence is only trusted when the shipped text agrees with it.
const LICENSE_TEXT = {
  MIT: /MIT License|Permission is hereby granted, free of charge/i,
  "Apache-2.0": /Apache License\s*,?\s*Version 2\.0/i,
  "BSD-2-Clause": /Redistribution and use in source and binary forms/i,
  "BSD-3-Clause": /Redistribution and use in source and binary forms/i,
  "ISC": /ISC License|Permission to use, copy, modify, and\/or distribute/i,
  "MPL-2.0": /Mozilla Public License Version 2\.0/i,
  "CC0-1.0": /CC0 1\.0|Creative Commons Zero/i,
  "CC-BY-4.0": /Creative Commons Attribution 4\.0/i,
  Unlicense: /This is free and unencumbered software released into the public domain/i,
};

const LICENSE_FILES = ["LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING", "COPYING.md"];
const NOTICE_FILES = ["NOTICE", "NOTICE.md", "NOTICE.txt"];

const dryRun = process.argv.includes("--dry-run");
const check = process.argv.includes("--check");

function log(message) {
  console.log(message);
}

function warn(message) {
  console.warn(`warn  ${message}`);
}

function fetchBuffer(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error(`too many redirects: ${url}`));
    https
      .get(url, { headers: { "user-agent": "aidentity-import" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(fetchBuffer(res.headers.location, redirects + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => resolve(Buffer.concat(chunks)));
      })
      .on("error", reject);
  });
}

/**
 * Minimal tar reader. Handles regular files, directories, GNU long names and
 * pax headers — everything codeload emits for these repositories.
 */
function readTar(buffer) {
  const entries = [];
  let offset = 0;
  let nextName = null;

  const cString = (buf, start, length) => {
    const slice = buf.subarray(start, start + length);
    const end = slice.indexOf(0);
    return slice.subarray(0, end === -1 ? slice.length : end).toString("utf8");
  };

  while (offset + 512 <= buffer.length) {
    const header = buffer.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;

    const rawName = cString(header, 0, 100);
    const size = parseInt(cString(header, 124, 12).trim() || "0", 8);
    const type = String.fromCharCode(header[156] || 48);
    const prefix = cString(header, 345, 155);
    const name = nextName || (prefix ? `${prefix}/${rawName}` : rawName);

    const bodyStart = offset + 512;
    const body = buffer.subarray(bodyStart, bodyStart + size);
    const padded = Math.ceil(size / 512) * 512;

    if (type === "L") {
      nextName = body.toString("utf8").replace(/\0+$/, "");
      offset = bodyStart + padded;
      continue;
    }
    if (type === "x" || type === "g") {
      // pax header: look for a path override
      const text = body.toString("utf8");
      const match = text.match(/\d+ path=([^\n]+)\n/);
      if (match) nextName = match[1];
      offset = bodyStart + padded;
      continue;
    }

    nextName = null;

    if (type === "0" || type === "\0" || type === "7") {
      entries.push({ name, data: body });
    }
    offset = bodyStart + padded;
  }
  return entries;
}

async function downloadRepo({ repo, branch = "main" }) {
  const url = `https://codeload.github.com/${repo}/tar.gz/refs/heads/${branch}`;
  const gz = await fetchBuffer(url);
  return readTar(zlib.gunzipSync(gz));
}

function findEntry(entries, suffix) {
  return entries.find((entry) => entry.name.endsWith(`/${suffix}`) || entry.name === suffix);
}

function looksLikeLicence(text, license) {
  const pattern = LICENSE_TEXT[license];
  return pattern ? pattern.test(text) : false;
}

function readSourceManifest() {
  return JSON.parse(fs.readFileSync(SOURCES_FILE, "utf8"));
}

function saveSourceManifest(manifest) {
  fs.writeFileSync(SOURCES_FILE, JSON.stringify(manifest, null, 2) + "\n");
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A manifest entry is satisfied when the registry contains an id derived from
 * the skill directory, or any entry whose recorded upstream path matches. The
 * second form matters because pointer ids come from upstream frontmatter names,
 * which do not always equal the directory name.
 */
function registryIndex() {
  const dirs = new Set();
  const paths = new Set();
  if (!fs.existsSync(REGISTRY_FILE)) return { dirs, paths };

  const registry = JSON.parse(fs.readFileSync(REGISTRY_FILE, "utf8"));
  for (const skill of registry.skills) {
    dirs.add(skill.id);
    const key = skill.source?.key;
    if (key && skill.upstream?.path) paths.add(`${key}:${skill.upstream.path}`);
  }

  if (fs.existsSync(POINTERS_DIR)) {
    for (const file of fs.readdirSync(POINTERS_DIR).filter((name) => name.endsWith(".json"))) {
      const data = JSON.parse(fs.readFileSync(path.join(POINTERS_DIR, file), "utf8"));
      for (const skill of data.skills || []) {
        dirs.add(skill.id);
        if (skill.upstream?.path) paths.add(`${data.source}:${skill.upstream.path}`);
      }
    }
  }
  return { dirs, paths };
}

function parseFrontmatter(raw) {
  if (!raw.startsWith("---")) return {};
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return {};
  const out = {};
  let key = null;
  let buffer = [];
  let block = false;

  const flush = () => {
    if (!key) return;
    const value = buffer.join(" ").replace(/\s+/g, " ").trim();
    if (value) out[key] = value;
    key = null;
    buffer = [];
    block = false;
  };

  for (const line of raw.slice(3, end).split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (match && !line.startsWith(" ")) {
      flush();
      key = match[1];
      const rest = match[2].trim();
      if (/^[|>][-+]?$/.test(rest)) block = true;
      else buffer.push(rest.replace(/^["']|["']$/g, ""));
      continue;
    }
    if (key && line.trim()) buffer.push(line.trim());
  }
  flush();
  return out;
}

function metaFromEntry(entries, spec) {
  const entry = entries.find((item) => item.name.endsWith(`/${spec.path}`) || item.name === spec.path);
  if (!entry) return {};
  const fm = parseFrontmatter(entry.data.toString("utf8"));
  return {
    name: fm.name || undefined,
    description: fm.description || undefined,
    license: fm.license || undefined,
  };
}

function writePointer({ sourceKey, sourceMeta, skills, repoEntries }) {
  fs.mkdirSync(POINTERS_DIR, { recursive: true });
  const file = path.join(POINTERS_DIR, `${sourceKey}.json`);

  const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).skills || [] : [];
  const byId = new Map(existing.map((skill) => [skill.id, skill]));

  for (const spec of skills) {
    const meta = metaFromEntry(repoEntries, spec);
    const name = meta.name || path.basename(path.dirname(spec.path));
    const id = `${sourceKey}/${slug(name)}`;
    if (byId.has(id)) continue;

    byId.set(id, {
      id,
      name,
      description:
        meta.description ||
        spec.description ||
        `Indexed from ${sourceMeta.repo}. Content and security are not verified.`,
      category: spec.category || "general",
      tags: [],
      status: "stable",
      path: null,
      upstream: {
        repo: sourceMeta.repo,
        url: `https://github.com/${sourceMeta.repo}/blob/${sourceMeta.branch || "main"}/${spec.path}`,
        path: spec.path,
      },
      source: {
        key: sourceKey,
        repo: sourceMeta.repo,
        url: sourceMeta.url,
        author: sourceMeta.author,
        license: sourceMeta.license,
        ...(sourceMeta.note ? { note: sourceMeta.note } : {}),
      },
      distributable: false,
      install: null,
      ...(repoEntries.length && !meta.name ? { missing_upstream_path: true } : {}),
    });
  }

  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        $comment: "Pointer entries for skills we index but do not host. Metadata only; content is not redistributed.",
        source: sourceKey,
        skills: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)),
      },
      null,
      2
    ) + "\n"
  );
}

function vendorSkills({ sourceKey, sourceMeta, skills, entries }) {
  const sourceDir = path.join(SKILLS_DIR, sourceKey);
  fs.mkdirSync(sourceDir, { recursive: true });

  // Ship the upstream licence next to the content, as the licence gate requires.
  for (const name of LICENSE_FILES) {
    const entry = findEntry(entries, name);
    if (entry) {
      fs.writeFileSync(path.join(sourceDir, "LICENSE"), entry.data);
      break;
    }
  }
  for (const name of NOTICE_FILES) {
    const entry = findEntry(entries, name);
    if (entry) {
      fs.writeFileSync(path.join(sourceDir, "NOTICE"), entry.data);
      break;
    }
  }

  let copied = 0;
  for (const spec of skills) {
    const skillFile = entries.find((item) => item.name.endsWith(`/${spec.path}`) || item.name === spec.path);
    if (!skillFile) {
      warn(`${sourceKey}: ${spec.path} not found upstream`);
      continue;
    }
    const skillDirName = path.basename(path.dirname(spec.path));
    const destDir = path.join(sourceDir, skillDirName);
    const prefix = skillFile.name.slice(0, skillFile.name.length - "SKILL.md".length);

    for (const entry of entries) {
      if (!entry.name.startsWith(prefix)) continue;
      const rel = entry.name.slice(prefix.length);
      if (!rel) continue;
      const dest = path.join(destDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, entry.data);
    }
    copied += 1;
  }
  return copied;
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(IMPORTS_FILE, "utf8"));
  const sources = readSourceManifest();
  const summary = { vendored: 0, pointers: 0, skipped: 0, sources: [] };

  for (const [sourceKey, meta] of Object.entries(manifest.sources)) {
    const specs = manifest.skills.filter((skill) => skill.source === sourceKey);
    if (!specs.length) continue;

    if (check) {
      const known = registryIndex();
      const missing = specs.filter((spec) => {
        const dirName = slug(path.basename(path.dirname(spec.path)));
        return !known.dirs.has(`${sourceKey}/${dirName}`) && !known.paths.has(`${sourceKey}:${spec.path}`);
      });
      if (missing.length) {
        console.error(`FAIL ${sourceKey}: ${missing.length} manifest entries missing from the registry`);
        missing.forEach((spec) => console.error(`       ${spec.path}`));
        summary.skipped += missing.length;
      }
      continue;
    }

    log(`\n${sourceKey}  ${meta.repo}  (${meta.license})`);

    // Download first: even pointer entries get real descriptions parsed from
    // upstream frontmatter, so search still works without redistributing bytes.
    let entries = [];
    let downloadError = null;
    try {
      entries = await downloadRepo(meta);
    } catch (error) {
      downloadError = error;
      warn(`${sourceKey}: download failed (${error.message})`);
    }

    const licenseEntry = LICENSE_FILES.map((name) => findEntry(entries, name)).find(Boolean);
    const licenseText = licenseEntry ? licenseEntry.data.toString("utf8") : "";
    const licenseOk =
      ALLOWED_LICENSES.has(meta.license) && Boolean(licenseEntry) && looksLikeLicence(licenseText, meta.license);

    if (!licenseOk) {
      const reason = !ALLOWED_LICENSES.has(meta.license)
        ? `licence ${meta.license} is not redistributable`
        : !licenseEntry
          ? "no LICENSE file was found upstream"
          : "the LICENSE text does not match the declared licence";
      warn(`${sourceKey}: ${reason} — pointer only`);
      if (dryRun) {
        summary.pointers += specs.length;
        continue;
      }
      sources.sources[sourceKey] = {
        repo: meta.repo,
        url: meta.url,
        license: meta.license,
        publish: false,
        author: meta.author,
        ...(meta.note ? { note: meta.note } : {}),
      };
      writePointer({ sourceKey, sourceMeta: meta, skills: specs, repoEntries: entries });
      summary.pointers += specs.length;
      summary.sources.push({ sourceKey, mode: "pointer", reason });
      continue;
    }

    if (dryRun) {
      log(`  would vendor ${specs.length} skills`);
      summary.vendored += specs.length;
      continue;
    }

    const copied = vendorSkills({ sourceKey, sourceMeta: meta, skills: specs, entries });
    sources.sources[sourceKey] = {
      repo: meta.repo,
      url: meta.url,
      license: meta.license,
      publish: true,
      author: meta.author,
      ...(meta.copyright ? { copyright: meta.copyright } : {}),
      ...(meta.note ? { note: meta.note } : {}),
    };
    saveSourceManifest(sources);
    log(`  vendored ${copied} skills`);
    summary.vendored += copied;
    summary.sources.push({ sourceKey, mode: "vendored" });
  }

  if (!check) saveSourceManifest(sources);

  log(
    `\n${dryRun ? "[dry run] " : ""}vendored ${summary.vendored}, pointer ${summary.pointers}, skipped ${summary.skipped}`
  );
  if (!dryRun && !check) log("next: node scripts/build-registry.js && node scripts/check-licenses.js");

  if (summary.skipped > 0) process.exit(1);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.stack || error.message);
    process.exit(1);
  });
}

module.exports = {
  ALLOWED_LICENSES,
  LICENSE_TEXT,
  LICENSE_FILES,
  looksLikeLicence,
  slug,
  parseFrontmatter,
  readTar,
};
