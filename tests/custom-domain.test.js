const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { cnameFor } = require("../site/lib/cname");
const { ensureSite, DIST } = require("./helpers/ensure-site");

test("the default github.io address needs no CNAME", () => {
  assert.equal(cnameFor("https://akshatnaruka.github.io/aidentity"), null);
  assert.equal(cnameFor("https://akshatnaruka.github.io"), null);
});

test("a custom apex domain is emitted verbatim", () => {
  assert.equal(cnameFor("https://aidentity.dev"), "aidentity.dev");
  assert.equal(cnameFor("https://aidentity.dev/"), "aidentity.dev");
});

test("a custom subdomain is emitted as its host", () => {
  assert.equal(cnameFor("https://skills.example.com/aidentity"), "skills.example.com");
});

test("an unparseable or hostless URL emits nothing", () => {
  assert.equal(cnameFor("not a url"), null);
  assert.equal(cnameFor(""), null);
});

test("the default build does not ship a CNAME", () => {
  ensureSite();
  assert.equal(fs.existsSync(path.join(DIST, "CNAME")), false);
});
