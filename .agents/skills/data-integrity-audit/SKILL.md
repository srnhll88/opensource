---
name: data-integrity-audit
description: audit feature and shared code for data correctness risks such as lossy parsing, silent coercion, unstable ids, null handling mistakes, and schema-shape drift. use when touching repositories, services, migrations, transforms, or reducers that shape persisted data.
---

# Data Integrity Audit

## Mission

Static scanner for correctness issues in parsing, coercion, IDs, and schema-shaping logic.

## Use this skill when

- a patch changes services, repositories, mapping code, migrations, or validation helpers
- feature data is added or refactored and you need a deterministic correctness pass
- manual QA has found duplicate, truncated, or mis-shaped records and you need code-level suspects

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
node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --feature=tasks --output=.tmp/data-integrity/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --dirs=features/tasks,shared/contracts --changed-files-file=.tmp/changed-files.txt --output=.tmp/data-integrity/tasks-patch.json --emit-fix-plan
```

### Advanced or escalation path

```bash
node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/data-integrity/tasks-suppressions.json --output=.tmp/data-integrity/tasks-governed.json
```

## Inputs this skill expects

- feature data services, hooks, reducers, and mapping utilities
- shared contracts and parsing utilities reused by the feature
- optional suppression ledger for governed exceptions

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON for safe coercion-related edits such as parseInt radix normalization
- optional suppression ledger JSON for governed debt tracking

- Primary entrypoint: `.agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js`

## Repo-specific triage questions

- did the patch change parsing, coercion, repository writes, or schema-shaping logic?
- does manual QA describe duplicates, missing rows, or malformed records that point at code-level shaping bugs?
- should security or offline-sync review run too because the same data path also changed writes or replication boundaries?

## Manual verification after fixes

- confirm IDs, timestamps, parseInt/Number coercions, and enum mappings stay stable across read and write paths
- confirm list sorting, dedupe, and mapping code do not silently truncate or overwrite records
- confirm any safe fix-plan suggestions still preserve the intended domain semantics before applying them

## Boundaries and false-positive guards

- do not flag intentionally lossy view-model formatting as a persistence-layer corruption issue
- prefer patch scope when only a mapper or validation helper changed so unrelated legacy services do not dominate the report
- escalate into the data-layer architecture skill when the root problem is ownership drift rather than a local bug

## Follow-up skill chain

- `feature-security-audit`
- `supabase-powersync-data-layer`
- `audit-triage-orchestrator`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
