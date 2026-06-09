---
name: screen-system-migrator
description: summarize one feature’s screen migration state, template candidates, canonical screen targets, and remaining legacy shells. use before or during screen-system migration work and whenever ui readiness needs evidence from SCREEN_MIGRATION.md plus actual scans.
---

# Screen System Migrator

## Mission

Feature screen migration summarizer that reconciles SCREEN_MIGRATION.md with actual screen files.

## Use this skill when

- a feature is migrating screens into shared templates or canonical Screen shells
- readiness wants proof that SCREEN_MIGRATION.md matches the real feature state
- a UI refactor needs a prioritized list of legacy shells and template candidates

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

## Investigation flow

1. Resolve the smallest feature, directory, or changed-files scope that still represents the current patch.
2. Read the repo artifacts listed above before trusting the skill output.
3. Run the feature-scoped command for discovery, then rerun the patch-scoped command once the fix surface is smaller.
4. Preserve `--root`, `--changed-files`, and `--changed-files-file` on reruns whenever the skill supports them so outputs stay comparable.
5. Chain into the listed follow-up skills when the report shows the root cause is in another domain.

## Standard command paths

All executable commands can also be launched from outside the repo cwd with `--root=/path/to/repo` or `--root /path/to/repo`.

### Feature-scoped run

```bash
node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=tasks --output=.tmp/screen-migration/tasks
```

### Patch-scoped rerun

```bash
node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --focus-changed-only --output=.tmp/screen-migration/tasks-patch
```

### Advanced or escalation path

```bash
node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature-dir=features/tasks --refresh --limit=20 --output=.tmp/screen-migration/tasks-refresh
```

## Inputs this skill expects

- features/<feature>/SCREEN_MIGRATION.md when present
- actual screen files under the feature directory
- shared template exports and DSv2 ownership notes

## Output contract

- JSON and Markdown reports with reportVersion, skillId, suiteContractVersion, featureSource, focusMode, changedSummary, governance, and artifactPaths metadata
- candidate screen lists for templating or canonical Screen migration
- deterministic diffs between documented and scanned state

- Primary entrypoint: `.agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js`

## Repo-specific triage questions

- does the feature already track migration status in SCREEN_MIGRATION.md?
- did the patch change screen shells, templates, or shared UI wrappers?
- should the migration summary immediately trigger design-system or accessibility reruns?

## Manual verification after fixes

- confirm the migration plan respects the feature-local SCREEN_MIGRATION.md when that file exists
- confirm canonical Screen targets are not accidentally migrated onto a template that removes required behavior
- confirm changed-only focus mode is used for patch reruns so large historical migrations do not obscure the current diff

## Boundaries and false-positive guards

- do not treat scan-only output as stronger than an up-to-date SCREEN_MIGRATION.md unless the doc is obviously stale
- preserve changed-files focus mode for narrow patch reviews to avoid reopening the whole migration backlog
- hand off into design-system compatibility and accessibility once the migration target is known

## Follow-up skill chain

- `design-system-compat-auditor`
- `accessibility-audit`
- `feature-ship-readiness`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/migration-checklist.md`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
