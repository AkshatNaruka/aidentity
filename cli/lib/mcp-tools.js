module.exports = (platforms = ["claude", "cursor", "codex", "gemini", "opencode", "copilot"]) => [
  {
    name: "search_resources",
    description: "Search the unified catalog of skills, instructions, agents, scripts, tools, and task guides. Read-only metadata.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, type: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 100 } } },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  {
    name: "get_resource", description: "Inspect an exact resource ID, source, license, and reference status. Does not install or execute it.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  {
    name: "list_powers", description: "List guided task workflows and acceptance checks composed from catalog resources.",
    inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true, destructiveHint: false },
  },
  {
    name: "get_power", description: "Read a task guide, resource references, workflow, and acceptance checks. Does not run it.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  {
    name: "search_skills",
    description: "Search the Aidentity index of AI agent skills by task, technology or keyword.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What you need, e.g. 'postgres migrations' or 'code review'" },
        limit: { type: "number", description: "Max results (default 8)" },
      },
      required: ["query"],
    },
  },
  {
    name: "recommend",
    description: "Recommend a bundle and specific skills for a task.",
    inputSchema: {
      type: "object",
      properties: {
        task: { type: "string" },
        limit: { type: "number" },
      },
      required: ["task"],
    },
  },
  {
    name: "get_skill",
    description: "Get one skill with metadata, security status, and its full SKILL.md instructions.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Skill id, e.g. mattpocock/engineering/code-review" } },
      required: ["id"],
    },
  },
  {
    name: "list_bundles",
    description: "List task-based install sets.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_roles",
    description: "List available job roles with their skills, rules, subagents, commands, and hooks.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "setup_role",
    description:
      "Generate a role-based setup plan and prompt (Individual or Enterprise profile), and optionally install skills, rules, subagents, commands, and hooks. Dry-run by default.",
    inputSchema: {
      type: "object",
      properties: {
        role: { type: "string", description: "Role slug or alias, e.g. 'software-engineer', 'architect', 'product-manager', 'designer'" },
        profile: { type: "string", enum: ["individual", "enterprise"], description: "Default 'individual'" },
        task: { type: "string", description: "Optional specific project requirement to tailor skills" },
        platform: { type: "string", enum: platforms, description: "Default 'claude'" },
        global: { type: "boolean", description: "Install into home directory instead of project" },
        dry_run: { type: "boolean", description: "Default true" },
      },
      required: ["role"],
    },
  },
  {
    name: "verify_skill_security",
    description:
      "Check the security verification report and SHA-256 digest for a specific skill or the entire registry.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional skill id. Omit for registry-wide security summary." },
      },
    },
  },
  {
    name: "install_skill",
    description:
      "Install a hosted skill with a recorded static scan into an agent's skills directory. Dry-run by default; pass dry_run:false to write.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        platform: { type: "string", enum: platforms },
        global: { type: "boolean", description: "Install into the home directory instead of the project" },
        dry_run: { type: "boolean", description: "Default true" },
      },
      required: ["id", "platform"],
    },
  },
];
