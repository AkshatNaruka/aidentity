/**
 * GitHub Pages custom-domain support.
 *
 * The deploy workflow publishes `site/dist` to the `gh-pages` branch, so a
 * `CNAME` file at that root is what binds a custom domain. Return the host to
 * write, or null when the site is served from the default github.io address.
 */
function cnameFor(siteUrl) {
  let host;
  try {
    host = new URL(siteUrl).hostname;
  } catch {
    return null;
  }
  if (!host || !host.includes(".")) return null;
  if (/(^|\.)github\.io$/i.test(host)) return null;
  return host;
}

module.exports = { cnameFor };
