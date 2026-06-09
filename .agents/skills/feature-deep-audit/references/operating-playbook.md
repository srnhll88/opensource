# Feature Deep Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `auth/constants/featureRegistry.ts` — feature registration and ownership metadata used by readiness flows
2. Read `features/<feature>/SCREEN_MIGRATION.md` — UI migration evidence if the feature also owns screens
3. Read `features/<feature>/services/**` — service layer where cross-cutting complexity usually accumulates
4. Read `features/<feature>/hooks/**` — state and data-fetch orchestration

## Repo hotspots to inspect first

- `features/<feature>/services/**` — async workflows, persistence, sync, and orchestration boundaries
- `features/<feature>/hooks/**` — stateful hooks that can hide stale closures or duplicated side effects
- `features/<feature>/stores/**` — persistent or derived state containers when present
- `features/<feature>/schemas/**` — schema and record-shape dependencies that deepen architecture risk
- `features/<feature>/screens/**` — entry surfaces that reveal cross-layer drift

## Triage questions

- is the feature a data-bearing surface with services, hooks, stores, or offline state?
- did readiness or triage select deep-audit as the next escalation?
- would a structural report help more than a narrow rule-based scanner for this patch?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the feature still has a single clear owner for state, persistence, and side effects after the refactor
- confirm service, hook, and store layers are not duplicating transformations or network decisions
- confirm any follow-up migration or readiness recommendations reflect the actual feature boundaries

## Boundaries and false-positive guards

- do not treat thin presentational components as architectural drift unless they also own state or data writes
- use changed-files scope when a focused patch touched only part of a large feature
- escalate into security or data-layer skills when the report identifies cross-cutting issues outside the deep audit remit

## Canonical command templates

### Feature-scoped

node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=tasks --output=.tmp/deep-audit/tasks

### Patch-scoped rerun

node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --output=.tmp/deep-audit/tasks-patch

### Advanced or escalation

node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature-dir=features/tasks --fail-on=medium --output=.tmp/deep-audit/tasks-strict

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/feature-deep-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#feature-deep-audit`
