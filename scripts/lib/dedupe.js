/**
 * Deterministic near-duplicate clustering for Aidentity skills.
 *
 * Uses normalized name similarity and description content-token Jaccard
 * overlap — no embeddings, no network, completely reproducible.
 *
 * For each cluster of size >= 2, one canonical skill is selected by:
 *   1. Distributable (`true` over index-only pointers)
 *   2. Higher quality score (0-12)
 *   3. Lower total token cost (concise wins ties)
 *   4. Stable lexicographic `id` tie-breaker
 *
 * Non-canonical entries receive `duplicate_of: canonical.id`.
 */

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "before", "best", "by", "can",
  "code", "create", "do", "does", "for", "from", "guide", "help", "how", "in",
  "into", "is", "it", "its", "of", "on", "or", "project", "skill", "skills",
  "that", "the", "their", "this", "to", "use", "user", "using", "when", "with",
  "work", "working", "write", "writing", "you", "your",
]);

function normalizeName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function tokenizeName(name) {
  const parts = normalizeName(name).split("-").filter((t) => t.length > 1);
  return new Set(parts);
}

function tokenizeDescription(text) {
  const words = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

function jaccard(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let inter = 0;
  const [small, large] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  for (const token of small) {
    if (large.has(token)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union ? inter / union : 0;
}

/**
 * Determine whether two skills are near-duplicates and why.
 */
function comparePair(a, b) {
  const sameExactName = a.normName && a.normName === b.normName;
  const nameSim = jaccard(a.nameTokens, b.nameTokens);
  const descSim = jaccard(a.descTokens, b.descTokens);

  if (sameExactName) {
    return { duplicate: true, reason: "exact-name", name_similarity: 1, description_similarity: Math.round(descSim * 1000) / 1000 };
  }
  if (a.nameTokens.size >= 2 && b.nameTokens.size >= 2 && nameSim >= 0.75 && descSim >= 0.35) {
    return {
      duplicate: true,
      reason: "name-and-description",
      name_similarity: Math.round(nameSim * 1000) / 1000,
      description_similarity: Math.round(descSim * 1000) / 1000,
    };
  }
  if (a.descTokens.size >= 8 && b.descTokens.size >= 8 && descSim >= 0.65) {
    return {
      duplicate: true,
      reason: "description-overlap",
      name_similarity: Math.round(nameSim * 1000) / 1000,
      description_similarity: Math.round(descSim * 1000) / 1000,
    };
  }
  return null;
}

function canonicalComparator(a, b) {
  const distA = a.distributable ? 1 : 0;
  const distB = b.distributable ? 1 : 0;
  if (distA !== distB) return distB - distA;

  const scoreA = a.quality && typeof a.quality.score === "number" ? a.quality.score : -1;
  const scoreB = b.quality && typeof b.quality.score === "number" ? b.quality.score : -1;
  if (scoreA !== scoreB) return scoreB - scoreA;

  const tokA = typeof a.tokens === "number" ? a.tokens : Number.MAX_SAFE_INTEGER;
  const tokB = typeof b.tokens === "number" ? b.tokens : Number.MAX_SAFE_INTEGER;
  if (tokA !== tokB) return tokA - tokB;

  return a.id.localeCompare(b.id);
}

/**
 * Find near-duplicate clusters across `skills`.
 * Returns `{ clusters, duplicateMap }` where `duplicateMap` maps non-canonical
 * skill id -> canonical skill id.
 */
function clusterDuplicates(skills) {
  const prepared = skills.map((skill, index) => ({
    index,
    skill,
    normName: normalizeName(skill.name),
    nameTokens: tokenizeName(skill.name),
    descTokens: tokenizeDescription(skill.description),
  }));

  // Disjoint-set union for connected components
  const parent = prepared.map((_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const unite = (x, y) => {
    const rx = find(x);
    const ry = find(y);
    if (rx !== ry) parent[ry] = rx;
  };

  const pairReasons = new Map();

  for (let i = 0; i < prepared.length; i += 1) {
    for (let j = i + 1; j < prepared.length; j += 1) {
      // Never cluster two skills from the exact same source repo under description-only overlap
      // unless their names match, because sister skills in one suite often share boilerplate descriptions.
      const a = prepared[i];
      const b = prepared[j];
      const match = comparePair(a, b);
      if (!match) continue;
      if (match.reason === "description-overlap" && a.skill.source?.key && a.skill.source.key === b.skill.source?.key) {
        continue;
      }
      unite(i, j);
      const key = `${a.skill.id}|${b.skill.id}`;
      pairReasons.set(key, match);
    }
  }

  const groups = new Map();
  for (let i = 0; i < prepared.length; i += 1) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(prepared[i].skill);
  }

  const clusters = [];
  const duplicateMap = new Map();

  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const sorted = members.slice().sort(canonicalComparator);
    const canonical = sorted[0];
    const duplicates = sorted.slice(1);
    for (const dup of duplicates) {
      duplicateMap.set(dup.id, canonical.id);
    }
    const reasons = new Set();
    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        const hit =
          pairReasons.get(`${sorted[i].id}|${sorted[j].id}`) ||
          pairReasons.get(`${sorted[j].id}|${sorted[i].id}`);
        if (hit) reasons.add(hit.reason);
      }
    }
    clusters.push({
      canonical: canonical.id,
      duplicates: duplicates.map((d) => d.id),
      reasons: Array.from(reasons).sort(),
    });
  }

  clusters.sort((a, b) => a.canonical.localeCompare(b.canonical));
  return { clusters, duplicateMap };
}

module.exports = {
  normalizeName,
  tokenizeName,
  tokenizeDescription,
  jaccard,
  comparePair,
  clusterDuplicates,
};
