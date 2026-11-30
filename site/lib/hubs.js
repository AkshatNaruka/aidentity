const { collections } = require("./editorial");

const CLIENTS = [
  {
    slug: "claude-code",
    agentFlag: "claude",
    label: "Claude Code",
    dir: ".claude/skills",
    configFile: "CLAUDE.md",
    mcpConfig: ".mcp.json / ~/.claude.json",
    hooksSupport: "Native lifecycle-hook settings integration is supported by the Aidentity setup preview.",
    summary: "Anthropic's terminal and IDE coding agent. Supports SKILL.md directories under .claude/skills, project instructions in CLAUDE.md, subagents, slash commands, lifecycle hooks, and stdio MCP servers.",
    setup: "npx aidentity setup software-engineer --agent claude --profile individual --dry-run",
  },
  {
    slug: "cursor",
    agentFlag: "cursor",
    label: "Cursor",
    dir: ".cursor/skills",
    configFile: ".cursor/rules / AGENTS.md",
    mcpConfig: ".cursor/mcp.json",
    hooksSupport: "Skill file destination is supported; native rules, subagents, and hooks follow Cursor's own format and client version.",
    summary: "AI-native code editor supporting .cursor/skills, workspace rules, MCP tools, and project instructions. Preview skill placement locally before copying files.",
    setup: "npx aidentity setup software-engineer --agent cursor --profile individual --dry-run",
  },
  {
    slug: "codex",
    agentFlag: "codex",
    label: "Codex",
    dir: ".codex/skills",
    configFile: "AGENTS.md",
    mcpConfig: "~/.codex/config.toml",
    hooksSupport: "Skill file destination and AGENTS.md templates apply directly; verify hook and agent format support in your installed Codex version.",
    summary: "OpenAI's coding agent CLI and app supporting AGENTS.md instructions, .codex/skills directories, and stdio MCP servers for structured catalog search.",
    setup: "npx aidentity setup software-engineer --agent codex --profile individual --dry-run",
  },
  {
    slug: "opencode",
    agentFlag: "opencode",
    label: "OpenCode",
    dir: ".opencode/skills",
    configFile: "AGENTS.md / opencode.json",
    mcpConfig: "opencode.json",
    hooksSupport: "Skill file destination and AGENTS.md templates apply cleanly; inspect client docs for native agent definitions and hook events.",
    summary: "Open-source multi-provider coding agent supporting .opencode/skills, AGENTS.md project rules, custom subagents, and local stdio MCP servers.",
    setup: "npx aidentity setup software-engineer --agent opencode --profile individual --dry-run",
  },
  {
    slug: "gemini-cli",
    agentFlag: "gemini",
    label: "Gemini CLI",
    dir: ".gemini/skills",
    configFile: "GEMINI.md / AGENTS.md",
    mcpConfig: "~/.gemini/settings.json",
    hooksSupport: "Skill directory placement is implemented; verify client support for rules, commands, and hooks in your Gemini CLI version.",
    summary: "Google's terminal coding agent supporting .gemini/skills, project context markdown files, and MCP server integration over stdio.",
    setup: "npx aidentity setup software-engineer --agent gemini --profile individual --dry-run",
  },
  {
    slug: "github-copilot",
    agentFlag: "copilot",
    label: "GitHub Copilot",
    dir: ".github/skills",
    configFile: ".github/copilot-instructions.md / AGENTS.md",
    mcpConfig: ".vscode/mcp.json",
    hooksSupport: "Skill placement targets .github/skills; verify native custom-instruction, prompt-file, and MCP support in your IDE host.",
    summary: "GitHub's coding assistant across VS Code, JetBrains, and CLI supporting repository instructions, prompt files, .github/skills, and MCP tools.",
    setup: "npx aidentity setup software-engineer --agent copilot --profile individual --dry-run",
  },
];

