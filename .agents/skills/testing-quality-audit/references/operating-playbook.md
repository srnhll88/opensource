# Testing Quality Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `jest.config.js` — test runtime configuration and module mapping
2. Read `test-support/` — shared helpers and fixtures used by repo tests
3. Read `__tests__/scripts/` — existing audit-suite test coverage in the snapshot
4. Read `__tests__/database/` — schema and data-layer regression examples
5. Read `__tests__/localization/` — localization regression examples useful when tests and i18n overlap

## Repo hotspots to inspect first

- `features/<feature>/services/**` — service changes that often need integration or contract tests
- `features/<feature>/hooks/**` — stateful hooks prone to coverage gaps and stale async assertions
- `features/<feature>/screens/**` — UI flows that may need interaction coverage after migrations
- `__tests__/**` — existing global tests that may already cover or duplicate the changed surface
- `test-support/**` — shared fixtures and helpers that can reduce flaky or repetitive tests

## Triage questions

- did the patch change services, hooks, screens, or async behavior that lacks obvious test coverage?
- are there flaky patterns, weak assertions, or missing edge cases around the changed code?
- should test gaps feed readiness or triage because the feature is otherwise close to merge?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the patch has executable coverage for the behavior that changed, not just nearby snapshot churn
- confirm async flows, retries, timers, and storage writes are asserted deterministically
- confirm test gaps are turned into ranked follow-up work through readiness or triage when they cannot be fixed immediately

## Boundaries and false-positive guards

- do not treat generated snapshots or fixture data updates as proof of meaningful behavior coverage
- avoid demanding new tests for untouched legacy code when changed-files scope shows the current patch is narrow
- escalate into deep-audit or readiness when weak tests are only a symptom of architecture drift

## Canonical command templates

### Feature-scoped

node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --feature=tasks --output=.tmp/testing/tasks.json

### Patch-scoped rerun

node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --dirs=features/tasks,__tests__/features/tasks --changed-files-file=.tmp/changed-files.txt --output=.tmp/testing/tasks-patch.json --emit-fix-plan

### Advanced or escalation

node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/testing/tasks-suppressions.json --output=.tmp/testing/tasks-governed.json

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/testing-quality-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#testing-quality-audit`
