#!/usr/bin/env node

/**
 * Standalone entry point for the Aidentity benchmark harness.
 * Delegates to `scripts/bench/runner.js` and `cli/lib/search.js`.
 *
 * Usage:
 *   node scripts/bench/index.js --list
 *   node scripts/bench/index.js <skill-id> --agent-cmd "<cmd>" [--suite <id|path>] [--no-baseline] [--out <file>] [--dry-run] [--json]
 */

const path = require("path");
const { registry, suggest } = require("../../cli/lib/search");
const { listSuites, resolveSuite, runBenchmark, DEFAULT_TIMEOUT_MS } = require("./runner");

function resolveSkill(id) {
  const exact = registry.skills.find((s) => s.id === id);
  if (exact) return exact;
  const partial = registry.skills.filter((s) => s.id.endsWith(`/${id}`) || s.name === id);
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) {
    throw new Error(`"${id}" matches ${partial.length} skills: ${partial.map((s) => s.id).join(", ")}`);
  }
  const near = suggest(id, 5);
  throw new Error(`unknown skill id "${id}"${near.length ? `. Did you mean: ${near.map((s) => s.id).join(", ")}` : ""}`);
}

function formatPct(value) {
  return `${Math.round(value * 1000) / 10}%`;
}

function formatDelta(delta) {
  if (delta === null || delta === undefined) return "n/a";
  const pp = Math.round(delta * 1000) / 10;
  return `${pp >= 0 ? "+" : ""}${pp} pp`;
}

function runBenchCli({ skillId, flags = {} }) {
  if (flags.list) {
    const suites = listSuites();
    if (flags.json) {
      console.log(JSON.stringify(suites.map(({ id, category, name, description, tasks }) => ({
        id,
        category,
        name,
        description,
        task_count: tasks.length,
      })), null, 2));
      return 0;
    }
    if (!suites.length) {
      console.log("no benchmark suites found");
      return 0;
    }
    for (const s of suites) {
      console.log(`${s.id.padEnd(34)} ${String(s.tasks.length).padStart(2)} tasks  ${s.name}`);
    }
    return 0;
  }

  if (!skillId) {
    throw new Error('usage: aidentity bench <skill-id> --agent-cmd "<cmd>" [--suite <id|path>] [--no-baseline] [--out <file>] [--dry-run] [--json]');
  }

  const skill = resolveSkill(skillId);
  const suite = resolveSuite({ skill, suiteArg: flags.suite || null });
  const timeoutMs = flags.timeout ? Number(flags.timeout) : DEFAULT_TIMEOUT_MS;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error(`invalid --timeout "${flags.timeout}"`);
  }

  const report = runBenchmark({
    skill,
    suite,
    agentCmd: flags["agent-cmd"] || null,
    baseline: !flags["no-baseline"],
    timeoutMs,
    dryRun: Boolean(flags["dry-run"]),
    outFile: flags.out || null,
  });

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }

  if (report.dry_run) {
    console.log(`Aidentity bench (dry run)`);
    console.log(`  skill:    ${report.skill.id} (grade ${report.skill.grade || "-"}, ~${report.skill.tokens ?? "?"} tokens)`);
    console.log(`  suite:    ${report.suite.id} (${report.suite.task_count} tasks)`);
    console.log(`  baseline: ${report.baseline ? "enabled" : "disabled"}`);
    console.log(`  agent:    ${report.agent_cmd || "(not set — pass --agent-cmd \"<cmd>\")"}`);
    return 0;
  }

  console.log(`Aidentity bench — ${report.skill.id}`);
  console.log(`  suite:     ${report.suite.id} (${report.suite.task_count} tasks${report.reproducible ? ", in-repo" : ", custom"})`);
  if (report.baseline) {
    console.log(`  baseline:  ${report.baseline.passed}/${report.baseline.total} (${formatPct(report.baseline.pass_rate)})`);
  }
  console.log(`  skill:     ${report.with_skill.passed}/${report.with_skill.total} (${formatPct(report.with_skill.pass_rate)})`);
  console.log(`  delta:     ${formatDelta(report.score.delta_vs_baseline)}`);
  console.log(`  context:   ~${report.score.tokens ?? "?"} tokens` + (report.score.tokens_per_pp_lift ? ` (~${report.score.tokens_per_pp_lift} tok / +1 pp)` : ""));
  if (report.saved_to) {
    console.log(`  saved:     ${path.relative(process.cwd(), report.saved_to) || report.saved_to}`);
  }
  return 0;
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  const positional = [];
  const flags = {};
  const bools = new Set(["list", "json", "dry-run", "no-baseline"]);
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (bools.has(key) || !next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positional.push(token);
    }
  }
  try {
    process.exit(runBenchCli({ skillId: positional[0], flags }));
  } catch (error) {
    console.error(`error ${error.message}`);
    process.exit(1);
  }
}

module.exports = { runBenchCli };
