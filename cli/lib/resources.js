const RESOURCE_TYPES = require("../../registry/catalog.schema.json").properties.entries.items.properties.type.enum;

function searchResources(entries, { query = "", type = null } = {}) {
  if (type !== null && !RESOURCE_TYPES.includes(type)) {
    throw new Error(`Unknown resource type "${type}". Options: ${RESOURCE_TYPES.join(", ")}`);
  }
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const rank = (entry) => entry.id.toLowerCase() === normalized ? 2 : entry.name.toLowerCase() === normalized ? 1 : 0;
  return entries.filter((entry) => {
    if (type && entry.type !== type) return false;
    if (!tokens.length) return true;
    const text = [entry.id, entry.name, entry.description, entry.category, ...(entry.tags || []), entry.source?.repo].join(" ").toLowerCase();
    return tokens.every((token) => text.includes(token));
  }).sort((a, b) => (normalized ? rank(b) - rank(a) : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function findResource(entries, id) {
  const entry = entries.find((resource) => resource.id === id);
  if (!entry) throw new Error(`No resource with ID "${id}". Find an exact ID with: aidentity resources`);
  return entry;
}

module.exports = { searchResources, findResource };
