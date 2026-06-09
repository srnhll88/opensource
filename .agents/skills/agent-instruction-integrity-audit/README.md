# Agent Instruction Integrity Audit

Audit AI-agent instructions, generated Claude wrappers, cross-agent rule drift, stale paths, and contradictory repo guidance.

## Key checks

- **AGT-INT-001**: bad Claude skill generator path
- **AGT-INT-002**: locale contract drift
- **AGT-INT-003**: non-portable instruction paths
- **AGT-INT-004**: source-of-truth drift
- **AGT-INT-005**: legacy path claims

## Usage

```bash
node .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js --root . --output=.tmp/agent-instruction-integrity-audit.json
node .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js --root . --changed-files-file=.tmp/changed-files.txt --output=.tmp/agent-instruction-integrity-audit-patch.json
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
