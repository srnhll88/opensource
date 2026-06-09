---
name: feature-security-audit
description: audit one feature for authz, injection, storage, route, edge-function, and sync-adjacent security issues, plus schema and sync parity signals. use for data-bearing features, deep-linkable routes, or any risky merge touching privileged flows.
---

# feature-security-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/feature-security-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a feature touches privileged routes, user-scoped data, storage, edge functions, or direct Supabase access
- readiness marks feature-migration-sync-audit or security as required
- a patch changes auth, deep links, query construction, or data writes and needs a merge gate

## Read first

1. `.agents/skills/feature-security-audit/SKILL.md` — full instructions
2. `.agents/skills/feature-security-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/feature-security-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=tasks --report-dir=.tmp/security/tasks
```

**Patch / changed-files scope:**

```bash
node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --report-dir=.tmp/security/tasks-patch
```

**Advanced:**

```bash
node .agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js --feature=tasks --feature-dir=features/tasks --output=.tmp/security/tasks-sync-parity
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `audit-triage-orchestrator`
- `supabase-powersync-data-layer`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/feature-security-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
