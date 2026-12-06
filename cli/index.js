#!/usr/bin/env node

/**
 * aidentity — find and install AI agent skills from a verified directory.
 *
 *   aidentity list [--category <name>] [--source <key>]
 *   aidentity search <query>
 *   aidentity resources [query] [--type <type>] [--json]
 *   aidentity resource <id> [--json]
 *   aidentity recommend "<task>"
 *   aidentity setup [role] [--profile individual|enterprise] [--agent claude|cursor|codex|gemini|opencode|copilot] [--prompt] [--dry-run] [--global]
 *   aidentity audit [--id <skill-id>] [--json]
 *   aidentity info <id> [--json]
 *   aidentity check <path|id> [--json] [--markdown] [--svg]
 *   aidentity add <id...> [--agent <name>] [--global] [--force] [--dry-run]
 *   aidentity installed [--global] [--json]
 *   aidentity remove <id> [--agent <name>] [--global]
 *   aidentity update [<id...>] [--global] [--dry-run]
 *   aidentity doctor [--global] [--json]
 *   aidentity ci [--budget <tokens>] [--min-grade <A-F>] [--strict] [--json]
 *   aidentity sync [--update] [--dry-run] [--json]
 *   aidentity lock [--budget <tokens>] [--min-grade <A-F>]
 *   aidentity app [--port <n>] [--no-open]
 *
 * Reads registry/skills.json and registry/security.json from the package.
 * Every install is recorded in .aidentity/installed.json.
 */

const fs = require("fs");
const path = require("path");
const { recommend, search, searchReport, suggest, registry: REGISTRY } = require("./lib/search");
const { AGENT_TARGETS, detectAgent } = require("./lib/agents");
const {
  rolesData,
  securityData,
  findRole,
  getSecurityRecord,
  buildRolePlan,
  generateSetupPrompt,
  executeSetup,
} = require("./lib/setup");
const {
  installSkills,
  removeSkill,
  listInstalled,
  updateSkills,
  doctor,
  contentHash,
  manifestPath,
  sourceDirFor,
  adoptLock,
  syncFromLock,
} = require("./lib/installed");
const lockfile = require("./lib/lock");

const ROOT = path.join(__dirname, "..");

const AGENTS = Object.fromEntries(
  Object.entries(AGENT_TARGETS).map(([key, target]) => [key, { dir: target.skillsDir, label: target.label }])
);

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const dim = (value) => (color ? `\x1b[2m${value}\x1b[0m` : String(value));
const bold = (value) => (color ? `\x1b[1m${value}\x1b[0m` : String(value));
const red = (value) => (color ? `\x1b[31m${value}\x1b[0m` : String(value));
const green = (value) => (color ? `\x1b[32m${value}\x1b[0m` : String(value));
const yellow = (value) => (color ? `\x1b[33m${value}\x1b[0m` : String(value));
const gradeColor = (grade) =>
  grade === "A" || grade === "B" ? green(grade) : grade === "C" || grade === "D" ? yellow(grade) : red(grade);

function fail(message, code = 1) {
  console.error(red("error ") + message);
  process.exit(code);
}

function json(value) {
  console.log(JSON.stringify(value, null, 2));
}

const BOOLEAN_FLAGS = new Set([
  "global", "dry-run", "help", "json", "distributable", "prompt", "list", "force", "no-open", "verbose", "web", "markdown", "strict", "update", "install", "no-baseline",
  "svg",
]);

function args(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (BOOLEAN_FLAGS.has(key) || !next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positional.push(token);
    }
  }
  return { positional, flags };
}

function resolve(id) {
  const exact = REGISTRY.skills.find((skill) => skill.id === id);
  if (exact) return exact;
  const partial = REGISTRY.skills.filter((skill) => skill.id.endsWith(`/${id}`) || skill.name === id);
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) {
    fail(`"${id}" matches ${partial.length} skills. Be more specific:\n  ${partial.map((s) => s.id).join("\n  ")}`);
  }
  const near = suggest(id, 5);
  fail(
    `No skill with id "${id}".` +
      (near.length ? `\n  Did you mean: ${near.map((s) => s.id).join(", ")}` : "") +
      `\n  Try: aidentity search "${id}"`
  );
}

function printSkill(skill) {
  const sec = getSecurityRecord(skill.id);
  console.log(`${bold(skill.name)}  ${dim(skill.id)}`);
  console.log(`  ${skill.description}`);
  console.log(
    `  ${dim("source:")} ${skill.source.repo}  ${dim("license:")} ${skill.source.license}  ${dim("status:")} ${skill.status}`
  );
  console.log(
    `  ${dim("security:")} ${sec.verified ? green(sec.status) : red(sec.status)} (${sec.files_scanned} files${sec.sha256 ? ` · sha256:${sec.sha256.slice(0, 16)}` : ""})`
  );
  if (skill.quality) {
    console.log(
      `  ${dim("quality:")}  ${gradeColor(skill.quality.grade)} ${dim(`${skill.quality.score}/12`)}` +
        (skill.quality.missing && skill.quality.missing.length
          ? `\n  ${dim("missing:")}  ${dim(skill.quality.missing.join(", "))}`
          : "")
    );
  }
  if (skill.context) {
    console.log(
      `  ${dim("context:")}  ${skill.context.always_tokens} always + ${skill.context.body_tokens} on use = ${bold(
        `~${skill.context.total_tokens} tokens`
      )}`
    );
  } else if (skill.tokens) {
    console.log(`  ${dim("context:")}  ~${skill.tokens} tokens`);
  }
  console.log(`  ${dim("install:")} ${skill.install || "not hosted — " + (skill.upstream ? skill.upstream.url : skill.source.url)}`);
}

