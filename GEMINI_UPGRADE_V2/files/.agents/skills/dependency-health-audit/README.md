# Dependency Health Audit

This skill provides automated static scanning of `package.json` configurations to ensure version locking and license compliance.

## Key Checks

- **Unpinned Dependencies (`DEP-HLTH-001`)**: Flags package ranges declared with `*` or `latest`.
- **Duplicate Declarations (`DEP-HLTH-002`)**: Warns if a package is declared multiple times or in both dependencies and devDependencies.
- **License Allowlist (`DEP-HLTH-003`)**: Flags dependencies matching copyleft licenses (GPL/AGPL) that violate compliance policies.

## Usage

```bash
node .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js --output=.tmp/deps-audit/report.json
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
