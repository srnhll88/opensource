# Design System Compatibility Auditor Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `.ui-audit-config.json` — repo policy for UI audit ownership, allowlists, and compatibility rules
2. Read `.ui-baseline.json` — existing baseline contract for gate-mode comparisons
3. Read `docs/DESIGN_SYSTEM.md` — the canonical UI guide the repo README points to
4. Read `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` — source of truth for DSv2 ownership and canonical imports
5. Read `design-system-v2/components/screen/index.ts` — the exported shared screen templates the repo wants to preserve

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — screen shells and layout surfaces that most often drift from DSv2 policy
- `features/<feature>/components/**` — feature-local components likely to bypass shared primitives
- `design-system-v2/components/**` — canonical DSv2 imports and wrappers
- `design-system-v2/components/screen/**` — template shells that should replace ad-hoc screen scaffolding
- `features/<feature>/SCREEN_MIGRATION.md` — feature-local migration baseline when it exists

## Triage questions

- is the patch changing shell components, template adoption, DSv2 imports, or theme tokens?
- does the feature already have SCREEN_MIGRATION.md or a UI guide section that should override generic advice?
- should the compatibility report immediately chain into accessibility or performance work?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the patch uses the canonical screen shell or template instead of a near-duplicate wrapper
- confirm theme tokens, spacing, typography, and import paths match the ownership map after fixes
- confirm any safe fix-plan edits do not conflict with an in-progress screen migration plan

## Boundaries and false-positive guards

- do not migrate a screen away from canonical Screen when the migration doc explicitly says it should stay on Screen
- respect governed suppressions only when they include owner, reason, expiry, and scope
- rerun against changed files and the same baseline so gate-mode comparisons stay deterministic

## Canonical command templates

### Feature-scoped

node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=report --dirs=features/tasks --output=.tmp/design-system/tasks.json

### Patch-scoped rerun

node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=gate --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --baseline=.ui-baseline.json --output=.tmp/design-system/tasks-patch.json --emit-fix-plan

### Advanced or escalation

node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=gate --dirs=features/tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/design-system/tasks-suppressions.json --output=.tmp/design-system/tasks-governed.json --emit-fix-plan

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/design-system-compat-auditor/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#design-system-compat-auditor`
