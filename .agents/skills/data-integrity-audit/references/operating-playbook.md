# Data Integrity Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `database/schema.ts` — the canonical top-level schema registration for the app
2. Read `database/schemas/` — feature tables and record-shape declarations used by local-first flows
3. Read `database/sync-rules/sync-rules.yaml` — replication boundaries that often explain data drift
4. Read `supabase/functions/` — server-side code paths that may shape or coerce records before sync

## Repo hotspots to inspect first

- `features/<feature>/services/**` — service code usually contains parsing, coercion, and merge logic
- `features/<feature>/schemas/**` — feature-local schema or validation helpers
- `features/<feature>/types/**` — type contracts that can drift from runtime shaping
- `supabase/**` — schema and SQL assets when the patch touches database boundaries
- `database/**` — shared schema, migration, and repository helpers used by many features

## Triage questions

- did the patch change parsing, coercion, repository writes, or schema-shaping logic?
- does manual QA describe duplicates, missing rows, or malformed records that point at code-level shaping bugs?
- should security or offline-sync review run too because the same data path also changed writes or replication boundaries?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm IDs, timestamps, parseInt/Number coercions, and enum mappings stay stable across read and write paths
- confirm list sorting, dedupe, and mapping code do not silently truncate or overwrite records
- confirm any safe fix-plan suggestions still preserve the intended domain semantics before applying them

## Boundaries and false-positive guards

- do not flag intentionally lossy view-model formatting as a persistence-layer corruption issue
- prefer patch scope when only a mapper or validation helper changed so unrelated legacy services do not dominate the report
- escalate into the data-layer architecture skill when the root problem is ownership drift rather than a local bug

## Canonical command templates

### Feature-scoped

node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --feature=tasks --output=.tmp/data-integrity/tasks.json

### Patch-scoped rerun

node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --dirs=features/tasks,shared/contracts --changed-files-file=.tmp/changed-files.txt --output=.tmp/data-integrity/tasks-patch.json --emit-fix-plan

### Advanced or escalation

node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/data-integrity/tasks-suppressions.json --output=.tmp/data-integrity/tasks-governed.json

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/data-integrity-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#data-integrity-audit`
