---
name: maestro-skill
description: Plan, author, repair, promote, and run Maestro end-to-end UI flows for this Expo / React Native local-first app. Use when a patch changes screens, navigation, forms, or the critical task / auth / offline-sync paths and needs deterministic E2E coverage, or when flows under .maestro/ must be created, fixed, or verified. Treat any pre-existing testID as untrusted legacy evidence until validated.
---

# maestro-skill (Claude Code skill)

This is the Claude Code wrapper for the canonical repo-aware skill at `.agents/skills/maestro-skill`. It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and `.agents` surfaces never diverge.

## When to use

- a patch changes screens, navigation, forms, or critical task/auth/offline-sync flows that need E2E coverage
- Maestro flows under .maestro/ must be created, repaired, promoted, or run
- release review needs deterministic smoke + critical-path UI coverage before merge

## Read first

1. `.agents/skills/maestro-skill/SKILL.md` — full instructions
2. `.agents/skills/maestro-skill/references/operating-playbook.md` — repo-aware read order + checklist
3. `.agents/skills/maestro-skill/references/skill-contract.json` — machine-readable contract
4. `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` and `.agents/skills/REPO_CONTEXT.md`

## Outputs

Guidance only — this is a reference skill and emits no executable scanner artifacts.

## Follow-up skills

- `accessibility-audit`
- `design-system-compat-auditor`
- `testing-quality-audit`

> Canonical source of truth: `.agents/skills/maestro-skill`. Do not fork logic here; regenerate this wrapper with `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
