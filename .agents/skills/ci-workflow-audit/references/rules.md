# ci-workflow-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: ci-workflow-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| CI-WF-001 | error | gates | no | A required CI quality gate is not wired into any GitHub Actions workflow. |
| CI-WF-002 | warn | supply-chain | no | A third-party GitHub Action is not pinned to a full-length commit SHA. |
| CI-WF-003 | error | secrets | no | A possible hardcoded credential was detected in a workflow file. |
| CI-WF-004 | warn | permissions | no | Workflow does not declare an explicit least-privilege permissions block. |

## Rule details

### CI-WF-001

- Severity: error
- Category: gates
- Supports fix plan: no
- Source: .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js:25
- Summary: A required CI quality gate is not wired into any GitHub Actions workflow.
- Remediation: Add the missing gate (lint, typecheck, test, e2e, i18n:check, perf:check) as a CI step so regressions are blocked before merge.

### CI-WF-002

- Severity: warn
- Category: supply-chain
- Supports fix plan: no
- Source: .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js:33
- Summary: A third-party GitHub Action is not pinned to a full-length commit SHA.
- Remediation: Pin actions to an immutable 40-character commit SHA (e.g. uses: owner/repo@<sha>) to prevent supply-chain tampering via moved tags.

### CI-WF-003

- Severity: error
- Category: secrets
- Supports fix plan: no
- Source: .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js:41
- Summary: A possible hardcoded credential was detected in a workflow file.
- Remediation: Move the value into encrypted repository/organization secrets and reference it via the secrets.* context instead of inlining it.

### CI-WF-004

- Severity: warn
- Category: permissions
- Supports fix plan: no
- Source: .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js:49
- Summary: Workflow does not declare an explicit least-privilege permissions block.
- Remediation: Add a top-level permissions: block (e.g. permissions: contents: read) so the workflow does not inherit broad default GITHUB_TOKEN scopes.

