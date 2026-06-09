# Repo-Aware Skills Suite (`.agents/skills`)

This folder is the repo-aware audit + reference skills suite for this project (the Expo Local-First Starter Kit: React Native / Expo SDK 52, PowerSync + Supabase, design-system-v2, local-first sync).

It provides deterministic static scanners (accessibility, i18n, data-integrity, design-system compatibility, offline-sync, performance, testing-quality, feature-security, feature-deep), feature-level gates (ship-readiness, triage orchestrator, screen-system migrator), and reference skills (supabase/powersync data layer, maestro E2E).

> **Grounding note:** this suite was re-grounded to the real repo tree. It targets `features/tasks` (the one product feature) plus `auth/` and `notifications/`. It does **not** assume `games/`, `gamesnew/`, `server/`, `ui_latest/`, `shared/templates/`, or extra feature folders — those do not exist here. See `REPO_CONTEXT.md`.

## Included skills

- accessibility-audit
- audit-triage-orchestrator
- data-integrity-audit
- design-system-compat-auditor
- feature-deep-audit
- feature-security-audit
- feature-ship-readiness
- i18n-audit
- maestro-skill (reference / E2E)
- offline-sync-audit
- performance-audit
- screen-system-migrator
- supabase-powersync-data-layer (reference)
- testing-quality-audit

## Relationship to other agent surfaces

This suite lives under `.agents/skills/`. If you also maintain Cursor rules (`.cursorrules`) or a Claude Code skills folder (`.claude/skills/`), keep them in sync with this suite rather than forking divergent copies. A generated Claude Code mirror is provided under `.claude/skills/`.

## Start here

1. Read `SKILL_SELECTION_MATRIX.md` for a fast human chooser.
2. Read `SKILL_CONTRACT_INDEX.json` to map a patch or feature to the correct skill.
3. Read `COMMAND_CATALOG.json` for machine-readable command templates.
4. Read `REPO_HOTSPOTS_BY_SKILL.md` and the selected skill's `references/operating-playbook.md` before changing code.
5. Read `END_TO_END_WORKFLOWS.md` for the recommended review sequences.
6. Read `REPORT_CONSUMPTION_GUIDE.md` if automation needs to parse outputs.
7. Run `node .agents/skills/tests/validate_skill_suite.js --root <repo-root>` after any change.

## Validation

Run from the repo root:

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root <repo-root> --check
node .agents/skills/tests/run_fixture_contracts.js --root <repo-root> --report .tmp/fixture-contracts.json
node .agents/skills/tests/run_doc_contracts.js --root <repo-root> --report .tmp/doc-contracts.json
node .agents/skills/tests/validate_command_catalog.js --root <repo-root>
node .agents/skills/tests/validate_skill_contracts.js --root <repo-root>
node .agents/skills/tests/validate_repo_hotspots.js --root <repo-root>
node .agents/skills/tests/validate_skill_suite.js --root <repo-root>
```

The full validator treats `exit=2` as acceptable for report flows that intentionally surface blockers. It fails when a skill crashes, cannot find the repo root, violates its command or documentation contract, or regresses the hardened inline behaviors.