function printSearchResult(result) {
  const grade = result.grade ? ` ${gradeColor(result.grade)}` : "";
  console.log(`${result.name.padEnd(38)}${grade} ${dim(result.id)}`);
  console.log(`  ${dim(result.description.slice(0, 120))}`);
  if (result.why) console.log(`  ${dim(`matched: ${result.why}`)}`);
  if (result.tokens) console.log(`  ${dim(`~${result.tokens} tokens · ${result.license}`)}`);
}

function resolveAgent(flags, { required = true } = {}) {
  const key = flags.agent || detectAgent();
  if (!key) {
    if (!required) return null;
    fail(`could not detect an agent in ${process.cwd()}.\n  pass one with --agent: ${Object.keys(AGENTS).join(" | ")}`);
  }
  if (!AGENTS[key]) fail(`unknown agent "${key}". Options: ${Object.keys(AGENTS).join(" | ")}`);
  return key;
}

const { positional, flags } = args(process.argv.slice(2));
const [command, value] = positional;

switch (command) {
  case "powers": {
    const data = require("./lib/powers").loadPowers();
    if (flags.json) console.log(JSON.stringify(data, null, 2));
    else for (const power of data.powers) console.log(`${bold(power.name)}  ${dim(power.id)}\n  ${power.description}`);
    break;
  }
  case "power": {
    try {
      const power = require("./lib/powers").getPower(value);
      if (flags.json) console.log(JSON.stringify(power, null, 2));
      else {
        console.log(`${bold(power.name)}\n${power.description}\n\nGuided workflow; no files have been installed or executed.`);
        for (const step of power.workflow) console.log(`\n${bold(step.title)}\n  ${step.instruction}`);
        console.log(`\nAcceptance checks\n${power.acceptance.map((item) => `  - ${item}`).join("\n")}`);
      }
    } catch (error) { fail(error.message); }
    break;
  }
  case "resources": {
    const { searchResources } = require("./lib/resources");
    const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/catalog.json"), "utf8"));
    const query = positional.slice(1).join(" ");
    try {
      const entries = searchResources(catalog.entries, { query, type: flags.type ?? null });
      if (flags.json) {
        console.log(JSON.stringify({ query, type: flags.type || null, total: entries.length, entries }, null, 2));
      } else {
        console.log(dim(`${entries.length} resources${flags.type ? ` · type: ${flags.type}` : ""}`));
        for (const entry of entries.slice(0, 20)) {
          console.log(`${bold(entry.name)}  ${dim(`[${entry.type}] ${entry.id}`)}`);
          console.log(`  ${dim(entry.description.slice(0, 160))}`);
        }
        if (!entries.length) console.log("Try fewer words or another --type.");
        if (entries.length > 20) console.log(dim(`Showing 20 of ${entries.length}. Use --json for every match.`));
        if (entries.length) console.log(dim("Inspect a result: aidentity resource <exact-id>"));
      }
    } catch (error) {
      fail(error.message);
    }
    break;
  }

  case "resource": {
    if (!value || positional.length !== 2) fail("usage: aidentity resource <exact-id> [--json]");
    const { findResource } = require("./lib/resources");
    const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "registry/catalog.json"), "utf8"));
    try {
      const entry = findResource(catalog.entries, value);
      if (flags.json) {
        console.log(JSON.stringify(entry, null, 2));
      } else {
        console.log(`${bold(entry.name)}  ${dim(`[${entry.type}] ${entry.id}`)}`);
        console.log(`  ${entry.description}`);
        console.log(`  source: ${entry.source.repo} · license: ${entry.license} · status: ${entry.status}`);
        console.log(`  ${entry.distributable ? `reference: ${entry.path}` : `index only: ${entry.upstream.url}`}`);
        if (entry.install) console.log(`  install reference: ${entry.install}`);
        else console.log("  No generic install command. Read the resource's instructions before use.");
        if (entry.resources) console.log(`  resources:\n    ${entry.resources.join("\n    ")}`);
      }
    } catch (error) {
      fail(error.message);
    }
    break;
  }

  case "list": {
    if (flags.installed) {
      // Handled below by "installed"; kept here so `list --installed` works.
      command_installed();
      break;
    }
    let list = REGISTRY.skills;
    if (flags.category) list = list.filter((skill) => skill.category === flags.category);
    if (flags.source) list = list.filter((skill) => skill.source.key === flags.source);
    if (flags.distributable) list = list.filter((skill) => skill.distributable);
    if (flags.json) {
      json(list.map(({ id, name, category, tags, status, source }) => ({ id, name, category, tags, status, license: source.license })));
      break;
    }
    console.log(dim(`${list.length} skills`));
    for (const skill of list) {
      console.log(`${skill.name.padEnd(38)} ${dim(skill.id)}`);
    }
    break;
  }

  case "search": {
    if (!value) fail('usage: aidentity search <query> [--category <c>] [--limit <n>] [--json]');
    const query = positional.slice(1).join(" ");
    const report = searchReport(query, {
      limit: Number(flags.limit) || 10,
      category: flags.category,
      source: flags.source,
      license: flags.license,
      distributable: Boolean(flags.distributable),
    });
    if (flags.json) {
      json({ query, count: report.count, exact: report.exact, uncovered: report.uncovered, missing: report.missing, gap: report.gap, results: report.results, suggestions: report.suggestions });
      break;
    }
    if (!report.results.length) {
      const near = suggest(query);
      console.log(`nothing matches "${query}"`);
      if (near.length) {
        console.log(dim("\ndid you mean:"));
        for (const entry of near) console.log(`  ${entry.name.padEnd(38)} ${dim(entry.id)}`);
      }
      if (report.uncovered.length) console.log(dim(`\nno skill mentions: ${report.uncovered.join(", ")}`));
      break;
    }
    if (!report.exact) {
      const gap = report.gap || "the exact phrase";
      console.log(dim(`No skill matches ${gap} yet. Showing the closest related skills.`));
      console.log(dim("Submit one: https://github.com/AkshatNaruka/aidentity/issues/new?template=submit-a-skill.yml"));
      console.log("");
    }
    for (const result of report.results) printSearchResult(result);
    break;
  }

  case "recommend": {
    if (!value) fail('usage: aidentity recommend "<task>" [--json]');
    const task = positional.slice(1).join(" ");
    const result = recommend(task, Number(flags.limit) || 6);
    if (flags.json) {
      json(result);
      break;
    }
    if (result.bundle) {
      console.log(bold(`bundle: ${result.bundle.name}`) + `  ${dim(result.bundle.slug)}`);
      console.log(`  ${result.bundle.description}`);
      if (result.bundle.tokens) console.log(`  ${dim(`~${result.bundle.tokens} tokens installed`)}`);
      console.log(`  ${dim("install:")} ${result.install_bundle}`);
      console.log("");
    }
    if (result.from_bundle.length) {
      console.log(dim("from the bundle:"));
      for (const skill of result.from_bundle) {
        console.log(`${skill.name.padEnd(38)} ${dim(skill.id)}`);
      }
      console.log("");
    }
    if (result.flow && result.flow.length) {
      console.log(dim("the flow:"));
      for (const step of result.flow) {
        const primary = step.skill;
        console.log(`  ${bold(step.name)}${primary ? `  ${primary.grade} · ${primary.tokens} tok` : ""}`);
        if (primary && primary.install) console.log(`    ${dim(primary.install)}`);
        const alt = step.alternatives[0];
        if (alt) console.log(`    ${dim(`higher: ${alt.name} (${alt.grade}, ${alt.tokens} tok)`)}`);
        console.log(`    ${dim(step.url)}`);
      }
      console.log("");
    }
    if (!result.skills.length) {
      console.log(`No direct matches for "${task}".`);
      if (result.suggestions.length) {
        console.log(dim("Closest entries:"));
        for (const entry of result.suggestions) console.log(`  ${entry.name.padEnd(38)} ${dim(entry.id)}`);
      }
      break;
    }
    if (!result.exact) {
      const gap = result.gap || "the exact phrase";
      console.log(dim(`No skill matches ${gap} yet. Closest related below.`));
      console.log(dim("Submit one: https://github.com/AkshatNaruka/aidentity/issues/new?template=submit-a-skill.yml"));
      console.log("");
    }
    for (const skill of result.skills) printSearchResult(skill);
    break;
  }

  case "flow": {
    const { resolved } = require("./lib/flow");
    const steps = resolved();
    if (flags.json) {
      json({ name: "The flow: idea to ship", steps });
      break;
    }
    console.log(bold(`The flow: idea to ship, in ${steps.length} steps`));
    steps.forEach((step, i) => {
      const primary = step.primary;
      const alt = step.alternatives[0];
      console.log("");
      console.log(`${String(i + 1).padStart(2, "0")}  ${bold(step.name)}`);
      console.log(`    ${step.intent}`);
      if (primary) console.log(`    ${dim("canonical:")} ${primary.name} ${primary.grade} · ${primary.tokens} tok · ${primary.install}`);
      if (alt) console.log(`    ${dim("higher:")}    ${alt.name} ${alt.grade} · ${alt.tokens} tok`);
      if (step.task) console.log(`    ${dim("task path:")} https://akshatnaruka.github.io/aidentity/tasks/${step.task}/`);
      console.log(`    ${dim("guide:")}     https://akshatnaruka.github.io/aidentity/flow/${step.slug}/`);
    });
    console.log("");
    console.log(dim("JSON: aidentity flow --json · MCP: aidentity mcp (tool: recommend)"));
    break;
  }

  case "roles": {
    if (flags.json) {
      json(rolesData.roles.map(({ slug, name, description, skills, rules, agents }) => ({
        slug, name, description, skills: skills.length, rules: rules.length, agents: agents.length,
      })));
      break;
    }
    console.log(dim(`${rolesData.roles.length} roles · profiles: individual, enterprise\n`));
    for (const role of rolesData.roles) {
      console.log(`${bold(role.slug.padEnd(22))} ${role.name.padEnd(22)} ${dim(role.description)}`);
    }
    console.log(dim(`\nRun: aidentity setup <role> [--profile individual|enterprise] [--prompt]`));
    break;
  }

  case "setup":
  case "init": {
    if (flags.list || value === "list") {
      if (flags.json) {
        json(rolesData.roles.map(({ slug, name, skills, rules, agents }) => ({
          slug, name, skills: skills.length, rules: rules.length, agents: agents.length,
        })));
        break;
      }
      console.log(dim(`${rolesData.roles.length} role setups available:\n`));
      for (const role of rolesData.roles) {
        console.log(
          `${role.slug.padEnd(22)} ${String(role.skills.length).padStart(2)} skills  ${String(role.rules.length).padStart(1)} rules  ${String(role.agents.length).padStart(1)} agents  ${dim(role.name)}`
        );
      }
      break;
    }

    const roleQuery = value || flags.role || flags.task;
    if (!roleQuery) {
      fail(
        `usage: aidentity setup <role> [--profile individual|enterprise] [--agent ${Object.keys(AGENTS).join("|")}] [--prompt] [--dry-run]\n  Run "aidentity setup --list" to see all ${rolesData.roles.length} roles.`
      );
    }

    const matchedRole = findRole(roleQuery);
    if (!matchedRole) fail(`unknown role "${roleQuery}". Run: aidentity setup --list`);

    const profileKey = flags.profile === "enterprise" ? "enterprise" : "individual";
    const detectedAgent = flags.agent || detectAgent() || "claude";
    const plan = buildRolePlan({
      role: matchedRole,
      profile: profileKey,
      task: flags.task || "",
      agent: detectedAgent,
    });

    if (flags.json) {
      json({ ...plan, prompt: generateSetupPrompt(plan) });
      break;
    }

    if (flags.prompt) {
      console.log(generateSetupPrompt(plan));
      break;
    }

    if (!flags.agent && !detectAgent()) {
      fail(
        `could not detect an agent in ${process.cwd()}.\n  pass one with --agent (${Object.keys(AGENTS).join(" | ")}) or pass --prompt to generate a setup prompt.`
      );
    }

    const res = executeSetup(plan, { global: Boolean(flags.global), dryRun: Boolean(flags["dry-run"]) });
    console.log(
      `${bold(plan.role.name)} (${plan.profile.name} profile) → ${AGENTS[plan.agent]?.label || plan.agent}`
    );
    console.log(dim(`  ${plan.role.description}\n`));
    for (const action of res.actions) {
      const tag =
        action.status === "installed"
          ? green("installed")
          : action.status === "would-install"
            ? bold("would install")
            : dim("skipped");
      console.log(`  ${tag.padEnd(16)} [${action.kind.padEnd(7)}] ${action.id} → ${dim(action.destination)}`);
    }
    console.log(
      `\n${bold(res.installed_count)} items ${res.dry_run ? "planned (dry-run)" : "installed"} · all skills security-verified (0 critical findings)`
    );
    if (!res.dry_run) console.log(dim(`  recorded in ${path.relative(process.cwd(), manifestPath({ cwd: process.cwd() }))}`));
    break;
  }

  case "audit":
  case "security": {
    const targetId = value || flags.id;
    if (targetId) {
      const skill = resolve(targetId);
      const sec = getSecurityRecord(skill.id);
      if (flags.json) {
        json({ id: skill.id, ...sec });
        process.exit(sec.verified ? 0 : 1);
      }
      console.log(`${bold(skill.name)}  ${dim(skill.id)}`);
      console.log(`  status:        ${sec.verified ? green(sec.status) : red(sec.status)}`);
      console.log(`  risk level:    ${sec.risk_level}`);
      console.log(`  files scanned: ${sec.files_scanned}`);
      console.log(`  sha256:        ${sec.sha256 || "n/a (index-only pointer)"}`);
      console.log(`  license:       ${skill.source.license} (${skill.source.repo})`);
      if (sec.advisories && sec.advisories.length) {
        for (const adv of sec.advisories) {
          console.log(`  advisory:      [${adv.rule}] ${adv.file}:${adv.line} — ${adv.message}`);
        }
      }
      process.exit(sec.verified ? 0 : 1);
    }

    if (flags.json) {
      json(securityData);
      process.exit(securityData.critical_findings ? 1 : 0);
    }

    console.log(`${bold("Aidentity Skill Security Report")}`);
    console.log(`  skills verified: ${green(`${securityData.verified_skills}/${securityData.total_skills}`)}`);
    if (securityData.unscanned_skills) {
      console.log(`  indexed only:    ${yellow(`${securityData.unscanned_skills}`)} ${dim("(metadata only — content never inspected)")}`);
    }
    console.log(`  files scanned:   ${securityData.total_files_scanned}`);
    console.log(`  critical issues: ${securityData.critical_findings === 0 ? green("0") : red(securityData.critical_findings)}`);
    console.log(`  advisories:      ${securityData.advisories || 0}`);
    console.log(`  checks:          ${(securityData.policy?.checks || []).join(", ")}`);
    process.exit(securityData.critical_findings ? 1 : 0);
  }

  case "info": {
    if (!value) fail("usage: aidentity info <id> [--json]");
    const skill = resolve(value);
    if (flags.json) {
      json({ ...skill, security: getSecurityRecord(skill.id) });
      break;
    }
    printSkill(skill);
    break;
  }

  case "check": {
    if (!value) fail("usage: aidentity check <path-to-SKILL.md | skill-id>");
    const { check, formatReport, renderLocalBadge, CheckError } = require("./lib/check");
    let report;
    try {
      report = check(value);
    } catch (error) {
      if (error instanceof CheckError) fail(error.message, error.code);
      throw error;
    }

    if (flags.json) {
      json(report);
      break;
    }
    if (flags.svg) {
      process.stdout.write(renderLocalBadge(report));
      break;
    }
    if (flags.markdown) {
      if (report.source === "registry" && report.badge) {
        console.log(report.badge);
      } else {
        const tokens = report.context ? report.context.total_tokens : 0;
        const alt = report.grade ? `${report.grade} · ${tokens} tokens` : "indexed";
        console.log(`![Aidentity: ${alt}](badge.svg)`);
      }
      break;
    }
    console.log(formatReport(report));
    break;
  }

  case "badge": {
    if (!value) fail("usage: aidentity badge <id> [--markdown] [--json]");
    const skill = resolve(value);
    const { renderBadge, badgeUrl, badgeMarkdown } = require("./lib/badge");
    const indexedOnly = !skill.distributable;
    const grade = skill.quality ? skill.quality.grade : null;
    const markdown = badgeMarkdown(skill.id, { grade, tokens: skill.tokens, indexedOnly });

    if (flags.json) {
      json({ id: skill.id, grade, tokens: skill.tokens, url: badgeUrl(skill.id), markdown });
      break;
    }
    if (flags.markdown) {
      console.log(markdown);
      break;
    }
    process.stdout.write(renderBadge({ grade, tokens: skill.tokens, indexedOnly }));
    break;
  }

  case "add":
  case "install": {
    const ids = positional.slice(1);
    if (!ids.length) fail("usage: aidentity add <id...> [--agent <name>] [--global] [--force] [--dry-run]");

    const skills = ids.map((id) => resolve(id));
    const agentKey = resolveAgent(flags, { required: !flags["dry-run"] });
    const options = {
      agentKey: agentKey || "claude",
      global: Boolean(flags.global),
      cwd: process.cwd(),
      dryRun: Boolean(flags["dry-run"]),
      force: Boolean(flags.force),
      allSkills: REGISTRY.skills,
    };

    // Security gate: refuse the whole batch before writing anything.
    for (const skill of skills) {
      if (!skill.distributable || !skill.path) {
        console.log(`${skill.name} is indexed but not hosted — its upstream license does not permit redistribution.`);
        console.log(`Read it here: ${skill.upstream ? skill.upstream.url : skill.source.url}`);
        process.exit(2);
      }
      const sec = getSecurityRecord(skill.id);
      if (!sec.verified) fail(`security verification failed for "${skill.id}" (status: ${sec.status}). Installation blocked.`);
    }

    if (flags["dry-run"]) {
      for (const skill of skills) {
        const destination = path.join(
          flags.global ? process.env.HOME || process.env.USERPROFILE : process.cwd(),
          AGENTS[options.agentKey].dir,
          path.basename(skill.id)
        );
        console.log(`${bold("would install")} ${skill.name} → ${path.relative(process.cwd(), destination) || destination}`);
      }
      break;
    }

    const result = installSkills(skills, options);
    for (const entry of result.installed) {
      const skill = skills.find((s) => s.id === entry.id);
      const sec = getSecurityRecord(entry.id);
      console.log(`${bold("installed")} ${skill.name} → ${path.relative(process.cwd(), entry.destination) || entry.destination}`);
      console.log(dim(`  ${AGENTS[options.agentKey].label} · ${skill.source.repo} · ${skill.source.license} · ${entry.hash.slice(0, 19)}…`));
      if (sec.files_scanned) console.log(dim(`  verified: ${sec.files_scanned} files, 0 critical findings`));
    }
    for (const entry of result.failed) {
      console.error(red("failed ") + entry.id + ": " + entry.error);
    }
    if (flags.json) json(result);
    if (result.failed.length) process.exit(1);
    break;
  }

  case "installed":
  case "list-installed": {
    command_installed();
    break;
  }

  case "remove":
  case "uninstall": {
    if (!value) fail("usage: aidentity remove <id> [--agent <name>] [--global]");
    const agentKey = flags.agent;
    const result = removeSkill({ id: value, agent: agentKey, global: Boolean(flags.global), cwd: process.cwd() });
    if (flags.json) {
      json(result);
      break;
    }
    for (const entry of result.removed) {
      console.log(`${bold("removed")} ${entry.id} ${dim(entry.tracked ? "" : "(untracked, removed from default location)")}`);
      console.log(dim(`  ${path.relative(process.cwd(), entry.path) || entry.path}`));
    }
    break;
  }

  case "update": {
    const ids = positional.slice(1);
    const results = updateSkills({
      ids,
      global: Boolean(flags.global),
      cwd: process.cwd(),
      dryRun: Boolean(flags["dry-run"]),
      registry: REGISTRY,
    });
    if (flags.json) {
      json(results);
      break;
    }
    if (!results.length) {
      console.log("nothing installed to update");
      break;
    }
    for (const result of results) {
      const label =
        result.status === "current"
          ? dim("current")
          : result.status === "updated"
            ? green("updated")
            : result.status === "repaired"
              ? green("repaired")
              : result.status === "would-update" || result.status === "would-repair"
                ? bold(result.status.replace("would-", "would "))
                : result.status === "gone"
                  ? yellow("gone")
                  : red("failed");
      console.log(`${label.padEnd(14)} ${result.id}${result.message ? dim(` — ${result.message}`) : ""}`);
    }
    break;
  }

  case "doctor": {
    const report = doctor({ global: Boolean(flags.global), cwd: process.cwd() });
    if (flags.json) {
      json(report);
      process.exit(report.healthy ? 0 : 1);
    }
    console.log(bold("Aidentity doctor"));
    console.log(`  root:      ${report.root}`);
    console.log(`  manifest:  ${report.manifest_exists ? report.manifest : dim("none — nothing installed yet")}`);
    console.log(`  agents:    ${report.agents.length ? report.agents.map((a) => a.label).join(", ") : dim("none detected")}`);
    console.log(`  installed: ${report.installed.length}`);
    if (report.installed.length) {
      for (const item of report.installed) {
        const tag = item.status === "ok" ? green("ok") : item.status === "modified" ? yellow("modified") : red("missing");
        console.log(`    ${tag.padEnd(10)} ${item.id} ${dim(item.path)}`);
      }
    }
    if (report.orphans.length) {
      console.log(`  untracked: ${report.orphans.length}`);
      for (const orphan of report.orphans) console.log(`    ${dim(orphan.path)}`);
    }
    if (!report.problems.length) console.log(green("\n  healthy"));
    else for (const problem of report.problems) console.log(`  ${problem.level.padEnd(6)} ${problem.message}`);
    process.exit(report.healthy ? 0 : 1);
  }

  case "verify": {
    const report = doctor({ global: Boolean(flags.global), cwd: process.cwd() });
    const broken = report.installed.filter((item) => item.status !== "ok");
    if (flags.json) {
      json({ checked: report.installed.length, broken, healthy: broken.length === 0 });
      process.exit(broken.length ? 1 : 0);
    }
    console.log(
      broken.length
        ? red(`${broken.length} of ${report.installed.length} installed skills do not match their recorded hash`)
        : green(`all ${report.installed.length} installed skills match their recorded hash`)
    );
    for (const item of broken) console.log(`  ${item.status.padEnd(10)} ${item.id} ${dim(item.path)}`);
    process.exit(broken.length ? 1 : 0);
  }

  case "ci": {
    const report = lockfile.check({
      cwd: process.cwd(),
      registry: REGISTRY,
      securityFor: getSecurityRecord,
      hashOf: contentHash,
      packageHashOf: (skill) => (skill.path ? contentHash(sourceDirFor(skill)) : null),
      budget: flags.budget,
      minGrade: flags["min-grade"],
      strict: Boolean(flags.strict),
    });
    if (flags.json) {
      json(report);
      process.exit(report.ok ? 0 : 1);
    }
    if (flags.markdown) {
      process.stdout.write(lockfile.renderMarkdown(report));
      process.exit(report.ok ? 0 : 1);
    }
    console.log(bold("Aidentity CI"));
    console.log(`  lock:    ${report.lock_exists ? path.relative(process.cwd(), report.lock) || report.lock : red("missing")}`);
    if (report.lock_exists) {
      const policy = report.policy;
      const budget = policy.budget != null ? `~${report.tokens} / ${policy.budget} tokens` : `~${report.tokens} tokens ${dim("(no budget)")}`;
      console.log(`  skills:  ${report.entries.length}`);
      console.log(`  context: ${report.tokens > (policy.budget ?? Infinity) ? red(budget) : budget}`);
      if (policy.min_grade) console.log(`  minimum: grade ${policy.min_grade}`);
      for (const entry of report.entries) {
        const tag = entry.status === "ok" ? green("ok  ") : entry.status === "warn" ? yellow("warn") : red("FAIL");
        const grade = entry.grade ? gradeColor(entry.grade) : dim("-");
        console.log(`    ${tag} ${grade} ${entry.id} ${dim(`${entry.tokens ?? "?"} tok · ${entry.agents.join(", ")}`)}`);
        for (const problem of entry.problems) console.log(`         ${problem.level === "error" ? red(problem.code) : yellow(problem.code)} ${problem.message}`);
      }
    }
    for (const problem of report.problems.filter((p) => !p.id)) console.log(`  ${red(problem.code)} ${problem.message}`);
    console.log(report.ok ? green("\n  pass") : red("\n  fail"));
    process.exit(report.ok ? 0 : 1);
  }

  case "sync": {
    let report;
    try {
      report = syncFromLock({
        cwd: process.cwd(),
        registry: REGISTRY,
        securityFor: getSecurityRecord,
        update: Boolean(flags.update),
        dryRun: Boolean(flags["dry-run"]),
      });
    } catch (error) {
      fail(error.message);
    }
    if (flags.json) {
      json(report);
      process.exit(report.ok ? 0 : 1);
    }
    if (!report.results.length) console.log(`nothing locked in ${path.relative(process.cwd(), report.lock) || report.lock}`);
    for (const result of report.results) {
      const text = result.status.replace("would-", "would ").padEnd(13);
      const label = result.status === "failed" ? red(text) : result.status === "current" ? dim(text) : green(text);
      console.log(`${label} ${result.id}${result.agent ? dim(` · ${result.agent}`) : ""}${result.message ? dim(` — ${result.message}`) : ""}`);
    }
    process.exit(report.ok ? 0 : 1);
  }

  case "lock": {
    const report = adoptLock({ cwd: process.cwd(), registry: REGISTRY });
    if (flags.budget != null || flags["min-grade"] != null) {
      const current = lockfile.readLock(process.cwd()) || lockfile.emptyLock();
      const policy = { ...(current.policy || {}) };
      if (flags.budget != null) {
        const budget = Number(flags.budget);
        if (!Number.isFinite(budget) || budget <= 0) fail(`invalid --budget "${flags.budget}"`);
        policy.budget = budget;
      }
      if (flags["min-grade"] != null) {
        const grade = String(flags["min-grade"]).toUpperCase();
        if (!lockfile.GRADE_ORDER.includes(grade)) fail(`invalid --min-grade "${flags["min-grade"]}". Use A, B, C, D or F.`);
        policy.min_grade = grade;
      }
      lockfile.writeLock({ ...current, policy }, process.cwd());
      report.policy = policy;
    }
    if (flags.json) {
      json(report);
      break;
    }
    console.log(`${bold("locked")} ${report.adopted.length} install${report.adopted.length === 1 ? "" : "s"} → ${path.relative(process.cwd(), report.lock) || report.lock}`);
    for (const entry of report.skipped) console.log(`  ${yellow("skipped")} ${entry.id} ${dim(`(${entry.reason})`)}`);
    if (report.policy) console.log(dim(`  policy: ${JSON.stringify(report.policy)}`));
    console.log(dim("  commit it, then run aidentity ci in your pipeline"));
    break;
  }

  case "bench": {
    const { runBenchCli } = require("../scripts/bench/index");
    try {
      const code = runBenchCli({ skillId: value, flags });
      if (code) process.exit(code);
    } catch (error) {
      fail(error.message);
    }
    break;
  }

  case "app": {
    const { startApp } = require("../app/server");
    const port = Number(flags.port) || 7419;
    const cwd = process.cwd();

    // Prefer the desktop shell when Electron is installed; fall back to the
    // same UI in a browser tab so the app is usable from a bare `npx`.
    let electronPath = null;
    if (!flags.web) {
      try {
        electronPath = require("electron");
      } catch {
        electronPath = null;
      }
    }

    if (typeof electronPath === "string") {
      const { spawn } = require("child_process");
      const env = { ...process.env, AIDENTITY_CWD: cwd, AIDENTITY_PORT: String(port) };
      delete env.ELECTRON_RUN_AS_NODE;
      const child = spawn(electronPath, [path.join(ROOT, "app", "main.js")], {
        stdio: "inherit",
        env,
      });
      child.on("exit", (code) => process.exit(code || 0));
      break;
    }

    console.log(dim("Electron is not installed — opening the app in your browser."));
    console.log(dim("  for the desktop window: npm i -D electron && aidentity app\n"));
    startApp({ port, open: !flags["no-open"], cwd });
    break;
  }

  case "agents": {
    if (flags.json) {
      json(Object.entries(AGENTS).map(([key, agent]) => ({ key, dir: agent.dir, label: agent.label })));
      break;
    }
    for (const [key, agent] of Object.entries(AGENTS)) {
      console.log(`${key.padEnd(10)} ${agent.dir.padEnd(18)} ${dim(agent.label)}`);
    }
    break;
  }

  case "mcp": {
    // `aidentity mcp` serves MCP. The subcommands keep the same entry point so
    // nobody has to remember a second binary to repair a broken client.
    const subcommand = value || (flags.install ? "install" : null);
    if (!subcommand) {
      require("./mcp");
      break;
    }
    if (subcommand === "doctor" || subcommand === "status") {
      const { clientReport, probeLauncher, launcherStatus } = require("./lib/mcp-doctor");
      const launcher = launcherStatus();
      const launcherProbe = launcher.ok ? probeLauncher() : null;
      const clients = clientReport();
      const healthy = launcher.ok && clients.every((client) => client.ok);
      if (flags.json) {
        json({ healthy, launcher, launcherProbe, clients });
        process.exit(healthy ? 0 : 1);
      }
      console.log(bold("Aidentity MCP doctor"));
      console.log(`  launcher:  ${launcher.ok ? green("ok") : red("missing")}  ${dim(launcher.bin)}`);
      if (launcherProbe && !launcherProbe.ok) {
        const failed = launcherProbe.checks.find((check) => !check.ok);
        console.log(`             ${red(failed.name)}: ${failed.detail}`);
      } else if (launcherProbe) {
        console.log(`             ${dim(`${launcherProbe.checks.length} checks in ${launcherProbe.ms}ms`)}`);
      }
      console.log(`  clients:   ${clients.filter((client) => client.ok).length}/${clients.length} healthy`);
      for (const client of clients) {
        const mark = client.status === "not-configured" ? dim("-") : client.ok ? green("ok") : red("FAIL");
        const detail = client.status === "not-configured" ? dim(client.detail) : client.detail;
        console.log(`    ${mark.padEnd(12)} ${client.label.padEnd(26)} ${detail}`);
        if (!client.ok && client.command) console.log(`      ${dim(client.command)}`);
        if (!client.ok && client.stderr) console.log(`      ${dim(client.stderr)}`);
      }
      if (!healthy) console.log(`\n  fix: ${bold("aidentity mcp install")}`);
      process.exit(healthy ? 0 : 1);
    }
    if (subcommand === "install") {
      const { install } = require("./lib/mcp-install");
      const report = install({ dryRun: Boolean(flags["dry-run"]) });
      if (flags.json) {
        json(report);
        break;
      }
      console.log(bold(flags["dry-run"] ? "Aidentity MCP install (dry run)" : "Aidentity MCP install"));
      console.log(`  package:   ${report.packageRoot}`);
      for (const action of report.launcher) {
        console.log(`  ${action.action.padEnd(9)} ${action.file}`);
      }
      for (const client of report.clients) {
        const mark = client.status === "updated" ? green("updated") : client.status === "unchanged" ? dim("unchanged") : client.status === "would-update" ? "would update" : dim(client.status);
        console.log(`  ${mark.padEnd(9)} ${client.label || client.client}  ${dim(client.file)}`);
        if (client.error) console.log(`  ${red("error")}     ${client.label}: ${client.error}`);
      }
      if (!flags["dry-run"]) {
        console.log(`\n  next: ${bold("aidentity mcp doctor")}  then restart the agents you use.`);
      }
      break;
    }
    fail(`unknown mcp subcommand "${subcommand}". Options: doctor | status | install`);
  }

  case undefined:
  case "help":
  case "--help":
  case "-h": {
    console.log(`aidentity — Find the right AI skill for your task. ${REGISTRY.total} skills indexed
  
Usage
  aidentity setup <role> [options]      install role skills, rules, subagents & hooks (or --prompt)
  aidentity roles                       list ${rolesData.roles.length} role setups
  aidentity resources [query] [options] search all resource types (--type <type>, --json)
  aidentity resource <exact-id>         inspect a resource (--json for metadata)
  aidentity powers                     list guided task workflows
  aidentity power <id>                  inspect a task workflow (--json for metadata)
  aidentity audit [skill-id]            verify skill security status & SHA-256 digests
  aidentity search <query>              find a skill
  aidentity recommend "<task>"          bundle + skills + the matching flow step
  aidentity flow                        the seven-step idea-to-ship flow (--json)
  aidentity check <path|id>            grade a skill, no install, no account (--json, --markdown, --svg)
  aidentity info <id>                   source, license, security, quality grade, context cost
  aidentity badge <id>                   SVG badge for a skill's README (--markdown for the snippet)
  aidentity add <id...> [options]       install security-verified skills (tracked)
  aidentity installed                   what is installed here, and is it intact
  aidentity remove <id>                 uninstall a skill and update the manifest
  aidentity update [<id...>]            re-install skills whose package content changed
  aidentity verify                      check installed skills against recorded hashes
  aidentity doctor                      agents, manifest, drift, untracked skills
  aidentity ci [--budget n] [--min-grade C]  fail on drift, lost verification, cost or grade (reads skills.lock)
  aidentity sync [--update]             install exactly what skills.lock records
  aidentity lock [--budget n] [--min-grade C]  adopt existing installs into skills.lock and set policy
  aidentity bench <id> --agent-cmd "<cmd>"  run a reproducible task suite (baseline vs with-skill)
  aidentity audit [skill-id]            security status & SHA-256 digests
  aidentity app                         open the desktop app
  aidentity list                        list everything
  aidentity agents                      supported agent directories
  aidentity mcp                         run local stdio MCP server for agent integration
  aidentity mcp doctor                  probe the launcher and every agent's aidentity entry
  aidentity mcp install [--dry-run]     write the stable launcher and point every agent at it

Options
  --profile <p>     individual (default) | enterprise
  --prompt          print a copy-paste AI setup prompt for the role & profile
  --agent <name>    ${Object.keys(AGENTS).join(" | ")}
  --global          install into ~/ instead of the current project
  --force           overwrite an existing skill directory
  --dry-run         preview planned files without writing
  --json            machine-readable output (every command)
  --category <c>    filter search / list
  --source <key>    filter search / list
  --limit <n>       max results
  --budget <n>      token budget for ci / lock
  --min-grade <g>   lowest acceptable quality grade for ci / lock
  --strict          ci: treat outdated locked bytes as a failure

Examples
  aidentity setup software-engineer --profile individual --agent claude
  aidentity search "postgres migrations"
  aidentity recommend "build a stripe billing flow"
  aidentity flow
  aidentity add supabase/supabase-postgres-best-practices --agent cursor
  aidentity installed
  aidentity doctor`);
    break;
  }

  default:
    fail(`unknown command "${command}". Run: aidentity help`);
}

function command_installed() {
  const items = listInstalled({ global: Boolean(flags.global), cwd: process.cwd() });
  if (flags.json) {
    json({ count: items.length, items });
    return;
  }
  if (!items.length) {
    console.log(`nothing installed in ${process.cwd()}`);
    console.log(dim("install something: aidentity search \"postgres\""));
    return;
  }
  console.log(dim(`${items.length} installed · ${manifestPath({ global: Boolean(flags.global), cwd: process.cwd() })}\n`));
  const tokens = items.reduce((sum, item) => {
    const skill = REGISTRY.skills.find((entry) => entry.id === item.id);
    return sum + (skill && skill.tokens ? skill.tokens : 0);
  }, 0);
  for (const item of items) {
    const tag = item.status === "ok" ? green("ok") : item.status === "modified" ? yellow("modified") : red("missing");
    const skill = REGISTRY.skills.find((entry) => entry.id === item.id);
    console.log(`${tag.padEnd(10)} ${item.name.padEnd(34)} ${dim(item.path)}`);
    if (skill && skill.tokens) console.log(`           ${dim(`~${skill.tokens} tokens · ${item.agent}`)}`);
  }
  if (tokens) console.log(dim(`\n~${tokens} tokens of context added by these skills`));
}
