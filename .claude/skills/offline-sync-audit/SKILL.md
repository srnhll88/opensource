---
name: offline-sync-audit
description: audit feature and shared code for offline queue durability, retry or replay hazards, unsynced state handling, and mutation-scope mistakes. use when local-first behavior, background sync, or sync recovery code changes.
---

# offline-sync-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/offline-sync-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes PowerSync flows, background sync, offline mutation queues, or replay logic
- a feature adds write paths that must survive reconnect or retry safely
- QA found stale pending state, duplicate replay, or unsynced mutation issues

## Read first

1. `.agents/skills/offline-sync-audit/SKILL.md` — full instructions
2. `.agents/skills/offline-sync-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/offline-sync-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --feature=tasks --output=.tmp/offline-sync/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --dirs=features/tasks,database --changed-files-file=.tmp/changed-files.txt --output=.tmp/offline-sync/tasks-patch.json --emit-fix-plan
```

**Advanced:**

```bash
node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/offline-sync/tasks-suppressions.json --output=.tmp/offline-sync/tasks-governed.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `supabase-powersync-data-layer`
- `feature-security-audit`
- `audit-triage-orchestrator`

> Canonical source of truth: `.agents/skills/offline-sync-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
