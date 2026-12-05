#!/usr/bin/env node

/**
 * Static badge rendering.
 *
 * A badge is the cheapest distribution loop available: publishers paste one img
 * tag into their own README and every visitor sees the grade. No JavaScript, no
 * third-party service, no tracking — just an SVG file on our origin.
 *
 * Pure and dependency-free so the CLI, the site builder and the browser grader
 * at /check/ all render identical badges.
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AidentityBadge = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SITE = "https://akshatnaruka.github.io/aidentity";

  const GRADE_FILL = {
    A: "#1f7a4d",
    B: "#1f5fa8",
    C: "#8a6a00",
    D: "#a34a00",
    F: "#a32020",
    indexed: "#555555",
  };

  // 11px Verdana averages ~6.4px per character. Generous is better than clipped.
  const CHAR_WIDTH = 6.4;
  const PADDING = 10;
  const LEFT_LABEL = "aidentity";

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function formatTokens(tokens) {
    if (!Number.isFinite(tokens) || tokens <= 0) return "?";
    if (tokens < 1000) return String(Math.round(tokens));
    const thousands = tokens / 1000;
    return `${thousands >= 10 ? Math.round(thousands) : thousands.toFixed(1)}k`;
  }

  function rightLabelFor({ grade, tokens, indexedOnly }) {
    if (indexedOnly || !grade) return "indexed";
    return `${grade} · ${formatTokens(tokens)} tok`;
  }

  function widthFor(text) {
    return Math.round(text.length * CHAR_WIDTH + PADDING);
  }

  const trimSite = (site) => String(site || SITE).replace(/\/$/, "");

  /**
   * @param {object} input
   * @param {"A"|"B"|"C"|"D"|"F"|null} input.grade
   * @param {number} [input.tokens]
   * @param {boolean} [input.indexedOnly]
   */
  function renderBadge({ grade, tokens, indexedOnly = false }) {
    const right = rightLabelFor({ grade, tokens, indexedOnly });
    const leftWidth = widthFor(LEFT_LABEL);
    const rightWidth = widthFor(right);
    const total = leftWidth + rightWidth;
    const fill = indexedOnly || !grade ? GRADE_FILL.indexed : GRADE_FILL[grade] || GRADE_FILL.indexed;
    const label = `aidentity: ${right}`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="20" role="img" aria-label="${escapeXml(
      label
    )}">
  <title>${escapeXml(label)}</title>
  <g shape-rendering="crispEdges">
    <rect width="${leftWidth}" height="20" fill="#1b1b1b"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${fill}"/>
  </g>
  <g fill="#ffffff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftWidth / 2}" y="14">${escapeXml(LEFT_LABEL)}</text>
    <text x="${leftWidth + rightWidth / 2}" y="14">${escapeXml(right)}</text>
  </g>
</svg>
`;
  }

  function badgeUrl(id, site) {
    return `${trimSite(site)}/badge/${id}.svg`;
  }

  function skillUrl(id, site) {
    return `${trimSite(site)}/skills/${id}/`;
  }

  function badgeMarkdown(id, { grade, tokens, indexedOnly, site } = {}) {
    const alt = indexedOnly || !grade ? "indexed" : `${grade} · ${formatTokens(tokens)} tokens`;
    return `[![Aidentity: ${alt}](${badgeUrl(id, site)})](${skillUrl(id, site)})`;
  }

  return { renderBadge, badgeUrl, badgeMarkdown, skillUrl, formatTokens, GRADE_FILL, escapeXml };
});
