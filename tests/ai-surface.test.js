const test = require("node:test");
const assert = require("node:assert/strict");

const { validateRobots, validateSitemap, validateCsv, validateHtmlSchema } = require("../scripts/check-ai-surface");

test("robots validation requires the major AI crawlers and a sitemap", () => {
  const good = "User-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nUser-agent: Claude-SearchBot\nUser-agent: Googlebot\nUser-agent: Bingbot\nSitemap: https://example.com/sitemap.xml";
  assert.equal(validateRobots(good).ok, true);
  assert.equal(validateRobots("User-agent: *\nAllow: /").ok, false);
});

test("sitemap validation requires learn, data, CSV, and the grader", () => {
  assert.equal(validateSitemap("<loc>https://x/learn/</loc><loc>https://x/data/</loc><loc>https://x/catalog.csv</loc><loc>https://x/check/</loc>").ok, true);
  assert.equal(validateSitemap("<loc>https://x/</loc>").ok, false);
});

test("CSV validation checks the documented header", () => {
  assert.equal(validateCsv("id,type,name,description,license,distributable,grade,tokens,url\n1,skill,x,,MIT,true,A,10,https://x").ok, true);
  assert.equal(validateCsv("id,name\n1,x").ok, false);
});

test("HTML schema validation reads JSON-LD graphs and rejects invalid JSON", () => {
  const html = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"FAQPage"}]}</script>';
  assert.equal(validateHtmlSchema(html, "FAQPage").ok, true);
  assert.equal(validateHtmlSchema(html, "Dataset").ok, false);
  assert.equal(validateHtmlSchema('<script type="application/ld+json">{</script>', "FAQPage").ok, false);
});
