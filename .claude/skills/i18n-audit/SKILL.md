---
name: i18n-audit
description: audit feature and shared code for hardcoded copy, missing translation keys, locale parity drift, and date or time formatting mistakes. use when ui text changes, locale files move, or translation regressions are suspected.
---

# i18n-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/i18n-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes visible copy, alerts, notifications, or empty states
- locale files under localization/translations/** changed
- release QA found untranslated strings or locale-specific formatting mistakes

## Read first

1. `.agents/skills/i18n-audit/SKILL.md` — full instructions
2. `.agents/skills/i18n-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/i18n-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --feature=tasks --output=.tmp/i18n/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --dirs=features/tasks,localization --changed-files-file=.tmp/changed-files.txt --output=.tmp/i18n/tasks-patch.json --date-time-strict=true
```

**Advanced:**

```bash
node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/i18n/tasks-suppressions.json --output=.tmp/i18n/tasks-governed.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `accessibility-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/i18n-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
