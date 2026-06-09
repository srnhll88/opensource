# observability-coverage-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: observability-coverage-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| OBS-COV-001 | warn | observability | no | Swallowed exception: empty catch block detected. |
| OBS-COV-002 | warn | observability | no | Direct console.* logging usage detected. |
| OBS-COV-003 | warn | observability | no | Screen component lacks ErrorBoundary wrap or Sentry wrapper. |
| OBS-COV-004 | warn | observability | no | PowerSync replication/connector error handling omission. |

## Rule details

### OBS-COV-001

- Severity: warn
- Category: observability
- Supports fix plan: no
- Source: .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js:21
- Summary: Swallowed exception: empty catch block detected.
- Remediation: Ensure catch blocks log the exception via custom logger / Sentry, or rethrow the error.

### OBS-COV-002

- Severity: warn
- Category: observability
- Supports fix plan: no
- Source: .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js:29
- Summary: Direct console.* logging usage detected.
- Remediation: Use the custom namespaced logger (e.g. logger.info or logger.error) instead of raw console statements to ensure log level filters and redactions are respected.

### OBS-COV-003

- Severity: warn
- Category: observability
- Supports fix plan: no
- Source: .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js:37
- Summary: Screen component lacks ErrorBoundary wrap or Sentry wrapper.
- Remediation: Wrap main screens with ErrorBoundary or use Sentry.withErrorBoundary for crash tracking.

### OBS-COV-004

- Severity: warn
- Category: observability
- Supports fix plan: no
- Source: .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js:45
- Summary: PowerSync replication/connector error handling omission.
- Remediation: Ensure try/catch and logging wraps all PowerSync remote upload/download replication operations.

