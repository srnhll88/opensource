---
name: expo-config-audit
description: audit expo config files (app.json, app.config.*, eas.json) for missing permission descriptions, misconfigured updates, deep-link schema inconsistencies, and architecture flags. Use when modifying native permissions, updates, schemes, or building/releasing the app.
---

# expo-config-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/expo-config-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes app.json, app.config.js, or eas.json
- native iOS/Android permissions or app schemes are added/modified

## Read first

1. `.agents/skills/expo-config-audit/SKILL.md` — full instructions
2. `.agents/skills/expo-config-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/expo-config-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js --output=.tmp/expo-config/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/expo-config/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js --fail-on=warn --output=.tmp/expo-config/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `dependency-health-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/expo-config-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
