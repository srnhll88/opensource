# ci-workflow-audit

Static scanner that protects the CI **merge gate** for this Expo / React Native local-first app. It audits `.github/workflows/*.yml` for four classes of problem and emits JSON, Markdown, and SARIF reports.

## What it checks

- **Required quality gates (CI-WF-001):** confirms `lint`, `typecheck`, `test`, `e2e` (Maestro), `i18n:check`, and `perf:check` are each wired into at least one workflow.
- **Supply-chain pinning (CI-WF-002):** flags third-party actions not pinned to a full-length commit SHA.
- **Secret hygiene (CI-WF-003):** flags possible hardcoded credentials that are not `the secrets.* context ` references.
- **Least privilege (CI-WF-004):** flags workflows with no explicit top-level `permissions:` block.

## When to use

- a patch changes anything under `.github/workflows/`
- a release review needs proof the full gate (lint/typecheck/test/e2e/i18n/perf) runs in CI
- you are hardening CI supply-chain and token posture

## How to run

Run from the repo root with Node:

```bash
node .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js --root=. --output=.tmp/ci-workflow/report.json
```

Scope to a patch with `--changed-files=<csv>` or `--changed-files-file=<path>`. Governed exceptions are supported via `--suppressions=<path>` and `--strict-suppressions`. Exit codes: `0` clean, `2` completed with blocking findings, `1` failure.

The scanner writes JSON, Markdown, and SARIF artifacts next to the `--output` path.

## Machine-readable metadata

- `references/skill-contract.json`
- `references/operating-playbook.md`
- `references/rule-catalog.json` (generated from the script implementation)

See also `../SUITE_MANIFEST.json` and `../COMMAND_CATALOG.json`.
