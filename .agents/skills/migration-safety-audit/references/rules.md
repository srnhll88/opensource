# migration-safety-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: migration-safety-audit
- Rule count: 3

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| MIG-SAFE-001 | error | migration | no | Table declared in client schema is missing from sync-rules.yaml configuration. |
| MIG-SAFE-002 | error | migration | no | Destructive or breaking SQL statement detected in database migration files. |
| MIG-SAFE-003 | warn | migration | no | Potential client-server schema drift between PowerSync schema and sync rules. |

## Rule details

### MIG-SAFE-001

- Severity: error
- Category: migration
- Supports fix plan: no
- Source: .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js:19
- Summary: Table declared in client schema is missing from sync-rules.yaml configuration.
- Remediation: Add corresponding sync rules inside database/sync-rules/sync-rules.yaml to ensure client gets data.

### MIG-SAFE-002

- Severity: error
- Category: migration
- Supports fix plan: no
- Source: .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js:27
- Summary: Destructive or breaking SQL statement detected in database migration files.
- Remediation: Avoid DROP TABLE, DROP COLUMN, TRUNCATE, or RENAME in migration scripts for live systems. Use additive, backward-compatible migrations instead.

### MIG-SAFE-003

- Severity: warn
- Category: migration
- Supports fix plan: no
- Source: .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js:35
- Summary: Potential client-server schema drift between PowerSync schema and sync rules.
- Remediation: Ensure every table synced in sync-rules.yaml is registered in database/schema.ts (and vice versa) so the client SQLite schema stays consistent.

