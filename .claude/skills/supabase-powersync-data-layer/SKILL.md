---
name: supabase-powersync-data-layer
description: guide local-first data-layer decisions, service boundaries, schema and sync parity, and the readiness or audit workflow around powersync plus supabase. use when designing or refactoring repository, sync, and offline-first data flows.
---

# supabase-powersync-data-layer (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/supabase-powersync-data-layer`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a new feature needs a local-first versus direct-write decision
- a refactor is moving code between repositories, hooks, and services
- audit or readiness findings point to a data-layer architecture problem rather than a one-line bug

## Read first

1. `.agents/skills/supabase-powersync-data-layer/SKILL.md` — full instructions
2. `.agents/skills/supabase-powersync-data-layer/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/supabase-powersync-data-layer/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## Outputs

Guidance only — this is a reference skill and emits no executable scanner artifacts.

## Follow-up skills

- `feature-ship-readiness`
- `feature-security-audit`
- `offline-sync-audit`

> Canonical source of truth: `.agents/skills/supabase-powersync-data-layer`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
