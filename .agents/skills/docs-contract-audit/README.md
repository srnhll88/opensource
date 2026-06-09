# Docs Contract Audit

Audit README, docs, and AI instructions for command/path drift and architecture claims that no longer match the repository.

## Key checks

- **DOC-CON-001**: missing documented npm script
- **DOC-CON-002**: missing documented path
- **DOC-CON-003**: architecture contradiction
- **DOC-CON-004**: docs freshness risk

## Usage

```bash
node .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js --root . --output=.tmp/docs-contract-audit.json
node .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js --root . --changed-files-file=.tmp/changed-files.txt --output=.tmp/docs-contract-audit-patch.json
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
