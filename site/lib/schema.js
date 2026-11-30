function createSchemaBuilder({ SITE, REPO, GENERATED, packageVersion, catalog, registry, sourceList }) {
  const site = String(SITE).replace(/\/$/, "");
  const ogImage = `${site}/assets/og.png`;
  const json = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

  const org = {
    "@type": "Organization",
    "@id": `${site}/#organization`,
    name: "Aidentity",
    url: `${site}/`,
    logo: {
      "@type": "ImageObject",
      url: `${site}/assets/og.png`,
      width: 1200,
      height: 630,
    },
    founder: {
      "@type": "Person",
      name: "Akshat Naruka",
      url: "https://github.com/AkshatNaruka",
    },
    sameAs: [
      REPO,
      "https://www.npmjs.com/package/aidentity",
    ],
  };

  const website = {
    "@type": "WebSite",
    "@id": `${site}/#website`,
    name: "Aidentity",
    alternateName: "Aidentity AI Agent Resource Library",
    url: `${site}/`,
    inLanguage: "en",
    description: `Open library of ${catalog.total} AI agent resources (${registry.total} skills, agents, prompts, rules, templates, scripts, tools, and guided task workflows) with source, license, and static scan metadata.`,
    publisher: { "@id": `${site}/#organization` },
  };

  function breadcrumbList(breadcrumbs) {
    if (!Array.isArray(breadcrumbs) || !breadcrumbs.length) return null;
    return {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    };
  }

  function graph(...nodes) {
    return json({ "@context": "https://schema.org", "@graph": nodes.filter(Boolean) });
  }

  return {
    home() {
      return graph(
        org,
        website,
        {
          "@type": "SoftwareApplication",
          "@id": `${site}/#software`,
          name: "Aidentity CLI & MCP Server",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "macOS, Linux, Windows",
          softwareVersion: packageVersion || "1.0.0",
          description: `Zero-dependency CLI, local skill manager, and stdio MCP server for discovering and previewing ${catalog.total} AI agent resources across Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and GitHub Copilot.`,
          url: `${site}/`,
          codeRepository: REPO,
          license: "https://opensource.org/licenses/MIT",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          publisher: { "@id": `${site}/#organization` },
        },
        {
          "@type": "Dataset",
          "@id": `${site}/#dataset`,
          name: "Aidentity Open AI Agent Resource Registry",
          description: `CC0-licensed metadata catalog covering ${catalog.total} AI agent resources across ${sourceList.length} upstream repositories, including license provenance, distribution status, and static scan digests.`,
          url: `${site}/catalog.json`,
          license: "https://creativecommons.org/publicdomain/zero/1.0/",
          dateModified: GENERATED,
          creator: { "@id": `${site}/#organization` },
          isAccessibleForFree: true,
          distribution: [
            {
              "@type": "DataDownload",
              encodingFormat: "application/json",
              contentUrl: `${site}/catalog.json`,
              name: "Unified resource catalog JSON",
            },
            {
              "@type": "DataDownload",
              encodingFormat: "application/json",
              contentUrl: `${site}/search.json`,
              name: "Compact skill search index JSON",
            },
            {
              "@type": "DataDownload",
              encodingFormat: "text/plain",
              contentUrl: `${site}/llms.txt`,
              name: "Concise LLMs index",
            },
            {
              "@type": "DataDownload",
              encodingFormat: "text/plain",
              contentUrl: `${site}/llms-full.txt`,
              name: "Complete LLMs resource index",
            },
          ],
        }
      );
    },

    webPage({ title, description, url, breadcrumbs, type = "WebPage" }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": type,
          name: title,
          description,
          url,
          inLanguage: "en",
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
        }
      );
    },

    collectionPage({ name, description, url, breadcrumbs, items = [] }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "CollectionPage",
          name,
          description,
          url,
          inLanguage: "en",
          dateModified: GENERATED,
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.slice(0, 30).map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.name,
              url: item.url,
            })),
          },
        }
      );
    },

    resourceDetail({ entry, url, breadcrumbs, scan }) {
      const keywords = [entry?.type, entry?.category, ...(Array.isArray(entry?.tags) ? entry.tags : []), "AI agent resource"]
        .filter(Boolean)
        .join(", ");
      const authorName = entry?.source?.author || entry?.source?.repo || "Upstream author";
      const nodes = [
        breadcrumbList(breadcrumbs),
        {
          "@type": "TechArticle",
          headline: entry?.name,
          description: entry?.description,
          url,
          mainEntityOfPage: url,
          image: ogImage,
          inLanguage: "en",
          author: { "@type": "Person", name: authorName },
          license: entry?.license,
          dateModified: (scan && scan.checked_at ? String(scan.checked_at).slice(0, 10) : null) || GENERATED,
          keywords,
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
        },
      ];
      const codeTypes = ["skill", "script", "hook", "rule", "template", "command", "agent", "prompt"];
      if (entry?.distributable && codeTypes.includes(entry?.type)) {
        nodes.push({
          "@type": "SoftwareSourceCode",
          name: entry.name,
          description: entry.description,
          url,
          codeRepository: entry?.source?.url || REPO,
          license: entry?.license,
          programmingLanguage: entry?.type === "script" || entry?.type === "hook" ? "Shell/JavaScript" : "Markdown",
        });
      }
      return graph(...nodes);
    },

    techArticle({ headline, description, url, breadcrumbs, authorName, keywords, dateModified, about }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "TechArticle",
          headline,
          description,
          url,
          mainEntityOfPage: url,
          image: ogImage,
          inLanguage: "en",
          author: { "@type": "Person", name: authorName || "Akshat Naruka" },
          keywords: Array.isArray(keywords) ? keywords.join(", ") : keywords,
          dateModified: dateModified || GENERATED,
          about,
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
        }
      );
    },

    downloadApp({ url, breadcrumbs, releaseUrl }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "SoftwareApplication",
          name: "Aidentity Local Skill Manager",
          description: "Local browser and macOS desktop skill manager for browsing, auditing, and installing AI agent skills.",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "macOS, Linux, Windows",
          softwareVersion: packageVersion || "1.0.0",
          url,
          downloadUrl: releaseUrl,
          codeRepository: REPO,
          license: "https://opensource.org/licenses/MIT",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          publisher: { "@id": `${site}/#organization` },
        }
      );
    },
  };
}

module.exports = { createSchemaBuilder };
