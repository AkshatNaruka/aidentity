/**
 * The flow: idea to ship, in seven ordered steps.
 *
 * Shared by the static site and the CLI/MCP recommend output, so there is one
 * definition. Grade, token cost and licence are read from registry/skills.json,
 * so the flow cannot claim a grade the grader did not give and cannot drift
 * from the catalog.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const REGISTRY = JSON.parse(fs.readFileSync(path.join(ROOT, "registry", "skills.json"), "utf8"));

const FLOW = [
  {
    slug: "frame",
    name: "Frame the work",
    short: "Frame",
    intent: "Interview the idea until every assumption is a decision.",
    icon: "◈",
    skill: "mattpocock/productivity/grilling",
    entry: "mattpocock/productivity/grill-me",
    alternatives: [],
    why: "Most bad code starts as an unstated assumption. Grilling settles the whole frontier of decisions in rounds, before a spec exists.",
    acceptance: [
      "Every assumption is written down as a decision.",
      "You disagreed at least once; a session with no pushback settled nothing.",
      "The frontier is empty: no branch is left as an unstated assumption.",
    ],
    note: "grill-me is the stateless entry point. It grades F (39 tokens) because it delegates to grilling (C, 497 tokens); install both.",
    task: null,
  },
  {
    slug: "research",
    name: "Research the facts",
    short: "Research",
    intent: "Answer the open question from primary sources, in a cited file.",
    icon: "⌕",
    skill: "mattpocock/engineering/research",
    entry: null,
    alternatives: [],
    why: "Delegated reading keeps your context clean and leaves a document you can react to, hand to another agent, or throw away.",
    acceptance: [
      "Exactly one new Markdown file appears, with a link on every claim.",
      "Two links followed at random land on primary sources, not a blog's account.",
      "Exactly one background task started; a duplicate is the nesting bug.",
    ],
    note: "No same-job skill in the registry grades higher today. The honest limit: research files go stale, so keep them out of long-lived docs and re-run when the fact changes.",
    task: "research",
  },
  {
    slug: "spec",
    name: "Write the spec",
    short: "Spec",
    intent: "Turn the agreed conversation into a written spec with acceptance.",
    icon: "≋",
    skill: "mattpocock/engineering/to-spec",
    entry: null,
    alternatives: ["lukedj78-dev-flow/prd-to-tasks"],
    why: "A spec is the contract the rest of the flow reviews against. If it is not written down, review has nothing to check.",
    acceptance: [
      "The spec states the problem, non-goals, and acceptance checks.",
      "Every requirement is testable.",
      "The spec links the research file it relies on.",
    ],
    note: "to-spec grades D because it is short and delegates structure to context. prd-to-tasks grades A and produces an executable task list.",
    task: "writing",
  },
  {
    slug: "tickets",
    name: "Split into tickets",
    short: "Tickets",
    intent: "Cut the spec into small tickets an agent can finish alone.",
    icon: "▤",
    skill: "mattpocock/engineering/to-tickets",
    entry: null,
    alternatives: ["addyosmani/planning-and-task-breakdown", "lukedj78-dev-flow/prd-to-tasks"],
    why: "Small tickets keep each agent run reviewable and keep a failure local instead of spreading it across the change.",
    acceptance: [
      "Each ticket can be built and reviewed on its own.",
      "Each ticket names files and an acceptance check.",
      "No ticket hides a design decision that belongs in the spec.",
    ],
    note: "to-tickets grades D. The alternatives grade B and A and carry the same job for a larger effort.",
    task: null,
  },
  {
    slug: "implement",
    name: "Implement test-first",
    short: "Implement",
    intent: "Build each ticket with a failing test before the change.",
    icon: "⌁",
    skill: "mattpocock/engineering/tdd",
    entry: "mattpocock/engineering/implement",
    alternatives: ["addyosmani/incremental-implementation"],
    why: "Red-green-refactor is the only loop that proves the change does what the ticket says. A passing test you wrote after the code proves little.",
    acceptance: [
      "A test fails before the change and passes after it.",
      "The change is the smallest one that passes.",
      "Refactors happen with tests green.",
    ],
    note: "implement grades F (108 tokens) because it is a thin entry point around tdd. Incremental-implementation grades B for multi-ticket work.",
    task: null,
  },
  {
    slug: "review",
    name: "Review the diff",
    short: "Review",
    intent: "Check the change against the spec and your standards.",
    icon: "◎",
    skill: "mattpocock/engineering/code-review",
    entry: null,
    alternatives: ["addyosmani/code-review-and-quality", "obra-superpowers/receiving-code-review"],
    why: "Review is where the spec, the tests and the diff meet. It needs the spec, not just the patch.",
    acceptance: [
      "Each finding has a trigger, a location, and a consequence.",
      "Confirmed findings are separated from open questions.",
      "The review states which spec requirements it verified.",
    ],
    note: "code-review grades D. addyosmani's review skill grades B; receiving-code-review grades B for the reviewer's side.",
    task: null,
  },
  {
    slug: "retro",
    name: "Retro and hand off",
    short: "Retro",
    intent: "Turn the session into repo improvements and a clear handoff.",
    icon: "↺",
    skill: "mattpocock/in-progress/retro",
    entry: "mattpocock/productivity/handoff",
    alternatives: ["aidentity/agent-brain"],
    why: "A session that ends without a note repeats its mistakes. Retro names the repo changes; handoff lets the next agent continue.",
    acceptance: [
      "The retro names concrete repo improvements, not generalities.",
      "A handoff file lets another agent continue without asking.",
      "No assumption from the session is left unstated.",
    ],
    note: "retro and handoff are in progress and grade F. agent-brain grades A: it turns past sessions into reviewed improvements.",
    task: null,
  },
];

const FAQ = [
  {
    q: "What is Aidentity's flow?",
    a: "An ordered path from a rough idea to a reviewed change: frame, research, spec, tickets, implement, review, retro. Each step names a hosted, graded skill and, where one exists, a higher-graded alternative from another source.",
  },
  {
    q: "Is this the aihero.dev flow?",
    a: "It covers the same idea to ship spine. Aidentity adds a measured grade, token cost, licence and install command to each step, and does not hide a low grade: the canonical skill and the higher-graded alternative are shown side by side.",
  },
  {
    q: "Do the steps run automatically?",
    a: "No. Each step is a guide plus an install command you run yourself. Aidentity does not launch agents, install files, or certify outcomes.",
  },
];

const EXAMPLES = {
  frame: {
    title: "One question that settles a branch",
    before: [
      "ASSISTANT: I'll build a settings page with a sidebar, dark mode, and email notifications.",
      "USER: ok",
    ].join("\n"),
    after: [
      "ASSISTANT: Before I plan: (1) Does 'notifications' mean email, in-app, or both? (2) Is dark mode required or a stretch goal? (3) Can a user change settings twice a day?",
      "USER: both; stretch; yes.",
      "DECISION: settings = email + in-app, dark mode deferred, user-editable.",
    ].join("\n"),
    note: "The second session turns three assumptions into decisions before a spec exists.",
  },
  research: {
    title: "A research file that survives review",
    before: [
      "Research doc: 'JWT refresh is basically fine, everyone uses it.'",
      "Links: none.",
    ].join("\n"),
    after: [
      "## Does our token refresh survive clock skew?",
      "",
      "Claim: refresh fails if the server clock drifts more than 30 s [RFC 6749 section 5.1].",
      "Source: https://www.rfc-editor.org/rfc/rfc6749#section-5.1",
      "Open: test with a 45 s skew.",
    ].join("\n"),
    note: "One file, one claim per line, a link on each. No recursive subagents.",
  },
  spec: {
    title: "A spec review can check",
    before: ["## Settings", "Add a settings page. It should be good and fast."].join("\n"),
    after: [
      "## Settings",
      "Problem: users cannot turn off email digests.",
      "Non-goals: theme, profile photo.",
      "Acceptance:",
      "- Toggle persists after reload.",
      "- Digest send respects the flag within 1 minute.",
      "- No change for users who never opened settings.",
    ].join("\n"),
    note: "Every line is testable, so review has something to check.",
  },
  tickets: {
    title: "A ticket an agent can finish alone",
    before: ["TICKET: Build settings."].join("\n"),
    after: [
      "TICKET: Persist the digest flag",
      "Files: src/settings/store.ts, src/settings/Store.test.ts",
      "Do: add digestEmail: boolean, default true.",
      "Acceptance: store round-trips the flag; the test fails before the change.",
    ].join("\n"),
    note: "Small, file-scoped, with its own acceptance check.",
  },
  implement: {
    title: "The test comes first",
    before: ["// added feature", "export function toggleDigest(user, on) {", "  user.digestEmail = on;", "}"].join("\n"),
    after: [
      "// test first",
      "test('toggleDigest round-trips', () => {",
      "  const u = { digestEmail: true };",
      "  toggleDigest(u, false);",
      "  assert.equal(u.digestEmail, false);",
      "});",
      "// then the smallest change that passes",
    ].join("\n"),
    note: "A test written after the code proves the code runs, not that it does the job.",
  },
  review: {
    title: "A finding review can act on",
    before: ["Review: 'Looks fine, maybe add some tests.'"].join("\n"),
    after: [
      "FINDING: toggleDigest writes the user record without awaiting save(); a failure is silent.",
      "Location: src/settings/store.ts:42. Spec: acceptance check 1.",
      "Consequence: the flag appears on but is lost on reload.",
      "QUESTION: should save() be fire-and-forget for offline use?",
    ].join("\n"),
    note: "Trigger, location, consequence, and the spec line it breaks.",
  },
  retro: {
    title: "A retro that changes the repo",
    before: ["Retro: 'Good session. Communication was clear.'"].join("\n"),
    after: [
      "RETRO",
      "- The store test missed a save() failure; add a failing-save case to the shared test helper.",
      "- digestEmail defaults live in two files; move to one constant.",
      "HANDOFF: tickets 2-4 remain; see tickets.md.",
    ].join("\n"),
    note: "Concrete repo changes plus a handoff another agent can continue from.",
  },
};

const ALIASES = {
  frame: ["frame", "grill", "interview", "requirements", "scope", "assumptions"],
  research: ["research", "investigate", "sources", "docs", "fact", "facts"],
  spec: ["spec", "specification", "prd", "design", "plan", "document"],
  tickets: ["tickets", "ticket", "breakdown", "tasks", "backlog"],
  implement: ["implement", "implementation", "build", "code", "tdd", "test", "tests"],
  review: ["review", "diff", "pull-request", "pr", "code-review", "audit"],
  retro: ["retro", "retrospective", "handoff", "learn", "session"],
};

function findSkill(id) {
  return REGISTRY.skills.find((skill) => skill.id === id) || null;
}

function shape(skill) {
  if (!skill) return null;
  return {
    id: skill.id,
    name: skill.name,
    description: skill.description,
    grade: skill.quality ? skill.quality.grade : null,
    score: skill.quality ? skill.quality.score : null,
    tokens: skill.context ? skill.context.total_tokens : skill.tokens || 0,
    license: skill.source ? skill.source.license : "",
    source: skill.source ? skill.source.repo : "",
    distributable: Boolean(skill.distributable),
    install: skill.distributable ? `npx aidentity add ${skill.id}` : "",
  };
}

function resolveStep(step) {
  return {
    ...step,
    primary: shape(findSkill(step.skill)),
    entrySkill: step.entry ? shape(findSkill(step.entry)) : null,
    alternatives: (step.alternatives || []).map(findSkill).map(shape).filter(Boolean),
    example: EXAMPLES[step.slug] || null,
  };
}

function resolved() {
  return FLOW.map(resolveStep);
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * The flow steps that fit a free-text task. Used by `aidentity recommend` and
 * the MCP recommend tool so an agent sees the ordered path, not just a bundle.
 * Ordered by the flow sequence, at most `limit` (default 2).
 */
function matchFlow(text, limit = 2) {
  const tokens = new Set(tokenize(text));
  if (!tokens.size) return [];

  const hits = resolved().filter((step) => {
    const anchors = [step.slug, step.task].filter(Boolean).map((value) => String(value).toLowerCase());
    if (anchors.some((anchor) => tokens.has(anchor))) return true;
    const aliases = (ALIASES[step.slug] || []).map((value) => value.toLowerCase());
    if (aliases.some((alias) => tokens.has(alias))) return true;
    const words = tokenize(`${step.name} ${step.intent}`).filter((word) => word.length > 3);
    return words.filter((word) => tokens.has(word)).length >= 2;
  });

  return hits.slice(0, limit);
}

module.exports = { FLOW, FAQ, EXAMPLES, findSkill, shape, resolveStep, resolved, matchFlow };
