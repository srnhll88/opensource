# Migration Safety Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `database/schema.ts` — client database schema definition
2. Read `database/sync-rules/sync-rules.yaml` — synchronizer rules mapping

## Repo hotspots to inspect first

- `database/sync-rules/sync-rules.yaml` — defines tables synchronizing with server
- `database/schema.ts` — contains all client table definitions registered
- `supabase/migrations/` — location of SQL migration script files

## Triage questions

- did the patch drop database objects?
- are newly added client schema tables missing from `sync-rules.yaml`?
- does any table depend on another table that is synced later in the sync order?

## Recommended execution rhythm

1. Scan files with `run_migration_safety_audit.js` to ensure sync mapping matches active tables.
2. Verify that database migrations do not perform destructive actions on active columns.

## Manual verification after fixes

- run `supabase db test` if tests are configured locally.
- execute migrations locally on clean database instances to verify constraint checks.

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/migration-safety-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#migration-safety-audit`
