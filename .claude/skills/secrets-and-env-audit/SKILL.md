---
name: secrets-and-env-audit
description: audit codebase for exposed environment variables, client-side secret leaks, service role keys, and committed secret configuration files. Use when reviewing code that accesses external APIs, database keys, or environment settings.
---

# secrets-and-env-audit (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/secrets-and-env-audit`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch adds or modifies environment variable usage (process.env)
- API keys, credentials, or remote endpoints are updated

## Read first

1. `.agents/skills/secrets-and-env-audit/SKILL.md` — full instructions
2. `.agents/skills/secrets-and-env-audit/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/secrets-and-env-audit/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## How to run

Run from the repo root with Node:

**Feature scope:**

```bash
node .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js --feature=tasks --output=.tmp/secrets-audit/tasks.json
```

**Patch / changed-files scope:**

```bash
node .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/secrets-audit/tasks-patch.json
```

**Advanced:**

```bash
node .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js --fail-on=warn --output=.tmp/secrets-audit/tasks-strict.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Exit codes: `0` clean, `2` completed-with-blocking-findings, `1` failure.

## Follow-up skills

- `expo-config-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

> Canonical source of truth: `.agents/skills/secrets-and-env-audit`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
