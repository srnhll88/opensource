---
name: observability-coverage-audit
description: audit try/catch blocks, console logging calls, Sentry error handling, and ErrorBoundary screen layouts for swallowed exceptions, direct console usage, and missing tracking. Use when implementing error tracking, logging, or adding client screens.
---

# observability-coverage-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/observability-coverage-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch adds try/catch code blocks
- console logging or custom logger methods are updated

## Read first

1. `.agents/skills/observability-coverage-audit/SKILL.md` — full instructions
2. `.agents/skills/observability-coverage-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/observability-coverage-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js --output=.tmp/observability-coverage/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/observability-coverage/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js --fail-on=warn --output=.tmp/observability-coverage/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `testing-quality-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/observability-coverage-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
