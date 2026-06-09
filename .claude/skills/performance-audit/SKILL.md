---
name: performance-audit
description: audit ui and feature code for list rendering, heavy imports, timer leaks, async-io churn, and query or baseline regressions. use when a patch changes rendering, data loading, background work, or any user-perceived hot path.
---

# performance-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/performance-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes long lists, image-heavy screens, polling, timers, or background tasks
- QA reports jank, slow mount, memory churn, or repeated query work
- you need a baseline-aware merge gate for a performance-sensitive surface

## Read first

1. `.agents/skills/performance-audit/SKILL.md` — full instructions
2. `.agents/skills/performance-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/performance-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/performance-audit/scripts/run_performance_audit.js --feature=tasks --output=.tmp/performance/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/performance-audit/scripts/run_performance_audit.js --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --output=.tmp/performance/tasks-patch.json --baseline=.ui-baseline.json --emit-fix-plan
```

**Advanced:**

```bash
node .agents/skills/performance-audit/scripts/run_performance_audit.js --feature=tasks --strict-lists=true --strict-leaks=true --strict-async-io=true --strict-queries=true --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/performance/tasks-suppressions.json --output=.tmp/performance/tasks-governed.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `design-system-compat-auditor`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/performance-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
