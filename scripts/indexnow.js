#!/usr/bin/env node
/**
 * Submit every URL in sitemap.xml to IndexNow (Bing, Yandex, Seznam, Naver).
 *
 * The key file is generated into the site at build time, so search engines can
 * verify ownership. Run after a deploy:
 *   node scripts/indexnow.js
 *
 * Options:
 *   --dry-run  Print URL count, host, keyLocation, first 5 URLs; no POST.
 * Env:
 *   SITE_URL       Target site (default https://akshatnaruka.github.io/aidentity)
 *   INDEXNOW_KEY   Override IndexNow key (default c53fff0269a753a2d4152843dfb58136)
 */
const rawSite = process.env.SITE_URL || "https://akshatnaruka.github.io/aidentity";
const parsed = new URL(rawSite);
parsed.hostname = parsed.hostname.toLowerCase();
const SITE = parsed.toString().replace(/\/$/, "");
const KEY = process.env.INDEXNOW_KEY || "c53fff0269a753a2d4152843dfb58136";

const DRY_RUN = process.argv.includes("--dry-run");

async function main() {
  const sitemap = await fetch(`${SITE}/sitemap.xml`).then((response) => {
    if (!response.ok) throw new Error(`sitemap ${response.status}`);
    return response.text();
  });
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (!urls.length) throw new Error("no URLs in sitemap");

  const host = parsed.hostname;
  const keyLocation = `${SITE}/${KEY}.txt`;

  if (DRY_RUN) {
    console.log("IndexNow dry run");
    console.log(`URL count: ${urls.length}`);
    console.log(`Host: ${host}`);
    console.log(`Key location: ${keyLocation}`);
    console.log("First 5 URLs:");
    urls.slice(0, 5).forEach((url, i) => console.log(`  ${i + 1}. ${url}`));
    return;
  }

  const batches = [];
  for (let i = 0; i < urls.length; i += 10000) {
    batches.push(urls.slice(i, i + 10000));
  }

  let failed = false;
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: KEY,
        keyLocation,
        urlList: batch,
      }),
    });

    const ok = response.status === 200 || response.status === 202;
    console.log(`IndexNow batch ${i + 1}/${batches.length}: ${response.status} ${ok ? "OK" : "FAIL"} (${batch.length} URLs)`);
    if (!ok) {
      failed = true;
    }
  }

  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`IndexNow failed: ${error.message}`);
  process.exitCode = 1;
});
