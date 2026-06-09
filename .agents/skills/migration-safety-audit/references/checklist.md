# migration-safety-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [MIG-SAFE-001] Table declared in client schema is missing from sync-rules.yaml configuration.
  - Expected fix: Add corresponding sync rules inside database/sync-rules/sync-rules.yaml to ensure client gets data.
- [MIG-SAFE-002] Destructive or breaking SQL statement detected in database migration files.
  - Expected fix: Avoid DROP TABLE, DROP COLUMN, TRUNCATE, or RENAME in migration scripts for live systems. Use additive, backward-compatible migrations instead.

## Warning review

- [MIG-SAFE-003] Potential client-server schema drift between PowerSync schema and sync rules.
  - Expected fix: Ensure every table synced in sync-rules.yaml is registered in database/schema.ts (and vice versa) so the client SQLite schema stays consistent.

