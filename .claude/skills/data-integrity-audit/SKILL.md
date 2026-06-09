---
name: data-integrity-audit
description: audit feature and shared code for data correctness risks such as lossy parsing, silent coercion, unstable ids, null handling mistakes, and schema-shape drift. use when touching repositories, services, migrations, transforms, or reducers that shape persisted data.
---

# data-integrity-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/data-integrity-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes services, repositories, mapping code, migrations, or validation helpers
- feature data is added or refactored and you need a deterministic correctness pass
- manual QA has found duplicate, truncated, or mis-shaped records and you need code-level suspects

## Read first

1. `.agents/skills/data-integrity-audit/SKILL.md` — full instructions
2. `.agents/skills/data-integrity-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/data-integrity-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --feature=tasks --output=.tmp/data-integrity/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --dirs=features/tasks,shared/contracts --changed-files-file=.tmp/changed-files.txt --output=.tmp/data-integrity/tasks-patch.json --emit-fix-plan
```

**Advanced:**

```bash
node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/data-integrity/tasks-suppressions.json --output=.tmp/data-integrity/tasks-governed.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `feature-security-audit`
- `supabase-powersync-data-layer`
- `audit-triage-orchestrator`

> Canonical source of truth: `.agents/skills/data-integrity-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
