---
name: accessibility-audit
description: audit react native ui scopes for accessibility regressions such as missing labels, roles, modal dismissal hooks, touch-target issues, and text scaling constraints. use when reviewing changed screens, components, or feature folders before merge, especially after ui refactors or design-system swaps.
---

# accessibility-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/accessibility-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes screens, modals, forms, pressables, icons, or gesture-heavy UI
- a feature is moving to shared templates or DSv2 components
- a release review needs a deterministic a11y blocker list before manual VoiceOver/TalkBack QA

## Read first

1. `.agents/skills/accessibility-audit/SKILL.md` — full instructions
2. `.agents/skills/accessibility-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/accessibility-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --feature=tasks --output=.tmp/accessibility/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --output=.tmp/accessibility/tasks-patch.json --emit-fix-plan
```

**Advanced:**

```bash
node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/accessibility/tasks-suppressions.json --output=.tmp/accessibility/tasks-governed.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `design-system-compat-auditor`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/accessibility-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
