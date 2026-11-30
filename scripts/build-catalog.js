#!/usr/bin/env node

// Generate the shared resource catalog. Never edit registry/catalog.json by hand.
const fs = require("fs");
const path = require("path");
const { buildCatalog } = require("./lib/catalog");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "registry/catalog.json");

try {
  const catalog = buildCatalog(ROOT);
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : null;
    // The timestamp describes the last generation, not a daily content change.
    const candidate = { ...catalog, generated_at: current?.generated_at };
    if (!current || JSON.stringify(current) !== JSON.stringify(candidate)) {
      throw new Error("registry/catalog.json is stale. Run: node scripts/build-catalog.js");
    }
    console.log("registry/catalog.json is up to date");
  } else {
    fs.writeFileSync(OUT, JSON.stringify(catalog, null, 2) + "\n");
    console.log(`Wrote ${catalog.total} resources to registry/catalog.json`);
    console.log(Object.entries(catalog.by_type).map(([type, count]) => `${type}:${count}`).join("  "));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
