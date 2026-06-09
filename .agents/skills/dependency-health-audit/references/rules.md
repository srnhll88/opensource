# dependency-health-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: dependency-health-audit
- Rule count: 3

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| DEP-HLTH-001 | error | dependencies | no | Unpinned dependency version (declared as * or latest) in package.json. |
| DEP-HLTH-002 | warn | dependencies | no | Duplicate dependency declaration in both dependencies and devDependencies. |
| DEP-HLTH-003 | error | dependencies | no | Copyleft dependency violating project compliance policy. |

## Rule details

### DEP-HLTH-001

- Severity: error
- Category: dependencies
- Supports fix plan: no
- Source: .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js:16
- Summary: Unpinned dependency version (declared as * or latest) in package.json.
- Remediation: Pin the package version to a stable release to ensure deterministic builds.

### DEP-HLTH-002

- Severity: warn
- Category: dependencies
- Supports fix plan: no
- Source: .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js:24
- Summary: Duplicate dependency declaration in both dependencies and devDependencies.
- Remediation: Remove the package from one of the lists to prevent caching or lockfile resolution conflicts.

### DEP-HLTH-003

- Severity: error
- Category: dependencies
- Supports fix plan: no
- Source: .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js:32
- Summary: Copyleft dependency violating project compliance policy.
- Remediation: Avoid copyleft licensed dependencies (GPL, AGPL) unless explicitly approved.

