# Migration Safety Audit

This skill provides automated static scanning of your database migrations and sync configurations to protect local-first database integrity and prevent client-server synchronization crashes.

## Key Checks

- **Table Sync Check (`MIG-SAFE-001`)**: Ensures that every table registered in client schemas (`database/schemas/`) has corresponding sync rules configured in `sync-rules.yaml`.
- **Destructive Migrations (`MIG-SAFE-002`)**: Scans server-side migrations (`supabase/migrations/*.sql`) for destructive SQL statements (`DROP COLUMN`, `DROP TABLE`, etc.) that will break existing clients.
- **Client Schema Drift (`MIG-SAFE-003`)**: Warns about potential column discrepancies or schema definition mismatch between client and server code.

## Usage

Run the auditor via Node CLI:

```bash
node .agents/skills/migration-safety-audit/scripts/run_migration_safety_audit.js --output=.tmp/migration-safety/report.json
```

## Companions

- `references/skill-contract.json`
- `references/operating-playbook.md`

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
