// Canonical tool metadata shared by the MCP server and public manifests.
module.exports = (platforms = ["claude", "cursor", "codex", "gemini", "opencode", "copilot"]) => [
  {
    "name": "search_resources",
    "description": "Search the unified catalog of skills, instructions, agents, scripts, tools, and task guides. Read-only metadata.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string"
        },
        "type": {
          "type": "string"
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 100
        }
      }
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false
    }
  },
  {
    "name": "get_resource",
    "description": "Inspect an exact resource ID, source, license, and reference status. Does not install or execute it.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        }
      },
      "required": [
        "id"
      ]
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false
    }
  },
  {
    "name": "list_powers",
    "description": "List guided task workflows and acceptance checks composed from catalog resources.",
    "inputSchema": {
      "type": "object",
      "properties": {}
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false
    }
  },
  {
    "name": "get_power",
    "description": "Read a task guide, resource references, workflow, and acceptance checks. Does not run it.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        }
      },
      "required": [
        "id"
      ]
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false
    }
  },
  {
    "name": "requires_skill",
    "description": "Call before starting a task. Returns the minimal security-verified skill set that fits within a context token budget, with grades, match reasons, install status, and a single install command.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "task": {
          "type": "string",
          "description": "What you are about to do, e.g. 'write postgres migrations with RLS policies'"
        },
        "budget": {
          "type": "integer",
          "minimum": 1,
          "description": "Max total tokens across returned skills (default 6000)"
        },
        "agent": {
          "type": "string",
          "enum": platforms,
          "description": "Optional target agent to check install status and tailor the install command"
        },
        "min_grade": {
          "type": "string",
          "enum": [
            "A",
            "B",
            "C",
            "D",
            "F"
          ],
          "description": "Optional minimum quality grade (A-F)"
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 15,
          "description": "Max number of skills to select (default 5)"
        }
      },
      "required": [
        "task"
      ]
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false
    }
  },
  {
    "name": "attest",
    "description": "Prove what skills were loaded: returns quality grade, security verification status, SHA-256 hashes, skills.lock match, and local disk drift check for one skill, a hash, or the whole workspace.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "skill_id": {
          "type": "string",
          "description": "Optional skill id to attest. Omit to attest all installed/locked skills in the workspace."
        },
        "sha256": {
          "type": "string",
          "description": "Optional SHA-256 digest (raw hex or sha256:<hex>) to verify against the registry and local install."
        },
        "global": {
          "type": "boolean",
          "description": "Check global installs in the home directory instead of the current workspace"
        }
      }
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false
    }
  },
  {
    "name": "find_skills_for_task",
    "description": "Primary entry point. Given a description of what you are about to do, return the skills that apply, ranked, each with the reason it matched and its context cost in tokens. Call this before starting a task you do not have a skill for.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "task": {
          "type": "string",
          "description": "What you are about to do, in your own words, e.g. 'add postgres migrations to a node api'"
        },
        "limit": {
          "type": "number",
          "description": "Max results (default 6)"
        },
        "category": {
          "type": "string",
          "description": "Optional category filter, e.g. 'security'"
        },
        "distributable_only": {
          "type": "boolean",
          "description": "Only return skills that can be installed from the registry"
        }
      },
      "required": [
        "task"
      ]
    }
  },
  {
    "name": "search_skills",
    "description": "Keyword search over the index. Prefer find_skills_for_task for natural-language tasks.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "description": "Keywords, e.g. 'postgres migrations' or 'code review'"
        },
        "limit": {
          "type": "number",
          "description": "Max results (default 8)"
        },
        "category": {
          "type": "string"
        },
        "source": {
          "type": "string",
          "description": "Source key, e.g. 'mattpocock'"
        }
      },
      "required": [
        "query"
      ]
    }
  },
  {
    "name": "recommend",
    "description": "Recommend a curated bundle, specific skills, and the matching step of the idea-to-ship flow for a task, with the total context cost.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "task": {
          "type": "string"
        },
        "limit": {
          "type": "number"
        }
      },
      "required": [
        "task"
      ]
    }
  },
  {
    "name": "get_skill",
    "description": "Get one skill with metadata, security status, context cost, and its full SKILL.md instructions.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "Skill id, e.g. 'mattpocock/engineering/code-review'"
        }
      },
      "required": [
        "id"
      ]
    }
  },
  {
    "name": "list_bundles",
    "description": "List curated task-based install sets, with skill counts and total context cost.",
    "inputSchema": {
      "type": "object",
      "properties": {}
    }
  },
  {
    "name": "list_roles",
    "description": "List all job roles with their skills, rules, subagents, commands and hooks.",
    "inputSchema": {
      "type": "object",
      "properties": {}
    }
  },
  {
    "name": "setup_role",
    "description": "Build a role-based setup plan and prompt (Individual or Enterprise profile) and optionally install skills, rules, subagents, commands and hooks. Dry-run by default.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "role": {
          "type": "string",
          "description": "Role slug or alias, e.g. 'software-engineer', 'architect', 'designer'"
        },
        "profile": {
          "type": "string",
          "enum": [
            "individual",
            "enterprise"
          ],
          "description": "Default 'individual'"
        },
        "task": {
          "type": "string",
          "description": "Optional project requirement to tailor the skill set"
        },
        "platform": {
          "type": "string",
          "enum": platforms,
          "description": "Default 'claude'"
        },
        "global": {
          "type": "boolean",
          "description": "Install into the home directory instead of the project"
        },
        "dry_run": {
          "type": "boolean",
          "description": "Default true"
        }
      },
      "required": [
        "role"
      ]
    }
  },
  {
    "name": "verify_skill_security",
    "description": "Check the security verification report and SHA-256 digest for one skill or the whole registry.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "Optional skill id. Omit for the registry-wide summary."
        }
      }
    }
  },
  {
    "name": "install_skill",
    "description": "Install security-verified hosted skills into an agent's skills directory and record them in the project manifest. Dry-run by default; pass dry_run:false to write.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "Skill id, or several ids separated by commas"
        },
        "ids": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "Several skill ids at once"
        },
        "platform": {
          "type": "string",
          "enum": platforms
        },
        "global": {
          "type": "boolean",
          "description": "Install into the home directory instead of the project"
        },
        "dry_run": {
          "type": "boolean",
          "description": "Default true"
        }
      },
      "required": [
        "platform"
      ]
    }
  },
  {
    "name": "installed_skills",
    "description": "List what this project (or the home directory) already has installed, with integrity status and context cost.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "global": {
          "type": "boolean"
        }
      }
    }
  },
  {
    "name": "remove_skill",
    "description": "Remove an installed skill and update the manifest. Dry-run by default.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "platform": {
          "type": "string",
          "enum": platforms
        },
        "global": {
          "type": "boolean"
        },
        "dry_run": {
          "type": "boolean",
          "description": "Default true"
        }
      },
      "required": [
        "id"
      ]
    }
  },
  {
    "name": "doctor",
    "description": "Health check: detected agents, manifest state, content drift, untracked skill directories.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "global": {
          "type": "boolean"
        }
      }
    }
  }
];
