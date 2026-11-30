# Powers

A power is a named task guide composed from existing resource IDs, an ordered workflow, and acceptance checks. It provides instructions to review and use with your agent. It does not execute tasks, enable hooks, or install a new runtime.

Definitions live in `powers.json` and are shared by the website, CLI, MCP, and generated catalog. This first-party writing is licensed CC BY 4.0. Referenced resources retain their own licenses.

From the checkout:

```bash
node cli/index.js powers
node cli/index.js power fix-a-bug --json
```

Use a task guide with the project's own instructions and permissions. Acceptance checks describe the evidence to collect, not a guarantee of agent behavior.
