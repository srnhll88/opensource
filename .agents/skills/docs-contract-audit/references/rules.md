# docs-contract-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: docs-contract-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| DOC-CON-001 | error | commands | no | Documented npm script does not exist in package.json. |
| DOC-CON-002 | warn | paths | no | Docs reference a repo path that does not exist. |
| DOC-CON-003 | error | architecture | no | Docs conflict with canonical local-first architecture rules. |
| DOC-CON-004 | warn | freshness | no | Important generated docs may need regeneration after schema or command changes. |

## Rule details

### DOC-CON-001

- Severity: error
- Category: commands
- Supports fix plan: no
- Source: .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js:29
- Summary: Documented npm script does not exist in package.json.
- Remediation: Fix the docs or add the script.

### DOC-CON-002

- Severity: warn
- Category: paths
- Supports fix plan: no
- Source: .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js:30
- Summary: Docs reference a repo path that does not exist.
- Remediation: Update the path or mark it explicitly absent.

### DOC-CON-003

- Severity: error
- Category: architecture
- Supports fix plan: no
- Source: .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js:31
- Summary: Docs conflict with canonical local-first architecture rules.
- Remediation: Align docs with PowerSync/local SQLite as the app data path.

### DOC-CON-004

- Severity: warn
- Category: freshness
- Supports fix plan: no
- Source: .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js:32
- Summary: Important generated docs may need regeneration after schema or command changes.
- Remediation: Run docs generation/verification and update committed docs.

