const { loadPowers } = require('../../cli/lib/powers');
const positioning = require('./positioning');

module.exports = function productPages(ctx) {
  const { ROOT, SITE, REPO, GENERATED, catalog, rolesData, layout, write, esc, schema } = ctx;
  const site = String(SITE).replace(/\/$/, '');
  const powers = loadPowers(ROOT).powers;
  const byId = new Map(catalog.entries.map(entry => [entry.id, entry]));
  const link = (entry, prefix = '') => `${prefix}${entry.type === 'skill' ? 'skills' : 'library'}/${entry.id}/index.html`;
  const copy = (text, label) => `<button type="button" class="copy-control" data-copy="${esc(text)}">${esc(label)}</button>`;
  const command = (text, label = 'Copy command') => `<div class="product-command"><pre><code>${esc(text)}</code></pre>${copy(text, label)}</div>`;

  function page(file, title, body, depth = 1, current = 'library', description = '', canonical = null, extra = {}) {
    write(file, layout({
      title,
      body,
      depth,
      page: current,
      description,
      canonical: canonical || `${site}/${file.replace(/index\.html$/, '')}`,
      ...extra,
    }));
  }

  function powerCard(power, prefix = '') {
    return `<a class="task-card card" href="${prefix}powers/${power.id}/index.html"><span class="task-icon" aria-hidden="true">↗</span><h3>${esc(power.name)}</h3><p>${esc(power.description)}</p><div class="task-workflow" data-ui="task-workflow" aria-label="Workflow steps">${power.workflow.map(step => `<span>${esc(step.title)}</span>`).join('')}</div><span class="task-foot">${power.resources.length} resources <span>View task guide →</span></span></a>`;
  }

  function taskPages() {
    const indexUrl = `${site}/powers/`;
    page('powers/index.html', 'Task guides', `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Powers / Guided workflows</p><h1>Choose the task.<br>Keep a clear finish.</h1><p class="product-lead"><strong>What is a power in Aidentity?</strong> A power is a guided workflow that connects existing catalog resources to a concrete engineering task with ordered steps and explicit acceptance checks. Read the guide and follow it with your agent.</p></div></section><section class="utility-section"><div class="wrap"><h2>Task guides</h2><div class="task-grid">${powers.map(power => powerCard(power, '../')).join('')}</div><p class="section-note">These guides provide instructions. They do not launch agents, install files, or certify outcomes.</p></div></section>`, 1, 'powers', 'Guided task workflows for debugging, code review, and project onboarding composed from Aidentity resources with explicit acceptance checks.', indexUrl, {
      jsonld: schema.collectionPage({
        name: 'Aidentity Guided Task Powers',
        description: 'Task guides for debugging, code review, and project onboarding with explicit acceptance checks.',
        url: indexUrl,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'Task Guides', url: indexUrl },
        ],
        items: powers.map(p => ({ name: p.name, url: `${site}/powers/${p.id}/` })),
      }),
    });

    for (const power of powers) {
      const powerUrl = `${site}/powers/${power.id}/`;
      const mdUrl = `${site}/powers/${power.id}/power.md`;
      const prompt = [`Use Aidentity's ${power.name} guided workflow for my task.`, 'Read and follow my project instructions and preserve existing edits.', ...power.resources.map(id => `Read ${site}/${byId.get(id).type === 'skill' ? `skills/${id}/SKILL.md` : `library/${id}/source.txt`}`), ...power.workflow.map(step => `${step.title}: ${step.instruction}`), 'Acceptance checks:', ...power.acceptance.map(item => `- ${item}`), 'Ask for the specific task or review boundary if it is missing. Do not claim checks or outcomes you did not observe.'].join('\n');

      write(`powers/${power.id}/power.md`, [
        '---',
        'type: TaskPower',
        `title: "${power.name}"`,
        `resource: ${powerUrl}`,
        `timestamp: ${GENERATED}`,
        '---',
        '',
        `# ${power.name}`,
        '',
        `${power.description} This guided workflow connects ${power.resources.length} Aidentity resources to explicit acceptance checks. It does not launch agents or install files automatically.`,
        '',
        '## Workflow Steps',
        '',
        ...power.workflow.map((step, i) => `${i + 1}. **${step.title}:** ${step.instruction}`),
        '',
        '## Acceptance Checks',
        '',
        ...power.acceptance.map(item => `- ${item}`),
        '',
        '## Included Resources',
        '',
        ...power.resources.map(id => {
          const entry = byId.get(id);
          return `- [${entry.name}](${site}/${entry.type === 'skill' ? 'skills' : 'library'}/${entry.id}/) (${entry.type}, ${entry.license})`;
        }),
        '',
      ].join('\n'));

      page(`powers/${power.id}/index.html`, power.name, `<section class="utility-hero"><div class="wrap"><a class="product-text-link" href="../index.html">← Task guides</a><p class="product-eyebrow">Power / Guided workflow</p><h1>${esc(power.name)}.</h1><p class="product-lead">${esc(power.description)}</p><div class="product-actions">${copy(prompt, 'Copy task prompt')}<a class="btn btn-secondary" href="../../setup/index.html">Preview a role setup</a></div></div></section><section class="utility-section"><div class="wrap task-detail-grid"><div><h2>The workflow</h2><ol class="workflow-list">${power.workflow.map(step => `<li><h3>${esc(step.title)}</h3><p>${esc(step.instruction)}</p></li>`).join('')}</ol>${power.id === 'fix-a-bug' ? `<div class="first-task-trial"><h2>Try a small example</h2><p>Inspect a numeric-total bug and its focused repair. This local fixture records a failing assertion before the change and two passing cases afterward.</p><p><a href="${REPO}/tree/main/examples/first-task">Read the example →</a></p>${command('node examples/first-task/run-trial.js', 'Copy trial command')}<p class="section-note">Run from a checkout. The fixture uses temporary files; it does not test your model or edit your project.</p></div>` : ''}<h2>What counts as finished</h2><ul class="acceptance-list">${power.acceptance.map(item => `<li>${esc(item)}</li>`).join('')}</ul><details class="task-prompt"><summary>Read the task prompt</summary><pre>${esc(prompt)}</pre></details><p class="section-note">Raw Markdown guide: <a href="power.md">${esc(power.id)}/power.md</a>.</p></div><aside><h2>The resources</h2>${power.resources.map(id => { const entry = byId.get(id); return `<a class="included-resource" href="../../${link(entry)}"><span class="resource-kind">${entry.type}</span><strong>${esc(entry.name)}</strong><span>${esc(entry.license)}</span></a>`; }).join('')}<p class="section-note">Use applicable project rules first. Resource instructions and agent permissions determine what happens next.</p></aside></div></section>`, 2, 'powers', `${power.description} Guided AI agent workflow with ${power.resources.length} resources and explicit acceptance checks.`, powerUrl, {
        ogType: 'article',
        markdownAlt: mdUrl,
        jsonld: schema.techArticle({
          headline: `${power.name}: Guided AI Agent Task Workflow`,
          description: power.description,
          url: powerUrl,
          breadcrumbs: [
            { name: 'Home', url: `${site}/` },
            { name: 'Task Guides', url: indexUrl },
            { name: power.name, url: powerUrl },
          ],
          keywords: ['AI agent workflow', 'task guide', power.id, ...power.resources],
          about: power.name,
        }),
      });
    }
  }

  function setup() {
    const initial = 'npx aidentity setup software-engineer --agent claude --profile individual --dry-run';
    const url = `${site}/setup/`;
    page('setup/index.html', 'Preview your agent setup', `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Local setup / Preview first</p><h1>A smaller setup.<br>A clear first step.</h1><p class="product-lead">Choose your agent and role. Run a local preview to see the proposed resources before applying changes.</p></div></section><section class="utility-section"><div class="wrap setup-product-grid"><div><h2>Choose your workspace</h2><div class="setup-fields"><label for="setup-agent">Your agent<select id="setup-agent"><option value="claude">Claude Code</option><option value="codex">Codex</option><option value="cursor">Cursor</option><option value="gemini">Gemini CLI</option><option value="opencode">OpenCode</option><option value="copilot">GitHub Copilot</option></select></label><label for="setup-role">Your role<select id="setup-role">${rolesData.roles.map(role => `<option value="${role.slug}" ${role.slug === 'software-engineer' ? 'selected' : ''}>${esc(role.name)}</option>`).join('')}</select></label><label for="setup-profile">Resource profile<select id="setup-profile"><option value="individual">Individual</option><option value="enterprise">Enterprise</option></select></label></div><p class="section-note">Profiles choose resource sets. The Enterprise profile is not a compliance certification.</p><h3>Run this from your project</h3><div id="setup-preview">${command(initial, 'Copy preview command')}</div><p class="setup-next">Read the preview. To apply, run the same command with <code>--dry-run</code> removed. Existing-file conflicts can prevent writes; inspect the results.</p><noscript><p>The command above previews the default software-engineer setup for Claude Code. Use the CLI help to choose other options.</p></noscript></div><aside class="setup-support"><h2>What the preview means</h2><dl><div><dt>Skills</dt><dd>File destinations are implemented for the six listed clients.</dd></div><div><dt>Rules, agents, and commands</dt><dd>Files can be copied by setup; native discovery and behavior vary by client.</dd></div><div><dt>Lifecycle hooks</dt><dd>Claude Code settings integration exists. Other clients need their own supported adapters.</dd></div><div><dt>Updates and restore</dt><dd>The CLI tracks skill installs and supports update/remove. Automatic rollback and recovery across resource formats remain planned.</dd></div></dl><a class="product-text-link" href="../powers/index.html">Choose a first task →</a><a class="product-text-link" href="../agents/index.html">Inspect client directories →</a></aside></div></section>`, 1, 'setup', 'Choose your coding agent and role, then copy a dry-run setup command. Review proposed resources and capability limits before applying changes.', url, {
      jsonld: schema.webPage({
        title: 'Preview your AI agent setup',
        description: 'Choose your coding agent and role, then copy a dry-run setup command.',
        url,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'Setup Preview', url },
        ],
      }),
    });
  }

  function trust() {
    const aboutUrl = `${site}/about/`;
    const enterpriseUrl = `${site}/enterprise/`;

    const aboutBody = `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">About Aidentity · Sources and evidence</p><h1>Read the checks.<br>Know their limits.</h1><p class="product-lead"><strong>What is Aidentity?</strong> ${positioning.LINE} A free, static open-source check on ${catalog.total} AI agent resources maintained by Akshat Naruka and contributors. Every hosted skill is graded on 12 structural signals, statically scanned, hashed, and measured for context cost.</p></div></section><section class="utility-section"><div class="wrap trust-content"><div class="trust-grid"><article id="seven-gates"><h2>Static checks</h2><p>The repository scanner looks for defined patterns (hidden Unicode, credential shapes, destructive commands, prompt injection, and remote script execution) and records SHA-256 digests. A passing report cannot guarantee runtime safety, model compliance, or the quality of a task result.</p><a href="../security.json">Read the scan report →</a></article><article id="licensing"><h2>Source and license</h2><p>Each catalog entry records its source and license. Code is MIT, registry metadata is CC0 1.0, and original documentation is CC BY 4.0. Restricted and unreviewed resources are reference-only and never mirrored. Corrected import attribution and upstream notices are recorded in source metadata.</p><a href="../sources/index.html">Inspect sources →</a> <a href="../not-hosted/index.html">See index-only entries →</a></article><article id="air-gapped"><h2>Local-first architecture</h2><p>The site is zero-dependency static HTML and JSON, and the CLI runs locally. Your chosen agent, upstream resource, or external MCP tool can make network requests according to its own configuration and permissions.</p></article><article id="maintainer"><h2>Open governance</h2><p>Every registry change runs through automated license, schema, and behavioral tests before publication. See <a href="${REPO}/blob/main/CONTRIBUTING.md">CONTRIBUTING.md</a> to propose a licensed skill or an index-only pointer.</p></article></div><h2 id="compliance">Current boundaries</h2><p>Recorded digests do not provide a managed lockfile or automatic update rollback. Hooks are client-specific. The current audit command reports registry scan evidence; it is not a complete audit of an installed project.</p><div class="product-actions"><a class="btn btn-primary" href="../setup/index.html">Preview a role setup</a><a class="btn btn-secondary" href="../enterprise/index.html">Read team adoption guide</a></div></div></section>`;

    const enterpriseBody = `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Team Adoption · Governance &amp; Operational Boundaries</p><h1>Adopt agent resources<br>with eyes open.</h1><p class="product-lead"><strong>How should engineering teams evaluate Aidentity?</strong> Review the upstream source, SPDX license, static scan output, and native client behavior in a disposable repository before rolling skills or hooks out to production teams. The Enterprise profile selects additional audit resources; it is not a security or compliance certification.</p></div></section><section class="utility-section"><div class="wrap trust-content"><h2 id="ciso-packet">Team evaluation checklist</h2><div class="table-scroll"><table class="table"><thead><tr><th>Review Area</th><th>What Aidentity Provides</th><th>What Your Team Must Verify</th></tr></thead><tbody><tr><td data-label="Review Area"><strong>License compliance</strong></td><td data-label="What Aidentity Provides">Automated allowlist gate (<code>scripts/check-licenses.js</code>) and <code>THIRD_PARTY_NOTICES.md</code>; index-only pointers for non-redistributable sources.</td><td data-label="What Your Team Must Verify">Confirm upstream license compatibility with your organization's legal policy before mirroring or copying.</td></tr><tr><td data-label="Review Area"><strong>Static scan evidence</strong></td><td data-label="What Aidentity Provides">Pattern scan findings and SHA-256 content hashes in <a href="../security.json">security.json</a>.</td><td data-label="What Your Team Must Verify">Inspect full <code>SKILL.md</code> and script source. Static scans do not prevent runtime prompt injection or unsafe tool calls.</td></tr><tr><td data-label="Review Area"><strong>Client parity</strong></td><td data-label="What Aidentity Provides">Skill directory mapping for Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and GitHub Copilot.</td><td data-label="What Your Team Must Verify">Lifecycle hook settings integration exists for Claude Code; verify native rule, subagent, and hook behavior per client.</td></tr><tr><td data-label="Review Area"><strong>Data handling</strong></td><td data-label="What Aidentity Provides">Static site and local CLI/MCP server with no telemetry service.</td><td data-label="What Your Team Must Verify">Your AI model provider, IDE, and external MCP servers enforce their own network and retention policies.</td></tr></tbody></table></div><h2 id="team-rollout">Recommended rollout sequence</h2><ol class="workflow-list"><li><h3>Preview with dry-run</h3><p>Run <code>npx aidentity setup software-engineer --profile enterprise --agent claude --dry-run</code> in a clean branch and inspect every proposed file path.</p></li><li><h3>Audit upstream provenance</h3><p>Check the <a href="../sources/index.html">sources manifest</a> and <a href="../security.json">security.json</a> for every included resource before committing instructions to your repository.</p></li><li><h3>Keep changes reviewable</h3><p>Commit selected skills and project rules through your normal pull-request process. Unified managed updates and automatic rollback across all formats remain planned.</p></li></ol><div class="product-actions"><a class="btn btn-primary" href="../playbooks/index.html">Inspect 21 role playbooks</a><a class="btn btn-secondary" href="../about/index.html">Read source &amp; check policy</a></div></div></section>`;

    page('about/index.html', 'About Aidentity: Sources, Licensing & Static Checks', aboutBody, 1, 'sources', 'Understand Aidentity provenance, MIT and CC0 licensing, static scan results, and explicit operational limits before installing agent resources.', aboutUrl, {
      jsonld: schema.webPage({
        title: 'About Aidentity: Sources, Licensing & Static Checks',
        description: 'Understand Aidentity provenance, open licenses, static scan results, and explicit operational limits.',
        url: aboutUrl,
        type: 'AboutPage',
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'About', url: aboutUrl },
        ],
      }),
    });

    page('enterprise/index.html', 'Team Adoption, Governance & Operational Boundaries', enterpriseBody, 1, 'sources', 'Engineering team evaluation checklist for adopting Aidentity skills, rules, and MCP tools: license provenance, static scan limits, and client parity.', enterpriseUrl, {
      ogType: 'article',
      jsonld: schema.techArticle({
        headline: 'Team Adoption, Governance & Operational Boundaries',
        description: 'Evaluation checklist and rollout sequence for teams adopting Aidentity resources across AI coding agents.',
        url: enterpriseUrl,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'Team Adoption', url: enterpriseUrl },
        ],
        keywords: ['enterprise AI agents', 'agent governance', 'skill security audit', 'SPDX license attribution'],
        about: 'Team adoption of AI agent resources',
      }),
    });
  }

  function agents() {
    const url = `${site}/for-agents/`;
    page('for-agents/index.html', 'Use Aidentity from Your AI Agent (CLI, MCP & JSON)', `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">CLI / MCP / JSON</p><h1>The same library,<br>inside your agent.</h1><p class="product-lead"><strong>How do AI agents query Aidentity?</strong> Connect the zero-dependency local stdio MCP server (<code>node cli/mcp.js</code>) or fetch static machine-readable endpoints including <code>llms.txt</code>, <code>llms-full.txt</code>, <code>catalog.json</code>, <code>search.json</code>, <code>powers.json</code>, and <code>openapi.json</code> without executing browser JavaScript.</p></div></section><section class="utility-section"><div class="wrap trust-content"><h2 id="mcp">Connect local MCP</h2><p>From a checkout, configure your client to launch <code>node /absolute/path/to/aidentity/cli/mcp.js</code> over stdio. The new tools are available after a release containing them is installed; the commands here use this checkout.</p>${command('node cli/mcp.js', 'Copy MCP command')}<h2>Read-only discovery tools</h2><dl class="tool-reference"><div><dt>search_resources</dt><dd>Search all catalog types. Optional type and limit filters.</dd></div><div><dt>get_resource</dt><dd>Read an exact resource ID and distribution metadata.</dd></div><div><dt>list_powers / get_power</dt><dd>Read guided workflows, resource references, and acceptance checks.</dd></div></dl><h2>Skill management tools</h2><p><code>find_skills_for_task</code> ranks skills for a natural-language task. <code>installed_skills</code> and <code>doctor</code> inspect local state; <code>remove_skill</code> previews removal unless explicitly applied.</p><p><code>search_skills</code>, <code>get_skill</code>, <code>recommend</code>, <code>list_bundles</code>, <code>list_roles</code>, and <code>verify_skill_security</code> remain available. <code>install_skill</code> and <code>setup_role</code> can write files when explicitly called with <code>dry_run: false</code>. Their default is a preview.</p><h2>Read public machine-readable metadata</h2><p>Start with <a href="../llms.txt">llms.txt</a> for a compact overview, or <a href="../llms-full.txt">llms-full.txt</a> for the full index. Use <a href="../catalog.json">catalog.json</a> for every resource type, <a href="../powers.json">powers.json</a> for guided workflows, <a href="../search.json">search.json</a> for compact skill search, <a href="../pricing.md">pricing.md</a> for cost and licensing, <a href="../openapi.json">openapi.json</a> for endpoint schemas, and <a href="../.well-known/ai-catalog.json">.well-known/ai-catalog.json</a> for discovery.</p><p><a class="product-text-link" href="../agents/index.html">See client-specific MCP &amp; directory hubs →</a></p></div></section>`, 1, 'agents', 'Connect Aidentity via local stdio MCP server or static JSON and llms.txt endpoints to search 640 AI agent resources with exact license provenance.', url, {
      ogType: 'article',
      jsonld: schema.techArticle({
        headline: 'Use Aidentity from Your AI Agent via CLI, MCP & Static JSON',
        description: 'Connect the local stdio MCP server or read public llms.txt, catalog.json, and OpenAPI endpoints.',
        url,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'For Agents', url },
        ],
        keywords: ['MCP server', 'llms.txt', 'AI agent API', 'catalog.json', 'stdio MCP'],
        about: 'Model Context Protocol and agent-readable catalog endpoints',
      }),
    });
  }

  function guides() {
    const url = `${site}/guides/`;
    page('guides/index.html', 'AI Agent Resource & Setup Guides', `<section class="utility-hero"><div class="wrap"><p class="product-eyebrow">Using Aidentity · Practical Reference</p><h1>Choose resources.<br>Review the setup.</h1><p class="product-lead"><strong>How do you configure an AI coding agent cleanly?</strong> Start with a concrete task, inspect native files and licenses before copying them, and preview every directory write with <code>--dry-run</code>.</p></div></section><section class="utility-section"><div class="wrap trust-content"><h2 id="agent-comparison">Where do agent skill files go across coding clients?</h2><p>The Aidentity CLI maps hosted skill folders to six client-specific directories: <code>.claude/skills</code> (Claude Code), <code>.cursor/skills</code> (Cursor), <code>.codex/skills</code> (Codex), <code>.gemini/skills</code> (Gemini CLI), <code>.opencode/skills</code> (OpenCode), and <code>.github/skills</code> (GitHub Copilot). File placement does not establish native feature parity for rules, subagents, slash commands, or hooks.</p><div class="table-scroll"><table class="table"><thead><tr><th>Coding Agent</th><th>Skill Folder</th><th>Primary Project File</th><th>Dedicated Hub</th></tr></thead><tbody><tr><td data-label="Coding Agent">Claude Code</td><td data-label="Skill Folder" class="mono">.claude/skills</td><td data-label="Primary Project File" class="mono">CLAUDE.md</td><td data-label="Dedicated Hub"><a href="../agents/claude-code/index.html">Claude Code hub →</a></td></tr><tr><td data-label="Coding Agent">Cursor</td><td data-label="Skill Folder" class="mono">.cursor/skills</td><td data-label="Primary Project File" class="mono">.cursor/rules / AGENTS.md</td><td data-label="Dedicated Hub"><a href="../agents/cursor/index.html">Cursor hub →</a></td></tr><tr><td data-label="Coding Agent">Codex</td><td data-label="Skill Folder" class="mono">.codex/skills</td><td data-label="Primary Project File" class="mono">AGENTS.md</td><td data-label="Dedicated Hub"><a href="../agents/codex/index.html">Codex hub →</a></td></tr><tr><td data-label="Coding Agent">OpenCode</td><td data-label="Skill Folder" class="mono">.opencode/skills</td><td data-label="Primary Project File" class="mono">AGENTS.md</td><td data-label="Dedicated Hub"><a href="../agents/opencode/index.html">OpenCode hub →</a></td></tr><tr><td data-label="Coding Agent">Gemini CLI</td><td data-label="Skill Folder" class="mono">.gemini/skills</td><td data-label="Primary Project File" class="mono">GEMINI.md / AGENTS.md</td><td data-label="Dedicated Hub"><a href="../agents/gemini-cli/index.html">Gemini CLI hub →</a></td></tr><tr><td data-label="Coding Agent">GitHub Copilot</td><td data-label="Skill Folder" class="mono">.github/skills</td><td data-label="Primary Project File" class="mono">.github/copilot-instructions.md</td><td data-label="Dedicated Hub"><a href="../agents/github-copilot/index.html">Copilot hub →</a></td></tr></tbody></table></div><a class="product-text-link" href="../setup/index.html">Preview a role setup →</a><h2 id="individual-vs-enterprise">How do Individual and Enterprise resource profiles differ?</h2><p>Individual selects a compact core set of role skills and essential safety hook scripts for solo work. Enterprise adds security auditing and hardening resources plus extra review hooks. Neither profile is a paid tier or an organizational compliance certification; inspect the dry-run preview before applying changes.</p><h2 id="security-standard">What do static scans and SHA-256 digests establish?</h2><p>The repository scanner inspects hosted skill files for hidden Unicode, credential patterns, destructive shell commands, prompt injection patterns, and remote script execution, publishing findings and SHA-256 content hashes in <a href="../security.json">security.json</a>. A passing static scan is recorded evidence, not a runtime safety or task-quality guarantee.</p><a class="product-text-link" href="../about/index.html">Read the evidence policy →</a><h2 id="ai-visibility-architecture">How do AI engines and agents read Aidentity?</h2><p>Aidentity renders full content in static HTML without requiring browser JavaScript and publishes machine-readable discovery files including <a href="../llms.txt">llms.txt</a>, <a href="../llms-full.txt">llms-full.txt</a>, <a href="../catalog.json">catalog.json</a>, <a href="../powers.json">powers.json</a>, <a href="../pricing.md">pricing.md</a>, <a href="../okf/index.md">okf/index.md</a>, and <a href="../openapi.json">openapi.json</a>. Index-only resources carry upstream URLs and are never presented as installable.</p><a class="product-text-link" href="../for-agents/index.html">Connect local CLI or MCP →</a><h2 id="self-improving-loop">How do you keep useful project context across sessions?</h2><p>The <a href="../library/memory/project-memory/index.html">project memory template</a> provides a plain Markdown file for confirmed architectural decisions, constraints, conventions, and open questions. Review every edit before committing it to project instructions. Aidentity does not run a background telemetry or automatic learning service.</p><h2>How do you try a complete guided workflow?</h2><p>Choose a <a href="../powers/index.html">task guide</a> for debugging, code review, or understanding a codebase. Each guide names the included resources, ordered steps, and acceptance checks. The <a href="${REPO}/tree/main/examples/first-task">small debugging fixture</a> records a failing assertion and focused repair locally; it is a scoped example, not a model benchmark.</p></div></section>`, 1, 'guides', 'Practical guides for AI agent skill directories, Individual vs Enterprise profiles, static scan evidence, project memory, and machine-readable discovery.', url, {
      ogType: 'article',
      jsonld: schema.techArticle({
        headline: 'AI Agent Resource & Setup Guides',
        description: 'Practical reference for coding agent directories, resource profiles, static security checks, and machine-readable discovery.',
        url,
        breadcrumbs: [
          { name: 'Home', url: `${site}/` },
          { name: 'Guides', url },
        ],
        keywords: ['SKILL.md', 'Claude Code skills', 'Cursor rules', 'Codex AGENTS.md', 'OpenCode skills', 'MCP setup'],
        about: 'Configuring AI coding agents with open resources',
      }),
    });
  }

  return { ...require('./discovery')(ctx), taskPages, setup, trust, agents, guides };
};
