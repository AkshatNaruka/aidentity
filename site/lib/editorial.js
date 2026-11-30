// Authored navigation and recommendations. Resource content stays in the catalog.
const collections = [
  { id: 'debugging', name: 'Fix a stubborn bug', topic: 'Debugging', symbol: '⌁', description: 'Reproduce the failure, trace the cause, and verify the repair.', ids: ['power/fix-a-bug', 'obra-superpowers/systematic-debugging', 'agent/debugger', 'mattpocock/engineering/tdd'], reason: 'Start with the task guide. Add deeper debugging instructions when the cause is unclear.' },
  { id: 'code-review', name: 'Get a second opinion', topic: 'Code review', symbol: '↔', description: 'Review a diff for correctness, project standards, and missing checks.', ids: ['power/review-a-change', 'mattpocock/engineering/code-review', 'agent/reviewer', 'addyosmani/security-and-hardening'], reason: 'Define the review boundary first. Use the security reference when the change touches a trust boundary.' },
  { id: 'project-context', name: 'Understand a codebase', topic: 'Project context', symbol: '⌘', description: 'Map an unfamiliar project and keep the decisions worth remembering.', ids: ['power/understand-a-project', 'memory/project-memory', 'agent/researcher', 'addyosmani/planning-and-task-breakdown'], reason: 'Read before editing. Record confirmed conventions and open questions in the project memory template.' },
  { id: 'interface-design', name: 'Build a better interface', topic: 'Interface design', symbol: '▧', description: 'Choose a direction, implement the interface, and review the result.', ids: ['agent/designer', 'addyosmani/frontend-ui-engineering', 'google-labs-stitch/design-md', 'anthropic-official/frontend-design'], reason: 'Use the designer role to establish intent, then read the engineering and design-system references. The official frontend skill is a source link only.' },
  { id: 'shipping', name: 'Take a project to launch', topic: 'Planning & launch', symbol: '↗', description: 'Break down the work, harden the result, and prepare a release.', ids: ['addyosmani/planning-and-task-breakdown', 'addyosmani/shipping-and-launch', 'agent/doc-writer', 'addyosmani/security-and-hardening'], reason: 'Plan the smallest useful release. Review the documentation and security requirements before launch.' },
  { id: 'research-writing', name: 'Research before you write', topic: 'Research & writing', symbol: '≋', description: 'Gather source evidence, understand the audience, and write from facts.', ids: ['mattpocock/engineering/research', 'marketingskills/customer-research', 'agent/researcher', 'agent/doc-writer'], reason: 'Keep findings linked to primary sources. Use customer research to investigate audience needs rather than inventing them.' },
];

const featured = [
  { id: 'obra-superpowers/systematic-debugging', title: 'Find the cause before the fix', note: 'For a failing test, crash, or regression that needs a method.' },
  { id: 'mattpocock/engineering/code-review', title: 'Review the change that matters', note: 'Give your agent a clear boundary for a second pass.' },
  { id: 'memory/project-memory', title: 'Keep your project context', note: 'A native Markdown file for decisions and known traps.' },
  { id: 'agent/designer', title: 'Set the interface direction', note: 'Work through the layout before writing components.' },
  { id: 'addyosmani/planning-and-task-breakdown', title: 'Turn a brief into smaller tasks', note: 'A planning reference before a substantial change.' },
  { id: 'mattpocock/engineering/research', title: 'Follow a claim to its source', note: 'Capture findings in a research note you can review.' },
];

function getRelated(entries, entry, limit = 3) {
  const peers = new Set(collections.filter(c => c.ids.includes(entry.id)).flatMap(c => c.ids));
  return entries.filter(other => other.id !== entry.id && other.status !== 'deprecated')
    .map(other => ({ entry: other, score: (peers.has(other.id) ? 10 : 0) + (other.category === entry.category ? 3 : 0) + (other.type === entry.type ? 1 : 0) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
    .slice(0, limit).map(item => item.entry);
}

function getUsage(entry) {
  if (!entry.distributable) return { title: 'Read at the source', action: 'Open the upstream resource and review its current terms and instructions.', destination: 'Upstream website', check: 'Confirm the source, license, and requirements before using it.' };
  const instructions = {
    skill: ['Preview the skill installation', 'Choose a client and copy the dry-run command. Run it from your project, then inspect the proposed files.', 'Your client’s skill directory', 'Remove --dry-run only after reviewing the preview. Follow your project instructions.'],
    agent: ['Give your agent a focused role', 'Read the role instructions, then adapt them to your task and your client’s supported agent format.', 'Your agent configuration or task conversation', 'Confirm the role matches the task and your client supports the configuration.'],
    memory: ['Keep a project memory file', 'Copy the template into your project and record confirmed decisions, constraints, and open questions.', 'A project Markdown file', 'Review the file before including it in your agent’s context.'],
    template: ['Adapt the project instructions', 'Read the native file and copy only the instructions that match your repository.', 'The corresponding instructions file in your project', 'Check every instruction against your actual code and workflow.'],
    prompt: ['Use the prompt in a conversation', 'Copy the native text, fill in the task context, and paste it into your agent conversation.', 'Your agent conversation', 'Review the proposed actions before the agent changes your project.'],
    rule: ['Add an applicable project rule', 'Read the rule and adapt it to your project’s conventions and your client’s rules format.', 'Your project’s rules or instructions file', 'Confirm it agrees with existing project instructions.'],
    script: ['Inspect the script before running', 'Read the full source, requirements, and commands before adapting or running it locally.', 'Your local project or terminal', 'Check paths, inputs, dependencies, and side effects before execution.'],
    hook: ['Review the hook integration', 'Inspect the hook source and configure only the events your agent client supports.', 'Your client’s hook configuration', 'Test it in a disposable project before enabling it in your workflow.'],
    command: ['Adapt the command instructions', 'Read the command and use your client’s documented format to add it to your project.', 'Your client’s command configuration', 'Review the command’s permissions, paths, and arguments.'],
    tool: ['Read the tool documentation', 'Open the upstream documentation for setup, requirements, and any provider costs.', 'The external tool', 'Confirm access, pricing, and compatibility with your own environment.'],
    power: ['Follow the task guide', 'Open the guide, choose the applicable resources, and work through its acceptance checks with your agent.', 'Your project and agent conversation', 'Report only the checks and results you actually observe.'],
    bundle: ['Inspect the included resources', 'Review the bundle’s resources individually and keep the ones your task needs.', 'Your local agent setup', 'Check each resource’s instructions, license, and client support.'],
  };
  const [title, action, destination, check] = instructions[entry.type] || instructions.template;
  return { title, action, destination, check };
}

module.exports = { collections, featured, getRelated, getUsage };
