---
name: push-notification-audit
description: audit notification feature code (token lifecycle, queue retry, channel configuration, preference enforcement) for correctness and reliability. Use when editing push service, template, queue, or settings.
---

# push-notification-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/push-notification-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch modifies push notification handling logic
- auditing user notification preference flows

## Read first

1. `.agents/skills/push-notification-audit/SKILL.md` — full instructions
2. `.agents/skills/push-notification-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/push-notification-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js --output=.tmp/push-notifications/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/push-notifications/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js --fail-on=warn --output=.tmp/push-notifications/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `navigation-deeplink-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/push-notification-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