const FORMAT_META = {
  skill: {
    slug: "skills",
    label: "Agent Skills (SKILL.md)",
    short: "Skills",
    definition: "Reusable, task-focused instruction folders using SKILL.md with optional scripts and references. Skills load on demand so they keep an agent's default context compact.",
    where: "Client skill directory (.claude/skills, .cursor/skills, .codex/skills, .opencode/skills, .gemini/skills, or .github/skills).",
  },
  agent: {
    slug: "agents",
    label: "Specialist Agents",
    short: "Agents",
    definition: "Focused role definitions such as debugger, code reviewer, planner, researcher, designer, and security auditor that narrow an agent's remit and output format.",
    where: "Your client's subagent configuration or directly in a scoped task conversation.",
  },
  prompt: {
    slug: "prompts",
    label: "Reusable Prompts",
    short: "Prompts",
    definition: "Domain and setup prompt templates designed to be pasted into a coding agent conversation or adapted into repository workflow instructions.",
    where: "Direct conversation entry point or team prompt library.",
  },
  tool: {
    slug: "tools",
    label: "External Tools & MCP Servers",
    short: "Tools",
    definition: "Documented references to external developer tools and Model Context Protocol (MCP) servers with source links and configuration notes.",
    where: "Configured through your client's MCP or CLI tool settings under upstream terms.",
  },
  bundle: {
    slug: "bundles",
    label: "Task Skill Bundles",
    short: "Bundles",
    definition: "Curated sets of five to fifteen skills grouped for a recurring engineering, product, mobile, data, or security workflow.",
    where: "Installed together or inspected skill by skill before adding to a repository.",
  },
  rule: {
    slug: "rules",
    label: "Coding Rules",
    short: "Rules",
    definition: "Language- and stack-specific engineering conventions (TypeScript, Python, Go, React Native, general) that keep generated code aligned with repository standards.",
    where: "Repository instruction or rules directory supported by your coding client.",
  },
  command: {
    slug: "commands",
    label: "Slash Commands",
    short: "Commands",
    definition: "Repeatable command definitions for frequent developer actions such as planning, verification, code review, and release checklists.",
    where: "Your client's custom commands directory where supported.",
  },
  hook: {
    slug: "hooks",
    label: "Lifecycle Hooks",
    short: "Hooks",
    definition: "Event-driven scripts for pre-tool checks, secret guards, formatting, and test verification. Inspect source code before enabling executable hooks.",
    where: "Client hook settings (settings integration exists for Claude Code; other clients require their own adapters).",
  },
  template: {
    slug: "templates",
    label: "AGENTS.md & Project Templates",
    short: "Templates",
    definition: "Starter AGENTS.md and repository instruction templates that establish build commands, testing rules, and file boundaries for coding agents.",
    where: "Project root instructions file (AGENTS.md, CLAUDE.md, or client equivalent).",
  },
  power: {
    slug: "powers",
    label: "Guided Task Powers",
    short: "Powers",
    definition: "End-to-end guided task workflows that connect existing catalog resources with ordered steps and explicit acceptance checks.",
    where: "Followed step by step with your agent; powers do not execute autonomously.",
  },
  script: {
    slug: "scripts",
    label: "Maintenance Scripts",
    short: "Scripts",
    definition: "Zero-dependency Node.js repository maintenance and verification scripts published with full source so you can audit inputs and side effects first.",
    where: "Run locally from a repository checkout after reviewing commands and arguments.",
  },
};

