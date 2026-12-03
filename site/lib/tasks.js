/**
 * Task-based directory layer.
 *
 * A visitor arrives with a job ("I need research skills"), not a skill id.
 * Each task page is generated from the same BM25 index the CLI uses, filtered
 * to hosted, graded skills, and rendered as a comparison table + FAQ. That
 * makes the pages deterministic, fresh, and extractable by AI answer engines.
 */

const { search } = require("../../cli/lib/search");
const REGISTRY = require("../../registry/skills.json");

const GRADE_RANK = { A: 0, B: 1, C: 2, D: 3, F: 4 };

/** Task order follows measured developer demand, not our catalog's shape. */
const TASKS = [
  {
    slug: "research",
    seeds: ["mattpocock/engineering/research", "marketingskills/customer-research", "marketingskills/competitor-profiling", "emmapbingham-agentic-newsroom/track-investigation", "emmapbingham-agentic-newsroom/fish-for-leads", "agentii-ai-agentii-investment-intelligence/full-equity-research"],
    name: "Research",
    query: "market customer research sources synthesis report",
    intent: "Find sources, compare them, and write up what matters.",
    icon: "⌕",
  },
  {
    slug: "debug",
    seeds: ["obra-superpowers/systematic-debugging", "mattpocock/engineering/diagnosing-bugs", "microsoft-azure/debugview", "addyosmani/debugging-and-error-recovery"],
    name: "Debugging",
    query: "debug diagnose bug root cause test failure",
    intent: "Reproduce a failure, trace the cause, verify the fix.",
    icon: "⌁",
  },
  {
    slug: "design",
    seeds: ["ui-ux-pro-max/ui-ux-pro-max", "ui-ux-pro-max/design-system", "tastemaker/tastemaker", "ui-ux-pro-max/banner-design", "addyosmani/frontend-ui-engineering"],
    name: "Interface design",
    query: "ui ux interface design visual layout",
    intent: "Design a screen that does not look generated.",
    icon: "◈",
  },
  {
    slug: "frontend",
    seeds: ["addyosmani/frontend-ui-engineering", "addyosmani/performance-optimization", "shadcn/shadcn", "expo/expo-ui", "microsoft-azure/frontend-design-review", "everything-claude-code/nextjs-turbopack"],
    name: "Frontend",
    query: "react frontend web performance components",
    intent: "Build and tune a web interface.",
    icon: "▤",
  },
  {
    slug: "video",
    seeds: ["haidrrrry-claude-remotion-skill/remotion-motion-graphics", "heygen-skills/heygen-video", "heygen-skills/heygen-avatar", "heygen-skills/heygen-translate", "marketingskills/video", "expo/expo-animation"],
    name: "Video & motion",
    query: "remotion video motion animation render",
    intent: "Create, caption, or render a video.",
    icon: "▷",
  },
  {
    slug: "browser",
    seeds: ["agent-browser/agent-browser", "addyosmani/browser-testing-with-devtools", "everything-claude-code/e2e-testing", "expo/eas-simulator"],
    name: "Browser automation",
    query: "browser automation playwright e2e testing",
    intent: "Drive a browser, test a flow, capture a screenshot.",
    icon: "◎",
  },
  {
    slug: "data",
    seeds: ["supabase/supabase-postgres-best-practices", "prisma-skills/prisma-orm-setup", "prisma-skills/prisma-postgres-setup", "prisma-skills/prisma-postgres-upgrade", "prisma-skills/prisma-driver-adapter-implementation"],
    name: "Data & databases",
    query: "postgres sql database schema migration",
    intent: "Design a schema, write a query, plan a migration.",
    icon: "▦",
  },
  {
    slug: "security",
    seeds: ["trailofbits/audit-context-building", "trailofbits/agentic-actions-auditor", "trailofbits/supply-chain-risk-auditor", "trailofbits/semgrep-rule-creator", "addyosmani/security-and-hardening"],
    name: "Security review",
    query: "security audit hardening review vulnerability",
    intent: "Audit a change before it ships.",
    icon: "⌘",
  },
  {
    slug: "writing",
    seeds: ["marketingskills/copy-editing", "marketingskills/content-strategy", "marketingskills/copywriting", "marketingskills/sales-enablement"],
    name: "Writing & content",
    query: "copywriting content editing docs writing",
    intent: "Draft, edit, or structure written work.",
    icon: "≋",
  },
  {
    slug: "devops",
    seeds: ["addyosmani/ci-cd-and-automation", "expo/eas-workflows", "expo/eas-hosting", "google-cloud/cloud/agent-platform-deploy", "addyosmani/shipping-and-launch"],
    name: "Deploy & CI",
    query: "deploy ci cd devops workflow release",
    intent: "Ship, verify, and keep a pipeline green.",
    icon: "↗",
  },
];

