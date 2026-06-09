---
name: bundle-and-asset-audit
description: audit bundles, assets configuration, image sizes, and asset imports for optimization targets, expo-image usage, and size limits. Use when adding assets, changing metro configurations, or verifying performance.
---

# bundle-and-asset-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/bundle-and-asset-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch adds or replaces image/video assets under assets/
- metro.config.js properties or resolve features are changed

## Read first

1. `.agents/skills/bundle-and-asset-audit/SKILL.md` — full instructions
2. `.agents/skills/bundle-and-asset-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/bundle-and-asset-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js --output=.tmp/bundle-asset/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/bundle-asset/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js --fail-on=warn --output=.tmp/bundle-asset/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `performance-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/bundle-and-asset-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
