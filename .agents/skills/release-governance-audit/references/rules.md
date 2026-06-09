# release-governance-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: release-governance-audit
- Rule count: 5

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| REL-GOV-001 | error | ownership | no | CODEOWNERS is missing or does not cover critical repo surfaces. |
| REL-GOV-002 | warn | dependencies | no | Dependabot configuration missing or incomplete. |
| REL-GOV-003 | error | release | no | Release automation configuration missing. |
| REL-GOV-004 | warn | community | no | Community health file missing. |
| REL-GOV-005 | warn | changelog | no | Changelog or release notes may be stale. |

## Rule details

### REL-GOV-001

- Severity: error
- Category: ownership
- Supports fix plan: no
- Source: .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js:22
- Summary: CODEOWNERS is missing or does not cover critical repo surfaces.
- Remediation: Add CODEOWNERS entries for app, database, security, CI, and agent suite surfaces.

### REL-GOV-002

- Severity: warn
- Category: dependencies
- Supports fix plan: no
- Source: .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js:23
- Summary: Dependabot configuration missing or incomplete.
- Remediation: Configure package-ecosystem updates for npm and GitHub Actions.

### REL-GOV-003

- Severity: error
- Category: release
- Supports fix plan: no
- Source: .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js:24
- Summary: Release automation configuration missing.
- Remediation: Keep release-please config and manifest in sync.

### REL-GOV-004

- Severity: warn
- Category: community
- Supports fix plan: no
- Source: .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js:25
- Summary: Community health file missing.
- Remediation: Add or maintain README, LICENSE, SECURITY, SUPPORT, CONTRIBUTING, and CODE_OF_CONDUCT.

### REL-GOV-005

- Severity: warn
- Category: changelog
- Supports fix plan: no
- Source: .agents/skills/release-governance-audit/scripts/run_release_governance_audit.js:26
- Summary: Changelog or release notes may be stale.
- Remediation: Update CHANGELOG or ensure release automation owns it.

