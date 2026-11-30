const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("generated notices distinguish hosted first-party content from restricted pointers", () => {
  const notices = fs.readFileSync(path.join(__dirname, "../THIRD_PARTY_NOTICES.md"), "utf8");
  const firstParty = notices.slice(notices.indexOf("## Aidentity contributors"), notices.indexOf("## Matt Pocock"));
  assert.match(firstParty, /Content hosted here:\*\* yes \(first-party\)/);
  const restricted = notices.slice(notices.indexOf("## Anthropic"), notices.indexOf("## Trail of Bits"));
  assert.match(restricted, /pointer entries only/);
});
