# Repo-Aware Skills Suite (`.agents/skills`)

Canonical deterministic audit and reference skill suite for the Expo Local-First Starter Kit.

## Repo contract

- React Native / Expo SDK 52, TypeScript.
- Local-first data through PowerSync + local SQLite, synced to Supabase/Postgres.
- Canonical feature: `features/tasks/`; additional app areas: `auth/`, `notifications/`.
- Design system: `design-system-v2` components, Screen shells, and theme tokens.
- Locales: `en`, `tr`, `es`, `ar`; Arabic requires RTL review.
- Canonical skills live here; `.claude/skills/**` is generated from this folder.

## Included skills

### Scanners

- accessibility-audit
- agent-instruction-integrity-audit
- bundle-and-asset-audit
- ci-workflow-audit
- data-integrity-audit
- dependency-health-audit
- design-system-compat-auditor
- docs-contract-audit
- expo-config-audit
- feature-deep-audit
- feature-security-audit
- i18n-audit
- migration-safety-audit
- navigation-deeplink-audit
- observability-coverage-audit
- offline-sync-audit
- performance-audit
- privacy-rls-storage-audit
- push-notification-audit
- release-governance-audit
- secrets-and-env-audit
- testing-quality-audit

### Orchestration and gates

- audit-triage-orchestrator
- feature-ship-readiness
- screen-system-migrator

### Reference skills

- maestro-skill
- supabase-powersync-data-layer

## Start here

1. `SKILL_SELECTION_MATRIX.md` — choose the right skill.
2. `COMMAND_CATALOG.json` — machine-readable command templates.
3. `SKILL_CONTRACT_INDEX.json` — per-skill contracts and playbooks.
4. `REPO_CONTEXT.md` and `REPO_HOTSPOTS_BY_SKILL.md` — grounded repo paths.
5. Selected skill's `references/skill-contract.json` and `references/operating-playbook.md`.

## After changing skills

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root . --write
node .agents/skills/_tools/build-claude-skills.mjs --root .
node .agents/skills/tests/validate_skill_suite.js --root .
```

## Maintenance

Use `MAINTENANCE_GUIDE.md` for cleanup, validation, generated mirror, and suppression policy.
