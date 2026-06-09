---
name: screen-system-migrator
description: summarize one feature’s screen migration state, template candidates, canonical screen targets, and remaining legacy shells. use before or during screen-system migration work and whenever ui readiness needs evidence from SCREEN_MIGRATION.md plus actual scans.
---

# screen-system-migrator (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/screen-system-migrator`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a feature is migrating screens into shared templates or canonical Screen shells
- readiness wants proof that SCREEN_MIGRATION.md matches the real feature state
- a UI refactor needs a prioritized list of legacy shells and template candidates

## Read first

1. `.agents/skills/screen-system-migrator/SKILL.md` — full instructions
2. `.agents/skills/screen-system-migrator/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/screen-system-migrator/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=tasks --output=.tmp/screen-migration/tasks
```

**Patch / changed-files scope:**

```bash
node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --focus-changed-only --output=.tmp/screen-migration/tasks-patch
```

**Advanced:**

```bash
node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature-dir=features/tasks --refresh --limit=20 --output=.tmp/screen-migration/tasks-refresh
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `design-system-compat-auditor`
- `accessibility-audit`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/screen-system-migrator`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
