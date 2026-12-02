# Aidentity Benchmark Suites

Reproducible, directional task suites for measuring whether a skill actually improves agent output relative to a no-skill baseline and how many context tokens that lift costs.

## Layout

```
bench/<category>/<suite>.json
```

Each suite contains 12 focused tasks (matching the SkillsBench scale):

```json
{
  "id": "database/postgres",
  "category": "database",
  "name": "Postgres Schema, Migrations, Indexing & RLS",
  "description": "...",
  "tasks": [
    {
      "id": "pg-01-concurrent-index",
      "prompt": "...",
      "expect": {
        "contains": ["CREATE INDEX CONCURRENTLY"],
        "not_contains": [],
        "regex": [],
        "not_regex": [],
        "files": []
      }
    }
  ]
}
```

## Running a benchmark

```bash
# List available suites
npx aidentity bench --list

# Preview a run without executing an agent
npx aidentity bench supabase/supabase-postgres-best-practices --dry-run

# Run against your agent command (receives prompt on stdin and AIDENTITY_BENCH_* env vars)
npx aidentity bench supabase/supabase-postgres-best-practices \
  --agent-cmd "claude -p" \
  --out bench-result.json
```

### Agent command contract

For each task, the runner spawns `--agent-cmd` inside a clean temporary working directory with:

- **stdin**: the task prompt (prefixed with `<skill id="...">...</skill>` in skill mode, or raw prompt in baseline mode).
- **env**:
  - `AIDENTITY_BENCH_MODE`: `baseline` or `skill`
  - `AIDENTITY_BENCH_PROMPT`: raw task prompt
  - `AIDENTITY_BENCH_TASK_ID`: task identifier
  - `AIDENTITY_BENCH_WORKDIR`: isolated temporary working directory
  - `AIDENTITY_BENCH_SKILL_ID`: skill id (skill mode only)
  - `AIDENTITY_BENCH_SKILL_PATH`: path to `SKILL.md` (skill mode only)
  - `AIDENTITY_BENCH_SKILL_DIR`: path to the skill folder (skill mode only)

Results are saved locally as JSON. Published benchmark numbers only include in-repo suites that anyone can reproduce.
