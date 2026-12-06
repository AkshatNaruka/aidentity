const positioning = require("./positioning");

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
    alternateName: "Aidentity AI agent skill directory",
    url: `${site}/`,
    inLanguage: "en",
    description: `${positioning.MACHINE_SHORT} ${catalog.total} catalogued resources with source, license, and static scan metadata.`,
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

    resourceDetail({ entry, url, breadcrumbs, scan, faqs, answer }) {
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
          abstract: answer || undefined,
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
      if (Array.isArray(faqs) && faqs.length) {
        nodes.push({
          "@type": "FAQPage",
          "@id": `${url}#faq`,
          mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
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

    articleFaq({ headline, description, url, breadcrumbs, items, keywords, about }) {
      const nodes = [
        breadcrumbList(breadcrumbs),
        {
          "@type": "TechArticle",
          headline,
          description,
          url,
          mainEntityOfPage: url,
          image: ogImage,
          inLanguage: "en",
          author: {
            "@type": "Person",
            name: "Akshat Naruka",
            url: "https://github.com/AkshatNaruka",
          },
          keywords: Array.isArray(keywords) ? keywords.join(", ") : keywords,
          dateModified: GENERATED,
          about,
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
        },
        {
          "@type": "FAQPage",
          "@id": `${url}#faq`,
          mainEntity: (items || []).map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        },
      ];
      return graph(...nodes);
    },

    faqPage({ url, breadcrumbs, items, name, description }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "FAQPage",
          "@id": `${url}#faq`,
          name: name || undefined,
          description: description || undefined,
          url,
          inLanguage: "en",
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
          mainEntity: (items || []).map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }
      );
    },

    howTo({ name, description, url, breadcrumbs, steps, totalTime }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "HowTo",
          name,
          description,
          url,
          inLanguage: "en",
          totalTime: totalTime || undefined,
          step: (steps || []).map((step, index) => ({
            "@type": "HowToStep",
            position: index + 1,
            name: step.name,
            text: step.text,
            url: step.url || `${url}#step-${index + 1}`,
          })),
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
        }
      );
    },

    datasetPage({ url, breadcrumbs, name, description, downloads, keywords, variableMeasured }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "Dataset",
          "@id": `${url}#dataset`,
          name,
          description,
          url,
          license: "https://creativecommons.org/publicdomain/zero/1.0/",
          creator: { "@id": `${site}/#organization` },
          publisher: { "@id": `${site}/#organization` },
          dateModified: GENERATED,
          isAccessibleForFree: true,
          keywords: Array.isArray(keywords) ? keywords.join(", ") : keywords,
          variableMeasured: (variableMeasured || []).map((value) => ({
            "@type": "PropertyValue",
            name: value,
          })),
          distribution: (downloads || []).map((download) => ({
            "@type": "DataDownload",
            name: download.name,
            encodingFormat: download.encodingFormat,
            contentUrl: download.url,
          })),
        }
      );
    },

    sourcePage({ url, breadcrumbs, source, items }) {
      return graph(
        breadcrumbList(breadcrumbs),
        {
          "@type": "CollectionPage",
          name: `${source.repo} skills`,
          description: `${items.length} catalogued resources from ${source.repo}, licensed ${source.license}.`,
          url,
          inLanguage: "en",
          dateModified: GENERATED,
          isPartOf: { "@id": `${site}/#website` },
          publisher: { "@id": `${site}/#organization` },
          about: {
            "@type": "Organization",
            name: source.author || source.repo,
            url: source.url,
          },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.slice(0, 50).map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.name,
              url: item.url,
            })),
          },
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
