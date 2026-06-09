---
name: feature-ship-readiness
description: check feature wiring, registry presence, schema and sync signals, test coverage expectations, and the minimum audit set required before merge. use first in a feature review to decide which deeper skills must run and what blockers remain.
---

# feature-ship-readiness (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/feature-ship-readiness`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a feature branch needs a first-pass merge assessment
- Codex must decide which deeper audits to run instead of guessing
- a patch changes screens, services, schema, or tests and you need one review entrypoint

## Read first

1. `.agents/skills/feature-ship-readiness/SKILL.md` — full instructions
2. `.agents/skills/feature-ship-readiness/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/feature-ship-readiness/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=tasks --output=.tmp/readiness/tasks
```

**Patch / changed-files scope:**

```bash
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=tasks --run-audits --run-sync-audit --changed-files-file=.tmp/changed-files.txt --audit-work-dir=.tmp/readiness/tasks-audits --output=.tmp/readiness/tasks-patch
```

**Advanced:**

```bash
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature-dir=features/tasks --run-sync-audit --output=.tmp/readiness/tasks-sync-first
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `audit-triage-orchestrator`
- `feature-security-audit`
- `screen-system-migrator`

> Canonical source of truth: `.agents/skills/feature-ship-readiness`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
