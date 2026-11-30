#!/bin/bash
# Resolve a Node.js binary without trusting PATH, then start the Aidentity MCP
# launcher. GUI-launched clients often inherit PATH=/usr/bin:/bin, where no
# version-managed Node exists; this checks the usual install locations first.
#
# stdout is reserved for JSON-RPC. Only fatal errors go to stderr.

set -u

SELF="$(cd "$(dirname "$0")" && pwd)"
LOG="${HOME:-/tmp}/.aidentity/logs/mcp.log"

# The launcher core sits next to this script in a checkout, and one level up in
# ~/.aidentity (bin/ next to lib/). Accept either layout.
if [ -n "${AIDENTITY_LAUNCHER:-}" ]; then
  LAUNCHER="$AIDENTITY_LAUNCHER"
elif [ -f "$SELF/mcp-launcher.cjs" ]; then
  LAUNCHER="$SELF/mcp-launcher.cjs"
elif [ -f "$SELF/../lib/mcp-launcher.cjs" ]; then
  LAUNCHER="$SELF/../lib/mcp-launcher.cjs"
else
  LAUNCHER="$SELF/mcp-launcher.cjs"
fi

node_candidates=(
  "${AIDENTITY_NODE:-}"
  /opt/homebrew/bin/node
  "${HOME:-}/.local/bin/node"
  "${HOME:-}/.hermes/node/bin/node"
  /usr/local/bin/node
  "${HOME:-}/.volta/bin/node"
  "${HOME:-}/.nvm/current/bin/node"
  /usr/bin/node
)

for candidate in "${node_candidates[@]}"; do
  [ -n "$candidate" ] || continue
  if [ -x "$candidate" ]; then
    exec "$candidate" "$LAUNCHER" "$@"
  fi
done

if command -v node >/dev/null 2>&1; then
  exec node "$LAUNCHER" "$@"
fi

message="aidentity-mcp: no Node.js binary found (checked \$AIDENTITY_NODE, /opt/homebrew, ~/.local, ~/.hermes, /usr/local, volta, nvm, /usr/bin)"
printf '%s\n' "$message" >&2
mkdir -p "$(dirname "$LOG")" 2>/dev/null
printf '[%s] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$message" >> "$LOG" 2>/dev/null
exit 127
