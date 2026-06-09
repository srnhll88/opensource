# Observability Coverage Audit

This skill provides automated static scanning of try/catch blocks, console logging calls, and Sentry tracking APIs to ensure comprehensive observability coverage and proper diagnostic logs discipline.

## Key Checks

- **Swallowed Exception (`OBS-COV-001`)**: Checks for empty catch blocks or catch blocks that don't log errors or rethrow them.
- **Raw Console Usage (`OBS-COV-002`)**: Detects direct calls to `console.log`, `console.warn`, or `console.error` (except inside the shared logger itself).
- **Missing Crash Boundaries (`OBS-COV-003`)**: Flags screen components or layout containers that lack error boundary coverage or telemetry hooks.
- **PowerSync Telemetry Gaps (`OBS-COV-004`)**: Ensures connector synchronization errors are caught and dispatched to the logger or Sentry.

## Usage

Run the auditor via Node CLI:

```bash
node .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js --output=.tmp/observability-coverage/report.json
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
