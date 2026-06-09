# release-governance-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [REL-GOV-001] CODEOWNERS is missing or does not cover critical repo surfaces.
  - Expected fix: Add CODEOWNERS entries for app, database, security, CI, and agent suite surfaces.
- [REL-GOV-003] Release automation configuration missing.
  - Expected fix: Keep release-please config and manifest in sync.

## Warning review

- [REL-GOV-002] Dependabot configuration missing or incomplete.
  - Expected fix: Configure package-ecosystem updates for npm and GitHub Actions.
- [REL-GOV-004] Community health file missing.
  - Expected fix: Add or maintain README, LICENSE, SECURITY, SUPPORT, CONTRIBUTING, and CODE_OF_CONDUCT.
- [REL-GOV-005] Changelog or release notes may be stale.
  - Expected fix: Update CHANGELOG or ensure release automation owns it.

