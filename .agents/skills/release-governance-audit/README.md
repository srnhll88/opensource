# Release Governance Audit

Audit repository release automation, CODEOWNERS, dependency update policy, changelog freshness, and community-health files.

## Key checks

- **REL-GOV-001**: ownership gaps
- **REL-GOV-002**: dependabot gaps
- **REL-GOV-003**: release automation gaps
- **REL-GOV-004**: community health gaps
- **REL-GOV-005**: changelog freshness

## Usage

```bash
node .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js --root . --output=.tmp/release-governance-audit.json
node .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js --root . --changed-files-file=.tmp/changed-files.txt --output=.tmp/release-governance-audit-patch.json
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
