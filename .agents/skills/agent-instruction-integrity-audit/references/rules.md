# agent-instruction-integrity-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: agent-instruction-integrity-audit
- Rule count: 5

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| AGT-INT-001 | error | generator | no | Claude wrapper references a non-existent skill generator path. |
| AGT-INT-002 | error | locales | no | Instruction surface does not preserve the canonical en/tr/es/ar locale contract. |
| AGT-INT-003 | warn | paths | no | Instruction surface contains stale absolute file:// paths or non-portable local paths. |
| AGT-INT-004 | error | source-of-truth | no | Claude skill mirror appears to be hand-edited or missing canonical source warning. |
| AGT-INT-005 | warn | stale-claims | no | Instruction references absent legacy folders. |

## Rule details

### AGT-INT-001

- Severity: error
- Category: generator
- Supports fix plan: no
- Source: .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js:22
- Summary: Claude wrapper references a non-existent skill generator path.
- Remediation: Use .agents/skills/_tools/build-claude-skills.mjs and regenerate Claude skills.

### AGT-INT-002

- Severity: error
- Category: locales
- Supports fix plan: no
- Source: .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js:23
- Summary: Instruction surface does not preserve the canonical en/tr/es/ar locale contract.
- Remediation: Update the instruction file to mention all four supported locales.

### AGT-INT-003

- Severity: warn
- Category: paths
- Supports fix plan: no
- Source: .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js:24
- Summary: Instruction surface contains stale absolute file:// paths or non-portable local paths.
- Remediation: Use repo-relative paths only.

### AGT-INT-004

- Severity: error
- Category: source-of-truth
- Supports fix plan: no
- Source: .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js:25
- Summary: Claude skill mirror appears to be hand-edited or missing canonical source warning.
- Remediation: Regenerate .claude/skills from .agents/skills.

### AGT-INT-005

- Severity: warn
- Category: stale-claims
- Supports fix plan: no
- Source: .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js:26
- Summary: Instruction references absent legacy folders.
- Remediation: Remove fictional path claims and ground guidance in the current repo tree.