function fromRegistry(skill) {
  return {
    id: skill.id,
    name: skill.name,
    description: skill.description,
    grade: skill.quality ? skill.quality.grade : null,
    tokens: skill.tokens || 0,
    license: skill.source ? skill.source.license : "",
    source: skill.source ? skill.source.repo : "",
    distributable: Boolean(skill.distributable),
    install: skill.install || "",
  };
}

/**
 * Curated seeds first (an editor picked these for the task), then BM25 matches
 * sorted by grade and lowest context cost. Deterministic, and every entry is
 * hosted and graded so the install command always works.
 */
function matches(task, limit = 60) {
  const bm25 = search(task.query, 120).filter((result) => result.distributable && result.grade);
  const byId = new Map(bm25.map((result) => [result.id, result]));

  for (const id of task.seeds || []) {
    if (byId.has(id)) continue;
    const skill = REGISTRY.skills.find((entry) => entry.id === id);
    if (skill && skill.distributable && skill.quality) byId.set(id, fromRegistry(skill));
  }

  const byGrade = (a, b) =>
    (GRADE_RANK[a.grade] ?? 9) - (GRADE_RANK[b.grade] ?? 9) ||
    (a.tokens || 0) - (b.tokens || 0) ||
    a.id.localeCompare(b.id);

  const seedIds = new Set(task.seeds || []);
  const curated = (task.seeds || [])
    .map((id) => byId.get(id))
    .filter(Boolean)
    .sort(byGrade);
  const rest = [...byId.values()].filter((result) => !seedIds.has(result.id)).sort(byGrade);

  const all = [...curated, ...rest];
  return limit ? all.slice(0, limit) : all;
}

function picks(task, limit = 8) {
  return matches(task, 60).slice(0, limit);
}

function count(task) {
  return matches(task, 120).length;
}

/** A-grade picks, in page order. Falls back to the top of the table. */
function topGrades(skills, limit = 3) {
  const a = skills.filter((s) => s.grade === "A");
  return (a.length ? a : skills).slice(0, limit).map((s) => s.name).join(", ");
}

/** 40-60 word, self-contained answer block for AI extraction. */
function answer(task, skills) {
  const top = topGrades(skills);
  const a = skills.filter((s) => s.grade === "A").length;
  return (
    `Aidentity lists ${count(task)} hosted skills for ${task.name.toLowerCase()}, graded A-F on twelve ` +
    `structural signals. ${a} carry an A grade. Leading A-grade picks include ${top}. ` +
    `Each listing shows its grade, token cost, licence and one-command install. ` +
    `Curated picks come first, then skills are ordered by grade and lowest context cost, not install counts.`
  );
}

function faq(task, skills) {
  const names = topGrades(skills);
  return [
    {
      q: `What are the best ${task.name.toLowerCase()} skills?`,
      a: `For ${task.name.toLowerCase()}, start with ${names}. These are the highest-graded hosted skills for this task, all statically scanned. The table above compares grade, token cost, licence and install command so you can pick for your own context budget.`,
    },
    {
      q: `What are the best ${task.name.toLowerCase()} skills for Claude Code?`,
      a: `The A-grade picks above work in Claude Code and every other supported agent. Install with npx aidentity add <skill-id> --agent claude --dry-run to preview the files, then omit --dry-run. All picks are hosted, graded and carry a static scan record.`,
    },
    {
      q: `How do I install a ${task.name.toLowerCase()} skill?`,
      a: `Run npx aidentity add <skill-id> --agent claude --dry-run to preview the files, then omit --dry-run to install. The CLI supports Claude Code, Cursor, Codex, Gemini CLI, OpenCode and GitHub Copilot.`,
    },
    {
      q: "Are these skills safe to install?",
      a: "A passing static scan is evidence, not a guarantee. Each hosted skill has a SHA-256 digest and a static security scan record; read the SKILL.md before installing. Index-only entries are never presented as installable.",
    },
    {
      q: "How were these skills picked?",
      a: "An editor picked a small set of relevant skills for the task. Those come first, ordered by grade. The rest come from Aidentity's BM25 index over names, descriptions and categories, filtered to hosted, graded entries, then sorted by grade and lowest token cost. No install counts are used.",
    },
  ];
}

module.exports = { TASKS, matches, picks, count, answer, faq, topGrades, GRADE_RANK };
