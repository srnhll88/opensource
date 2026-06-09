---
name: migration-safety-audit
description: audit database migrations and sync rules configuration for destructive operations, table mismatch between client schema and sync rules, and dependency-order violations. Use when adding migrations, changing schemas, or modifying sync rules.
---

# Migration Safety Audit

## Mission

Static database schema and sync rules compatibility scanner to prevent runtime local-first drift and sync failures.

## Use this skill when

- a patch updates Postgres SQL migration scripts under `supabase/migrations/`
- a client-side database schema changes in `database/schemas/`
- synchronization rules in `database/sync-rules/sync-rules.yaml` are updated

## Read first in this repo

1. Read `database/schema.ts` — local SQLite table configuration
2. Read `database/sync-rules/sync-rules.yaml` — PowerSync synchronizer setup

## Repo hotspots to inspect first

- `database/sync-rules/sync-rules.yaml` — synchronization definitions
- `database/schemas/*.schema.ts` — client database fields definitions
- `supabase/migrations/*.sql` — database server schema updates

## Investigation flow

1. Parse client database table names and fields.
2. Confirm all defined tables are properly exposed in `sync-rules.yaml`.
3. Check migrations SQL files for non-additive, destructive actions.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js --output=.tmp/migration-safety/report.json
```

### Patch-scoped run

```bash
node .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/migration-safety/report-patch.json
```

## Inputs this skill expects

- `database/schemas/*.ts`
- `database/sync-rules/sync-rules.yaml`
- `supabase/migrations/*.sql`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js`

## Repo-specific triage questions

- does the new migration drop any existing database tables or columns?
- are all tables listed in the client-side schema exposed in the sync rules?
- are migration files ordered chronologically without dependency loops?

## Manual verification after fixes

- run `supabase db lint` to check SQL formatting
- verify local migration run against a clean test container

## Boundaries and false-positive guards

- ignore table drops of temporary staging tables or tables explicitly excluded from synchronization
- ignore column deletions on table fields that have never been synchronized to the client

## Follow-up skill chain

- `data-integrity-audit`
- `offline-sync-audit`
- `audit-triage-orchestrator`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.


## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
