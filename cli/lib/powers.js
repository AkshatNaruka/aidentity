const fs = require("fs");
const path = require("path");

function validatePowers(data, entries) {
  const known = new Map(entries.map((entry) => [entry.id, entry]));
  const ids = new Set();
  for (const power of data.powers) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(power.id) || ids.has(power.id)) throw new Error(`Invalid or duplicate power ID: ${power.id}`);
    ids.add(power.id);
    if (!power.name || !power.description || power.mode !== "guided" || power.license !== "CC-BY-4.0") throw new Error(`${power.id}: incomplete power metadata`);
    if (!Array.isArray(power.resources) || power.resources.length < 1) throw new Error(`${power.id}: missing resources`);
    for (const id of power.resources) {
      const entry = known.get(id);
      if (!entry || !entry.distributable || entry.status !== "stable" || entry.type === "power") throw new Error(`${power.id}: unavailable resource ${id}`);
    }
    if (!Array.isArray(power.workflow) || power.workflow.length < 3 || power.workflow.some((step) => !step.title || !step.instruction)) throw new Error(`${power.id}: incomplete workflow`);
    if (!Array.isArray(power.acceptance) || power.acceptance.length < 2 || power.acceptance.some((item) => typeof item !== "string" || !item.trim())) throw new Error(`${power.id}: missing acceptance checks`);
  }
  return data;
}

function loadPowers(root = path.join(__dirname, "../.."), entries) {
  const data = JSON.parse(fs.readFileSync(path.join(root, "powers/powers.json"), "utf8"));
  const resources = entries || JSON.parse(fs.readFileSync(path.join(root, "registry/catalog.json"), "utf8")).entries;
  return validatePowers(data, resources);
}

function getPower(id, root) {
  const power = loadPowers(root).powers.find((entry) => entry.id === id);
  if (!power) throw new Error(`Unknown power "${id}". Use aidentity powers to list task guides.`);
  return power;
}

module.exports = { validatePowers, loadPowers, getPower };
