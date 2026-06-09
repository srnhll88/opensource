---
name: feature-deep-audit
description: audit one feature for architectural drift, persistence leaks, state-management hazards, and service-boundary problems that lighter scanners miss. use after targeted domain audits or whenever a feature has become large, stateful, or hard to reason about.
---

# feature-deep-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/feature-deep-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a feature has accumulated services, hooks, stores, and local persistence logic
- readiness or triage indicates deep-audit is required for a data-bearing feature
- a feature refactor needs a structural review beyond domain-specific scanners

## Read first

1. `.agents/skills/feature-deep-audit/SKILL.md` — full instructions
2. `.agents/skills/feature-deep-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/feature-deep-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=tasks --output=.tmp/deep-audit/tasks
```

**Patch / changed-files scope:**

```bash
node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --output=.tmp/deep-audit/tasks-patch
```

**Advanced:**

```bash
node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature-dir=features/tasks --fail-on=medium --output=.tmp/deep-audit/tasks-strict
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `feature-security-audit`
- `feature-ship-readiness`
- `audit-triage-orchestrator`

> Canonical source of truth: `.agents/skills/feature-deep-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
