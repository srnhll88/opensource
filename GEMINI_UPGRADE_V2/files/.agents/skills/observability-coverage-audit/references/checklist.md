# observability-coverage-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Warning review

- [OBS-COV-001] Swallowed exception: empty catch block detected.
  - Expected fix: Ensure catch blocks log the exception via custom logger / Sentry, or rethrow the error.
- [OBS-COV-002] Direct console.* logging usage detected.
  - Expected fix: Use the custom namespaced logger (e.g. logger.info or logger.error) instead of raw console statements to ensure log level filters and redactions are respected.
- [OBS-COV-003] Screen component lacks ErrorBoundary wrap or Sentry wrapper.
  - Expected fix: Wrap main screens with ErrorBoundary or use Sentry.withErrorBoundary for crash tracking.
- [OBS-COV-004] PowerSync replication/connector error handling omission.
  - Expected fix: Ensure try/catch and logging wraps all PowerSync remote upload/download replication operations.

