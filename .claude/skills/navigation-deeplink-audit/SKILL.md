---
name: navigation-deeplink-audit
description: audit navigation setup, routing tables, and DeepLinkService configurations for unreachable routes, auth-gate bypass paths, and missing fallback routes. Use when modifying screen navigators, navigation hooks, or deep link mappings.
---

# navigation-deeplink-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/navigation-deeplink-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch modifies navigation paths, route stacks, or tab bar options
- deep linking schemes or DeepLinkService properties are updated

## Read first

1. `.agents/skills/navigation-deeplink-audit/SKILL.md` — full instructions
2. `.agents/skills/navigation-deeplink-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/navigation-deeplink-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js --output=.tmp/nav-deeplink/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/nav-deeplink/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js --fail-on=warn --output=.tmp/nav-deeplink/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `observability-coverage-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/navigation-deeplink-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
