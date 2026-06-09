---
name: audit-triage-orchestrator
description: run the selected audit skills on one scope, normalize their outputs, and build a blocker-ordered remediation queue with one owner per problem cluster. use after readiness checks or before merge when several audit skills need to be combined into one fix plan.
---

# audit-triage-orchestrator (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/audit-triage-orchestrator`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- readiness has selected multiple audits and you need one remediation queue
- a patch touches ui, data, tests, and sync concerns together
- Codex needs one ranked owner-ordered backlog rather than many independent reports

## Read first

1. `.agents/skills/audit-triage-orchestrator/SKILL.md` — full instructions
2. `.agents/skills/audit-triage-orchestrator/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/audit-triage-orchestrator/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --output=.tmp/triage/tasks.json --work-dir=.tmp/triage/tasks-artifacts
```

**Patch / changed-files scope:**

```bash
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --only=security,data-integrity,offline-sync,deep-audit --changed-files-file=.tmp/changed-files.txt --output=.tmp/triage/tasks-patch.json --work-dir=.tmp/triage/tasks-patch-artifacts
```

**Advanced:**

```bash
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --skip=performance --fail-fast --output=.tmp/triage/tasks-fast.json --work-dir=.tmp/triage/tasks-fast-artifacts
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `feature-security-audit`
- `feature-deep-audit`
- `design-system-compat-auditor`

> Canonical source of truth: `.agents/skills/audit-triage-orchestrator`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
