---
name: testing-quality-audit
description: audit feature and shared test code for missing assertions, weak coverage, async-test hygiene problems, todo tests, and risky mocking patterns. use when patches touch tests, introduce new behavior, or need a deterministic confidence check before merge.
---

# Testing Quality Audit

## Mission

Static scanner for test discipline, assertion quality, async hygiene, and feature coverage gaps.

## Use this skill when

- a patch adds new behavior but tests were thin, flaky, or recently refactored
- release confidence depends on proving there are executable tests around critical services or hooks
- Codex needs a deterministic list of test hygiene and coverage gaps before merge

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

## Investigation flow

1. Resolve the smallest feature, directory, or changed-files scope that still represents the current patch.
2. Read the repo artifacts listed above before trusting the skill output.
3. Run the feature-scoped command for discovery, then rerun the patch-scoped command once the fix surface is smaller.
4. Preserve `--root`, `--changed-files`, and `--changed-files-file` on reruns whenever the skill supports them so outputs stay comparable.
5. Chain into the listed follow-up skills when the report shows the root cause is in another domain.

## Standard command paths

All executable commands can also be launched from outside the repo cwd with `--root=/path/to/repo` or `--root /path/to/repo`.

### Feature-scoped run

```bash
node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --feature=tasks --output=.tmp/testing/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --dirs=features/tasks,__tests__/features/tasks --changed-files-file=.tmp/changed-files.txt --output=.tmp/testing/tasks-patch.json --emit-fix-plan
```

### Advanced or escalation path

```bash
node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/testing/tasks-suppressions.json --output=.tmp/testing/tasks-governed.json
```

## Inputs this skill expects

- feature tests, mocks, and any changed shared test utilities
- changed services or hooks that should have targeted test coverage
- optional governed suppressions for accepted debt

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON for safe test hygiene edits
- optional suppression ledger JSON for governed debt tracking

- Primary entrypoint: `.agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js`

## Repo-specific triage questions

- did the patch change services, hooks, screens, or async behavior that lacks obvious test coverage?
- are there flaky patterns, weak assertions, or missing edge cases around the changed code?
- should test gaps feed readiness or triage because the feature is otherwise close to merge?

## Manual verification after fixes

- confirm the patch has executable coverage for the behavior that changed, not just nearby snapshot churn
- confirm async flows, retries, timers, and storage writes are asserted deterministically
- confirm test gaps are turned into ranked follow-up work through readiness or triage when they cannot be fixed immediately

## Boundaries and false-positive guards

- do not treat generated snapshots or fixture data updates as proof of meaningful behavior coverage
- avoid demanding new tests for untouched legacy code when changed-files scope shows the current patch is narrow
- escalate into deep-audit or readiness when weak tests are only a symptom of architecture drift

## Follow-up skill chain

- `feature-ship-readiness`
- `audit-triage-orchestrator`
- `feature-deep-audit`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