function createHubs(ctx) {
  const { SITE, REPO, GENERATED, catalog, rolesData, sources, verified, layout, write, esc, schema } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const clean = (v) => String(v || "").replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").trim();
  const displayName = (entry) =>
    entry.name === "AGENTS" ? `${entry.id.split("/")[1]} project instructions` : entry.name.replace(/-/g, " ");
  const entryHref = (entry, prefix) => `${prefix}${entry.type === "skill" ? "skills" : "library"}/${entry.id}/index.html`;
  const entryCanonical = (entry) => `${site}/${entry.type === "skill" ? "skills" : "library"}/${entry.id}/`;
  const copyCmd = (cmd, label = "Copy command") =>
    `<div class="product-command"><pre><code>${esc(cmd)}</code></pre><button type="button" class="copy-control" data-copy="${esc(cmd)}">${esc(label)}</button></div>`;

  function resourceCard(entry, prefix) {
    return `<article class="shelf-card"><a href="${entryHref(entry, prefix)}"><div class="shelf-card-top"><span class="resource-kind">${esc(entry.type)}</span><span aria-hidden="true">↗</span></div><h3>${esc(displayName(entry))}</h3><p>${esc(clean(entry.description).split(/\.\s/)[0])}</p><div class="shelf-card-meta">${esc(entry.source.repo)}<span>${esc(entry.license)}${entry.distributable ? "" : " · Reference only"}</span></div></a></article>`;
  }

  function renderPage({ file, title, body, depth, page, description, canonical, jsonld, markdownAlt = null }) {
    write(
      file,
      layout({
        title,
        body,
        depth,
        page,
        description,
        canonical: canonical || `${site}/${file.replace(/index\.html$/, "")}`,
        jsonld,
        markdownAlt,
      })
    );
  }

  function getQualifyingFormats() {
    return Object.keys(catalog.by_type || {})
      .filter((t) => (catalog.by_type[t] || 0) >= 3 && FORMAT_META[t])
      .sort((a, b) => (catalog.by_type[b] || 0) - (catalog.by_type[a] || 0) || a.localeCompare(b));
  }

  function getTopicCounts() {
    const counts = {};
    for (const entry of catalog.entries) {
      if (entry.category) counts[entry.category] = (counts[entry.category] || 0) + 1;
    }
    return counts;
  }

  function getQualifyingTopics() {
    const counts = getTopicCounts();
    return Object.entries(counts)
      .filter(([, count]) => count >= 5)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function getQualifyingSources() {
    const counts = {};
    for (const entry of catalog.entries) {
      if (entry.source?.key) counts[entry.source.key] = (counts[entry.source.key] || 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, count]) => count >= 5)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function starterSkills() {
    const preferred = [
      "obra-superpowers/systematic-debugging",
      "mattpocock/engineering/code-review",
      "mattpocock/engineering/tdd",
      "addyosmani/planning-and-task-breakdown",
      "addyosmani/security-and-hardening",
      "marketingskills/ai-seo",
    ];
    const picked = preferred
      .map((id) => catalog.entries.find((e) => e.id === id && e.distributable))
      .filter(Boolean);
    if (picked.length < 6) {
      for (const e of catalog.entries) {
        if (picked.length >= 6) break;
        if (e.type === "skill" && e.distributable && !picked.includes(e)) picked.push(e);
      }
    }
    return picked;
  }

  function buildClientHubs() {
    const indexUrl = `${site}/agents/`;
    const installableSkills = catalog.entries.filter((e) => e.type === "skill" && e.distributable).length;
    const referenceSkills = catalog.entries.filter((e) => e.type === "skill" && !e.distributable).length;
    const cards = CLIENTS.map(
      (c) => `<a class="collection-card" href="${c.slug}/index.html"><span class="collection-symbol" aria-hidden="true">◎</span><div><h3>${esc(c.label)}</h3><p>${esc(c.summary)}</p><span>${esc(c.dir)} · ${installableSkills} installable skills <span aria-hidden="true">↗</span></span></div></a>`
    ).join("");

    const indexBody = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">Agent clients</span><p class="product-eyebrow">Supported AI Coding Agents · 6 Client Targets</p><h1>Agent skills and setups by coding client.</h1><p class="product-lead">Aidentity maps ${installableSkills} installable skills (${referenceSkills} reference-only upstream entries) and 21 role setup playbooks to six coding agents: Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and GitHub Copilot. Preview every change with <code>--dry-run</code> before writing files.</p></div></section>
<section class="utility-section"><div class="wrap"><h2>Choose your AI coding agent</h2><div class="collections-grid">${cards}</div><div class="table-scroll" style="margin-top:32px"><table class="table"><thead><tr><th>Client</th><th>Skill Directory</th><th>Project Instructions</th><th>MCP Config</th><th>Preview Command</th></tr></thead><tbody>${CLIENTS.map((c) => `<tr><td data-label="Client"><a href="${c.slug}/index.html"><strong>${esc(c.label)}</strong></a></td><td data-label="Skill Directory" class="mono">${esc(c.dir)}</td><td data-label="Project Instructions" class="mono">${esc(c.configFile)}</td><td data-label="MCP Config" class="mono">${esc(c.mcpConfig)}</td><td data-label="Preview Command" class="mono">npx aidentity setup software-engineer --agent ${esc(c.agentFlag)} --dry-run</td></tr>`).join("")}</tbody></table></div><p class="section-note">File destinations are implemented for all six clients. Rules, subagents, slash commands, and hooks have client-specific native support.</p></div></section>`;

    renderPage({
      file: "agents/index.html",
      title: "AI Coding Agent Hubs: Claude Code, Cursor, Codex, OpenCode, Gemini CLI & Copilot",
      description: `Browse ${installableSkills} installable AI agent skills and role setup previews across Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and GitHub Copilot.`,
      depth: 1,
      page: "agents",
      canonical: indexUrl,
      body: indexBody,
      jsonld: schema.collectionPage({
        name: "AI Coding Agent Hubs",
        description: `Client setup directories, MCP configuration, and starter skills for six coding agents.`,
        url: indexUrl,
        breadcrumbs: [
          { name: "Home", url: `${site}/` },
          { name: "Agent Clients", url: indexUrl },
        ],
        items: CLIENTS.map((c) => ({ name: `${c.label} Skills & Setup`, url: `${site}/agents/${c.slug}/` })),
      }),
    });

    const starters = starterSkills();
    const featuredRoles = (rolesData.roles || []).slice(0, 6);
    for (const client of CLIENTS) {
      const url = `${site}/agents/${client.slug}/`;
      const mdUrl = `${site}/agents/${client.slug}/agent.md`;
      const body = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><a class="breadcrumb-link" href="../index.html">Agent clients</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">${esc(client.label)}</span><p class="product-eyebrow">${esc(client.label)} · ${esc(client.dir)}</p><h1>AI Agent Skills &amp; Setup for ${esc(client.label)}.</h1><p class="product-lead"><strong>What is Aidentity for ${esc(client.label)}?</strong> ${esc(client.summary)} Aidentity publishes ${installableSkills} open-license skills installable to <code>${esc(client.dir)}</code> plus ${referenceSkills} upstream reference links and a local stdio MCP server.</p><div class="product-actions"><a class="btn btn-primary" href="../../setup/index.html">Open Setup Preview</a><a class="btn btn-secondary" href="../../library/index.html?type=skill">Browse All Skills</a></div></div></section>
<section class="utility-section"><div class="wrap trust-content"><h2>Preview a ${esc(client.label)} setup locally</h2><p>Run a dry-run preview in your project folder first. Inspect the proposed skill files, licenses, and paths before removing <code>--dry-run</code>.</p>${copyCmd(client.setup, `Copy ${client.label} preview command`)}<div class="table-scroll" style="margin-top:20px"><table class="table"><thead><tr><th>Surface</th><th>${esc(client.label)} Configuration</th></tr></thead><tbody><tr><td data-label="Surface">Skill destination</td><td data-label="Configuration" class="mono">${esc(client.dir)}</td></tr><tr><td data-label="Surface">Instructions file</td><td data-label="Configuration" class="mono">${esc(client.configFile)}</td></tr><tr><td data-label="Surface">MCP configuration</td><td data-label="Configuration" class="mono">${esc(client.mcpConfig)}</td></tr><tr><td data-label="Surface">Installable skills</td><td data-label="Configuration" class="mono">${installableSkills} hosted (${referenceSkills} reference-only upstream links)</td></tr><tr><td data-label="Surface">Capability boundaries</td><td data-label="Configuration">${esc(client.hooksSupport)}</td></tr></tbody></table></div><p class="section-note">Prefer raw Markdown? Read <a href="agent.md">${esc(client.slug)}/agent.md</a> or connect the <a href="../../for-agents/index.html">local stdio MCP server</a>.</p></div></section>
<section class="utility-section"><div class="wrap"><h2>Starter skills for ${esc(client.label)}</h2><div class="shelf-grid">${starters.map((e) => resourceCard(e, "../../")).join("")}</div></div></section>
<section class="utility-section"><div class="wrap trust-content"><h2>Popular role playbooks for ${esc(client.label)}</h2><div class="collections-grid">${featuredRoles.map((r) => `<a class="collection-card" href="../../playbooks/${r.slug}/index.html"><div><h3>${esc(r.name)}</h3><p>${esc(clean(r.description))}</p><span>npx aidentity setup ${esc(r.slug)} --agent ${esc(client.agentFlag)} <span aria-hidden="true">↗</span></span></div></a>`).join("")}</div><h2>Frequently asked questions about ${esc(client.label)} skills</h2><h3>Where does Aidentity install skills for ${esc(client.label)}?</h3><p>The CLI places hosted skill folders inside <code>${esc(client.dir)}</code> in your project directory after you confirm the <code>--dry-run</code> preview. Index-only resources with restrictive licenses are never copied and always link to their upstream source.</p><h3>Can I connect Aidentity to ${esc(client.label)} via MCP?</h3><p>Yes. Configure <code>node /absolute/path/to/aidentity/cli/mcp.js</code> in <code>${esc(client.mcpConfig)}</code> to search all ${catalog.total} catalog resources, inspect security scan records, and read guided task powers directly inside ${esc(client.label)}.</p><h3>Does installing files guarantee runtime safety or feature parity?</h3><p>No. Static scan results and SHA-256 digests are recorded evidence, not runtime guarantees. Native rule, subagent, and hook behavior depends on ${esc(client.label)} and your local permissions.</p><p style="margin-top:20px"><a class="product-text-link" href="../index.html">Compare all 6 supported coding agents →</a></p></div></section>`;

      renderPage({
        file: `agents/${client.slug}/index.html`,
        title: `${client.label} AI Agent Skills, Setup & MCP Guide`,
        description: `Install ${installableSkills} open-source AI agent skills into ${client.dir} for ${client.label}. Preview role setups with --dry-run or connect via local stdio MCP.`,
        depth: 2,
        page: "agents",
        canonical: url,
        body,
        markdownAlt: mdUrl,
        jsonld: schema.collectionPage({
          name: `${client.label} AI Agent Skills & Setup`,
          description: `${client.summary} Skill directory: ${client.dir}.`,
          url,
          breadcrumbs: [
            { name: "Home", url: `${site}/` },
            { name: "Agent Clients", url: indexUrl },
            { name: client.label, url },
          ],
          items: starters.map((e) => ({ name: displayName(e), url: entryCanonical(e) })),
        }),
      });

      write(
        `agents/${client.slug}/agent.md`,
        [
          "---",
          "type: AgentClientHub",
          `title: "${client.label} AI Agent Skills & Setup"`,
          `resource: ${url}`,
          `timestamp: ${GENERATED}`,
          "---",
          "",
          `# ${client.label} AI Agent Skills & Setup`,
          "",
          client.summary,
          "",
          `- Skill directory: \`${client.dir}\``,
          `- Project instructions: \`${client.configFile}\``,
          `- MCP configuration: \`${client.mcpConfig}\``,
          `- Hosted installable skills: ${installableSkills} (plus ${referenceSkills} upstream reference-only entries)`,
          `- Dry-run setup preview: \`${client.setup}\``,
          `- Capability note: ${client.hooksSupport}`,
          "",
          "## Starter Skills",
          "",
          ...starters.map((e) => `- [${displayName(e)}](${entryCanonical(e)}) (\`${e.id}\`, ${e.license}): ${clean(e.description)}`),
          "",
        ].join("\n")
      );
    }
  }

  function buildFormatHubs() {
    const formats = getQualifyingFormats();
    const indexUrl = `${site}/formats/`;
    const cards = formats
      .map((t) => {
        const meta = FORMAT_META[t];
        const count = catalog.by_type[t] || 0;
        return `<a class="collection-card" href="${meta.slug}/index.html"><span class="collection-symbol" aria-hidden="true">▤</span><div><h3>${esc(meta.label)}</h3><p>${esc(meta.definition)}</p><span>${count} resources <span aria-hidden="true">↗</span></span></div></a>`;
      })
      .join("");

    const indexBody = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">Resource formats</span><p class="product-eyebrow">12 Native Resource Formats · ${catalog.total} Total Entries</p><h1>Browse AI agent resources by format.</h1><p class="product-lead">Aidentity indexes ${catalog.total} agent resources across skills, specialist agents, prompts, external tools, bundles, coding rules, slash commands, lifecycle hooks, AGENTS.md templates, guided powers, scripts, and project memory. Inspect every format's native file location and licensing before adding it to your project.</p></div></section>
<section class="utility-section"><div class="wrap"><h2>Qualifying resource format hubs</h2><div class="collections-grid">${cards}</div><div class="callout" style="margin-top:28px"><strong>Looking for the Project Memory template?</strong> Because the catalog currently includes one canonical project memory file, open <a href="../library/memory/project-memory/index.html"><strong>project-memory directly →</strong></a> instead of a thin index page.</div></div></section>`;

    renderPage({
      file: "formats/index.html",
      title: "AI Agent Resource Formats: Skills, Agents, Prompts, Rules, Hooks & Templates",
      description: `Explore ${catalog.total} AI agent resources organized by native format: SKILL.md skills, subagents, prompts, coding rules, hooks, AGENTS.md templates, and MCP tools.`,
      depth: 1,
      page: "formats",
      canonical: indexUrl,
      body: indexBody,
      jsonld: schema.collectionPage({
        name: "AI Agent Resource Formats",
        description: `Directory of native AI agent resource formats indexed in Aidentity.`,
        url: indexUrl,
        breadcrumbs: [
          { name: "Home", url: `${site}/` },
          { name: "Formats", url: indexUrl },
        ],
        items: formats.map((t) => ({ name: FORMAT_META[t].label, url: `${site}/formats/${FORMAT_META[t].slug}/` })),
      }),
    });

    for (const type of formats) {
      const meta = FORMAT_META[type];
      const allItems = catalog.entries.filter((e) => e.type === type);
      const hostedCount = allItems.filter((e) => e.distributable).length;
      const refCount = allItems.length - hostedCount;
      const licenses = [...new Set(allItems.map((e) => e.license).filter(Boolean))].slice(0, 6);
      const topSources = [...new Set(allItems.map((e) => e.source.repo).filter(Boolean))].slice(0, 6);
      const shown = allItems.slice(0, 48);
      const url = `${site}/formats/${meta.slug}/`;
      const mdUrl = `${site}/formats/${meta.slug}/format.md`;

      const body = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><a class="breadcrumb-link" href="../index.html">Formats</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">${esc(meta.short)}</span><p class="product-eyebrow">Format Hub · ${allItems.length} ${esc(meta.short)}</p><h1>${esc(meta.label)} for AI Agents.</h1><p class="product-lead"><strong>What are ${esc(meta.label)}?</strong> ${esc(meta.definition)}</p><div class="product-actions"><a class="btn btn-primary" href="../../library/index.html?type=${esc(type)}">Filter all ${allItems.length} in Library</a><a class="btn btn-secondary" href="../../agents/index.html">Choose Your Agent Client</a></div></div></section>
<section class="utility-section"><div class="wrap trust-content"><div class="table-scroll"><table class="table"><thead><tr><th>Dimension</th><th>Recorded Catalog Evidence</th></tr></thead><tbody><tr><td data-label="Dimension">Total indexed</td><td data-label="Recorded Catalog Evidence" class="mono">${allItems.length} entries (${hostedCount} hosted, ${refCount} upstream reference-only)</td></tr><tr><td data-label="Dimension">Typical destination</td><td data-label="Recorded Catalog Evidence">${esc(meta.where)}</td></tr><tr><td data-label="Dimension">Recorded licenses</td><td data-label="Recorded Catalog Evidence" class="mono">${esc(licenses.join(", ") || "See individual entries")}</td></tr><tr><td data-label="Dimension">Top upstream sources</td><td data-label="Recorded Catalog Evidence" class="mono">${esc(topSources.join(", "))}</td></tr></tbody></table></div><p class="section-note">Inspect the native file, license, and recorded scan status on each resource page. Read the <a href="format.md">Markdown list (format.md)</a>.</p></div></section>
<section class="utility-section"><div class="wrap"><h2>${allItems.length > shown.length ? `Featured ${shown.length} of ${allItems.length}` : `All ${allItems.length}`} ${esc(meta.short)}</h2><div class="shelf-grid">${shown.map((e) => resourceCard(e, "../../")).join("")}</div>${allItems.length > shown.length ? `<p style="margin-top:24px"><a class="btn btn-secondary" href="../../library/index.html?type=${esc(type)}">View all ${allItems.length} ${esc(meta.short.toLowerCase())} in the full library →</a></p>` : ""}</div></section>`;

      renderPage({
        file: `formats/${meta.slug}/index.html`,
        title: `${meta.label} for AI Agents (${allItems.length} Resources)`,
        description: `${meta.definition} Browse ${allItems.length} ${meta.short.toLowerCase()} (${hostedCount} hosted, ${refCount} reference-only) with licenses and provenance.`,
        depth: 2,
        page: "formats",
        canonical: url,
        body,
        markdownAlt: mdUrl,
        jsonld: schema.collectionPage({
          name: `${meta.label} for AI Agents`,
          description: meta.definition,
          url,
          breadcrumbs: [
            { name: "Home", url: `${site}/` },
            { name: "Formats", url: indexUrl },
            { name: meta.short, url },
          ],
          items: shown.map((e) => ({ name: displayName(e), url: entryCanonical(e) })),
        }),
      });

      write(
        `formats/${meta.slug}/format.md`,
        [
          "---",
          "type: FormatHub",
          `title: "${meta.label} for AI Agents"`,
          `resource: ${url}`,
          `timestamp: ${GENERATED}`,
          "---",
          "",
          `# ${meta.label}`,
          "",
          meta.definition,
          "",
          `- Total: ${allItems.length} (${hostedCount} hosted, ${refCount} upstream reference-only)`,
          `- Where it goes: ${meta.where}`,
          "",
          ...allItems.map((e) => `- [${displayName(e)}](${entryCanonical(e)}) (\`${e.id}\`, ${e.license}${e.distributable ? "" : ", reference-only"}): ${clean(e.description)}`),
          "",
        ].join("\n")
      );
    }
  }

  function buildTopicHubs() {
    const topics = getQualifyingTopics();
    const indexUrl = `${site}/topics/`;
    const cards = topics
      .map(
        ([slug, count]) => `<a class="collection-card" href="${slug}/index.html"><span class="collection-symbol" aria-hidden="true">◈</span><div><h3>${esc(slug.replace(/-/g, " "))}</h3><p>Curated AI agent skills, instructions, and tools categorized under ${esc(slug.replace(/-/g, " "))}.</p><span>${count} resources <span aria-hidden="true">↗</span></span></div></a>`
      )
      .join("");

    const indexBody = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">Topics</span><p class="product-eyebrow">${topics.length} Qualifying Topics · Minimum 5 Resources Per Hub</p><h1>Browse AI agent skills by topic.</h1><p class="product-lead">Each topic hub below contains at least five catalog resources with recorded source attribution, license terms, and native inspection links. Smaller categories remain searchable in the unified <a href="../library/index.html">library</a>.</p></div></section>
<section class="utility-section"><div class="wrap"><h2>All qualifying topic hubs</h2><div class="collections-grid">${cards}</div></div></section>`;

    renderPage({
      file: "topics/index.html",
      title: `AI Agent Resource Topics (${topics.length} Categories)`,
      description: `Browse ${topics.length} AI agent topic hubs including cloud, security, engineering, design, testing, finance, quant, SEO, and project management.`,
      depth: 1,
      page: "topics",
      canonical: indexUrl,
      body: indexBody,
      jsonld: schema.collectionPage({
        name: "AI Agent Resource Topics",
        description: `Qualifying topic hubs with 5 or more AI agent resources in Aidentity.`,
        url: indexUrl,
        breadcrumbs: [
          { name: "Home", url: `${site}/` },
          { name: "Topics", url: indexUrl },
        ],
        items: topics.map(([slug]) => ({ name: slug.replace(/-/g, " "), url: `${site}/topics/${slug}/` })),
      }),
    });

    for (const [slug, total] of topics) {
      const items = catalog.entries.filter((e) => e.category === slug);
      const hosted = items.filter((e) => e.distributable).length;
      const refOnly = items.length - hosted;
      const typeBreakdown = Object.entries(
        items.reduce((acc, e) => {
          acc[e.type] = (acc[e.type] || 0) + 1;
          return acc;
        }, {})
      )
        .map(([k, v]) => `${v} ${k}${v === 1 ? "" : "s"}`)
        .join(", ");
      const topRepos = [...new Set(items.map((e) => e.source.repo))].slice(0, 6);
      const licenses = [...new Set(items.map((e) => e.license).filter(Boolean))].slice(0, 5);
      const matchingCollections = collections.filter((c) => c.ids.some((id) => items.some((e) => e.id === id)));
      const siblingTopics = topics.filter(([other]) => other !== slug).slice(0, 6);
      const label = slug.replace(/-/g, " ");
      const labelCap = label.charAt(0).toUpperCase() + label.slice(1);
      const shown = items.slice(0, 48);
      const url = `${site}/topics/${slug}/`;

      const body = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><a class="breadcrumb-link" href="../index.html">Topics</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">${esc(labelCap)}</span><p class="product-eyebrow">Topic Hub · ${total} Resources</p><h1>${esc(labelCap)} Skills &amp; Resources for AI Agents.</h1><p class="product-lead"><strong>What is in the ${esc(label)} hub?</strong> Aidentity indexes ${total} ${esc(label)} resources (${hosted} hosted under open licenses, ${refOnly} upstream reference-only) covering ${esc(typeBreakdown)} from ${topRepos.length} repositories including ${esc(topRepos.slice(0, 3).join(", "))}.</p><div class="product-actions"><a class="btn btn-primary" href="../../library/index.html?category=${esc(slug)}">Filter ${total} in Library</a><a class="btn btn-secondary" href="../../setup/index.html">Preview Role Setup</a></div></div></section>
<section class="utility-section"><div class="wrap trust-content"><div class="table-scroll"><table class="table"><thead><tr><th>Metric</th><th>${esc(labelCap)} Catalog Summary</th></tr></thead><tbody><tr><td data-label="Metric">Resources</td><td data-label="Catalog Summary" class="mono">${total} total (${hosted} hosted, ${refOnly} reference-only)</td></tr><tr><td data-label="Metric">Formats</td><td data-label="Catalog Summary" class="mono">${esc(typeBreakdown)}</td></tr><tr><td data-label="Metric">Licenses</td><td data-label="Catalog Summary" class="mono">${esc(licenses.join(", "))}</td></tr><tr><td data-label="Metric">Upstream repos</td><td data-label="Catalog Summary" class="mono">${esc(topRepos.join(", "))}</td></tr></tbody></table></div>${matchingCollections.length ? `<p class="section-note">Related curated collections: ${matchingCollections.map((c) => `<a href="../../collections/${c.id}/index.html">${esc(c.name)}</a>`).join(" · ")}</p>` : ""}</div></section>
<section class="utility-section"><div class="wrap"><h2>${total > shown.length ? `Top ${shown.length} of ${total}` : `All ${total}`} ${esc(labelCap)} resources</h2><div class="shelf-grid">${shown.map((e) => resourceCard(e, "../../")).join("")}</div>${total > shown.length ? `<p style="margin-top:24px"><a class="btn btn-secondary" href="../../library/index.html?category=${esc(slug)}">View all ${total} ${esc(label)} resources →</a></p>` : ""}<p class="section-note" style="margin-top:24px">Explore other topics: ${siblingTopics.map(([s]) => `<a href="../${s}/index.html">${esc(s.replace(/-/g, " "))}</a>`).join(" · ")}</p></div></section>`;

      renderPage({
        file: `topics/${slug}/index.html`,
        title: `${labelCap} AI Agent Skills & Resources (${total} Entries)`,
        description: `Browse ${total} ${label} resources for Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and Copilot. ${hosted} hosted under open licenses with recorded provenance.`,
        depth: 2,
        page: "topics",
        canonical: url,
        body,
        jsonld: schema.collectionPage({
          name: `${labelCap} AI Agent Resources`,
          description: `${total} ${label} resources indexed in Aidentity.`,
          url,
          breadcrumbs: [
            { name: "Home", url: `${site}/` },
            { name: "Topics", url: indexUrl },
            { name: labelCap, url },
          ],
          items: shown.map((e) => ({ name: displayName(e), url: entryCanonical(e) })),
        }),
      });
    }
  }

  function buildSourceHubs() {
    const qualifying = getQualifyingSources();
    for (const [key, total] of qualifying) {
      const items = catalog.entries.filter((e) => e.source?.key === key);
      const src = sources[key] || items[0]?.source || {};
      const hosted = items.filter((e) => e.distributable).length;
      const refOnly = items.length - hosted;
      const verifiedEntry = verified.sources && verified.sources[key];
      const verifiedDate =
        verifiedEntry && verifiedEntry.checked_at && (!src.url || verifiedEntry.url === src.url)
          ? verifiedEntry.checked_at.slice(0, 10)
          : "Not recorded";
      const shown = items.slice(0, 48);
      const url = `${site}/sources/${key}/`;
      const repoLabel = src.repo || key;
      const authorLabel = src.author || repoLabel;

      const body = `<section class="utility-hero"><div class="wrap"><a class="breadcrumb-link" href="../../index.html">Home</a><span class="breadcrumb-divider" aria-hidden="true">/</span><a class="breadcrumb-link" href="../index.html">Sources</a><span class="breadcrumb-divider" aria-hidden="true">/</span><span class="breadcrumb-link">${esc(repoLabel)}</span><p class="product-eyebrow">Upstream Source Hub · ${total} Indexed Resources</p><h1>${esc(repoLabel)} AI Agent Resources.</h1><p class="product-lead"><strong>Provenance summary:</strong> Authored by ${esc(authorLabel)} under ${esc(src.license || "recorded upstream terms")}. Aidentity indexes ${total} resources from this repository (${hosted} mirrored under open license, ${refOnly} upstream reference-only). Last recorded source check: ${esc(verifiedDate)}.</p><div class="product-actions">${src.url ? `<a class="btn btn-primary" href="${esc(src.url)}" rel="noopener">View Upstream Repository ↗</a>` : ""}<a class="btn btn-secondary" href="../../library/index.html?source=${esc(key)}">Filter in Library</a></div></div></section>
<section class="utility-section"><div class="wrap"><h2>${total > shown.length ? `Top ${shown.length} of ${total}` : `All ${total}`} resources from ${esc(repoLabel)}</h2><div class="shelf-grid">${shown.map((e) => resourceCard(e, "../../")).join("")}</div>${total > shown.length ? `<p style="margin-top:24px"><a class="btn btn-secondary" href="../../library/index.html?source=${esc(key)}">View all ${total} entries from ${esc(repoLabel)} →</a></p>` : ""}</div></section>`;

      renderPage({
        file: `sources/${key}/index.html`,
        title: `${repoLabel} AI Agent Skills & Resources (${total} Entries)`,
        description: `Browse ${total} AI agent resources attributed to ${authorLabel} (${repoLabel}) with ${src.license || "recorded"} licensing and provenance metadata.`,
        depth: 2,
        page: "sources",
        canonical: url,
        body,
        jsonld: schema.collectionPage({
          name: `${repoLabel} AI Agent Resources`,
          description: `${total} resources from ${repoLabel} (${authorLabel}).`,
          url,
          breadcrumbs: [
            { name: "Home", url: `${site}/` },
            { name: "Sources", url: `${site}/sources/` },
            { name: repoLabel, url },
          ],
          items: shown.map((e) => ({ name: displayName(e), url: entryCanonical(e) })),
        }),
      });
    }
  }

  function getSitemapEntries() {
    const entries = [
      { loc: "/agents/", priority: "0.85", changefreq: "weekly" },
      ...CLIENTS.map((c) => ({ loc: `/agents/${c.slug}/`, priority: "0.8", changefreq: "weekly" })),
      { loc: "/formats/", priority: "0.85", changefreq: "weekly" },
      ...getQualifyingFormats().map((t) => ({ loc: `/formats/${FORMAT_META[t].slug}/`, priority: "0.75", changefreq: "weekly" })),
      { loc: "/topics/", priority: "0.85", changefreq: "weekly" },
      ...getQualifyingTopics().map(([slug]) => ({ loc: `/topics/${slug}/`, priority: "0.7", changefreq: "weekly" })),
      ...getQualifyingSources().map(([key]) => ({ loc: `/sources/${key}/`, priority: "0.65", changefreq: "monthly" })),
    ];
    return entries;
  }

  function getHubSummary() {
    return {
      clients: CLIENTS.map((c) => ({ slug: c.slug, label: c.label, dir: c.dir })),
      formats: getQualifyingFormats().map((t) => ({ type: t, slug: FORMAT_META[t].slug, label: FORMAT_META[t].label, count: catalog.by_type[t] || 0 })),
      topics: getQualifyingTopics().map(([slug, count]) => ({ slug, count })),
      sources: getQualifyingSources().map(([key, count]) => ({ key, count })),
    };
  }

  function buildAll() {
    buildClientHubs();
    buildFormatHubs();
    buildTopicHubs();
    buildSourceHubs();
  }

  return { buildAll, buildClientHubs, buildFormatHubs, buildTopicHubs, buildSourceHubs, getSitemapEntries, getHubSummary };
}

module.exports = createHubs;
