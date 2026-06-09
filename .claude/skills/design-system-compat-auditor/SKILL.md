---
name: design-system-compat-auditor
description: audit ui scopes for design-system-v2 alignment, canonical screen shell usage, token discipline, and baseline regression. use when refactoring screens, shared ui, template adoption, or any patch that might drift from the repo ui contract.
---

# design-system-compat-auditor (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/design-system-compat-auditor`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a screen or component is migrating into design-system-v2 or shared templates
- a patch touches design-system imports, theme tokens, or canonical screen usage
- you need a gate or baseline comparison before a UI-heavy merge

## Read first

1. `.agents/skills/design-system-compat-auditor/SKILL.md` — full instructions
2. `.agents/skills/design-system-compat-auditor/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/design-system-compat-auditor/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=report --dirs=features/tasks --output=.tmp/design-system/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=gate --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --baseline=.ui-baseline.json --output=.tmp/design-system/tasks-patch.json --emit-fix-plan
```

**Advanced:**

```bash
node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=gate --dirs=features/tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/design-system/tasks-suppressions.json --output=.tmp/design-system/tasks-governed.json --emit-fix-plan
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `screen-system-migrator`
- `accessibility-audit`
- `audit-triage-orchestrator`

> Canonical source of truth: `.agents/skills/design-system-compat-auditor`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
