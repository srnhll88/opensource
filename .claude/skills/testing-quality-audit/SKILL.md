---
name: testing-quality-audit
description: audit feature and shared test code for missing assertions, weak coverage, async-test hygiene problems, todo tests, and risky mocking patterns. use when patches touch tests, introduce new behavior, or need a deterministic confidence check before merge.
---

# testing-quality-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/testing-quality-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch adds new behavior but tests were thin, flaky, or recently refactored
- release confidence depends on proving there are executable tests around critical services or hooks
- Codex needs a deterministic list of test hygiene and coverage gaps before merge

## Read first

1. `.agents/skills/testing-quality-audit/SKILL.md` — full instructions
2. `.agents/skills/testing-quality-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/testing-quality-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --feature=tasks --output=.tmp/testing/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --dirs=features/tasks,__tests__/features/tasks --changed-files-file=.tmp/changed-files.txt --output=.tmp/testing/tasks-patch.json --emit-fix-plan
```

**Advanced:**

```bash
node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/testing/tasks-suppressions.json --output=.tmp/testing/tasks-governed.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `feature-ship-readiness`
- `audit-triage-orchestrator`
- `feature-deep-audit`

> Canonical source of truth: `.agents/skills/testing-quality-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
