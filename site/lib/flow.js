/**
 * Site build entry point. The flow definition lives in cli/lib/flow.js so the
 * CLI and MCP server share one source, and so npm's files list ships it.
 */

module.exports = require("../../cli/lib/flow");
