---
name: migration-safety-audit
description: audit database migrations and sync rules configuration for destructive operations, table mismatch between client schema and sync rules, and dependency-order violations. Use when adding migrations, changing schemas, or modifying sync rules.
---

# migration-safety-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/migration-safety-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes schema tables or field properties under database/
- SQL migration files are added under supabase/migrations/

## Read first

1. `.agents/skills/migration-safety-audit/SKILL.md` — full instructions
2. `.agents/skills/migration-safety-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/migration-safety-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js --output=.tmp/migration-safety/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/migration-safety/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js --fail-on=warn --output=.tmp/migration-safety/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `data-integrity-audit`
- `offline-sync-audit`
- `audit-triage-orchestrator`

> Canonical source of truth: `.agents/skills/migration-safety-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
