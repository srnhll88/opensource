---
name: dependency-health-audit
description: audit package dependencies for unpinned versions, outdated packages, duplicate dependencies, and license compliance in package.json. Use when adding, removing, or updating libraries.
---

# dependency-health-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/dependency-health-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch modifies dependencies in package.json
- verifying library licenses and stability requirements

## Read first

1. `.agents/skills/dependency-health-audit/SKILL.md` — full instructions
2. `.agents/skills/dependency-health-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/dependency-health-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js --output=.tmp/dependency-health/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/dependency-health/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js --fail-on=warn --output=.tmp/dependency-health/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `expo-config-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/dependency-health-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
