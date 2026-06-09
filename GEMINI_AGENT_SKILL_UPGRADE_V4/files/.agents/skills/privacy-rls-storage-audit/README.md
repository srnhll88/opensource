# Privacy RLS Storage Audit

Audit Supabase row-level-security, storage bucket privacy, service-role exposure, and PII logging risks.

## Key checks

- **PRV-RLS-001**: missing RLS enablement
- **PRV-RLS-002**: broad RLS policy
- **PRV-RLS-003**: service role leakage
- **PRV-RLS-004**: public storage bucket
- **PRV-RLS-005**: PII logging

## Usage

```bash
node .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js --root . --output=.tmp/privacy-rls-storage-audit.json
node .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js --root . --changed-files-file=.tmp/changed-files.txt --output=.tmp/privacy-rls-storage-audit-patch.json
```

## CLI options and suppressions

- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing changed files.
- `--suppressions`: Path to a JSON governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

## Output contract

Emits JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, artifactPaths, documentationPaths, and repoSignals.

## Companions

- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)
- Generated rule catalog: [rule-catalog.json](references/rule-catalog.json)
