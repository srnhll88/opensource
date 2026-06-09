# Screen System Migrator Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `features/<feature>/SCREEN_MIGRATION.md` — feature-local migration baseline if the feature ships screens
2. Read `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` — canonical ownership of Screen and other DSv2 shells
3. Read `design-system-v2/components/screen/index.ts` — templated shell exports the repo wants to standardize on
4. Read `design-system-v2/components/screen/SCREEN_COMPONENT_REFACTOR_SPEC.md` — template behavior and intended usage
5. Read `docs/DESIGN_SYSTEM.md` — repo-wide UI guidance for canonical screens and templates

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — actual screen implementations that need reconciliation with the migration doc
- `features/<feature>/components/**` — shared screen helpers that may hide shell drift
- `design-system-v2/components/screen/**` — templates the migrator may recommend as the target shell
- `design-system-v2/components/**` — canonical Screen and DSv2 wrappers

## Triage questions

- does the feature already track migration status in SCREEN_MIGRATION.md?
- did the patch change screen shells, templates, or shared UI wrappers?
- should the migration summary immediately trigger design-system or accessibility reruns?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the migration plan respects the feature-local SCREEN_MIGRATION.md when that file exists
- confirm canonical Screen targets are not accidentally migrated onto a template that removes required behavior
- confirm changed-only focus mode is used for patch reruns so large historical migrations do not obscure the current diff

## Boundaries and false-positive guards

- do not treat scan-only output as stronger than an up-to-date SCREEN_MIGRATION.md unless the doc is obviously stale
- preserve changed-files focus mode for narrow patch reviews to avoid reopening the whole migration backlog
- hand off into design-system compatibility and accessibility once the migration target is known

## Canonical command templates

### Feature-scoped

node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=tasks --output=.tmp/screen-migration/tasks

### Patch-scoped rerun

node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --focus-changed-only --output=.tmp/screen-migration/tasks-patch

### Advanced or escalation

node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature-dir=features/tasks --refresh --limit=20 --output=.tmp/screen-migration/tasks-refresh

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/screen-system-migrator/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#screen-system-migrator`
