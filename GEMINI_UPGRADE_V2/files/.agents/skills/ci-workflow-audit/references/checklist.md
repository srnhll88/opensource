# ci-workflow-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [CI-WF-001] A required CI quality gate is not wired into any GitHub Actions workflow.
  - Expected fix: Add the missing gate (lint, typecheck, test, e2e, i18n:check, perf:check) as a CI step so regressions are blocked before merge.
- [CI-WF-003] A possible hardcoded credential was detected in a workflow file.
  - Expected fix: Move the value into encrypted repository/organization secrets and reference it via the secrets.* context instead of inlining it.

## Warning review

- [CI-WF-002] A third-party GitHub Action is not pinned to a full-length commit SHA.
  - Expected fix: Pin actions to an immutable 40-character commit SHA (e.g. uses: owner/repo@<sha>) to prevent supply-chain tampering via moved tags.
- [CI-WF-004] Workflow does not declare an explicit least-privilege permissions block.
  - Expected fix: Add a top-level permissions: block (e.g. permissions: contents: read) so the workflow does not inherit broad default GITHUB_TOKEN scopes.

