---
name: ci-workflow-audit
description: audit .github/workflows for required quality gates (lint, typecheck, test, e2e, i18n, perf), unpinned third-party actions, hardcoded secrets, and missing least-privilege permissions. Use when CI workflows change or before a release to confirm the merge gate is complete and hardened.
---

# CI Workflow Audit

## Mission

Static GitHub Actions scanner that protects the merge gate: it confirms the required quality gates are wired into CI, that third-party actions are pinned, that no credentials are hardcoded, and that workflows run with least privilege.

## Use this skill when

- a patch adds or changes any file under `.github/workflows/`
- a release review needs proof that lint, typecheck, test, e2e, i18n, and perf gates run in CI
- you are hardening CI supply-chain posture (action pinning, token scopes, secret hygiene)

## Read first in this repo

1. `.github/workflows/ci.yml` — the primary build/test pipeline
2. `.github/workflows/e2e.yml` — the Maestro end-to-end gate
3. `.github/workflows/security.yml`, `codeql.yml`, `dependency-review.yml` — security gates
4. `package.json` scripts — the gate commands CI should call (`lint`, `typecheck`, `test`, `i18n:check`, `perf:check`)

## Repo hotspots to inspect first

- `.github/workflows/ci.yml` — lint/typecheck/test gates
- `.github/workflows/e2e.yml` — Maestro coverage
- `.github/workflows/release.yml`, `release-please.yml` — release automation and its token scopes

## Investigation flow

1. Scan every `.github/workflows/*.yml` file.
2. Confirm each required gate keyword appears across the suite; flag any missing gate.
3. Inspect every `uses:` ref for full-length-SHA pinning.
4. Scan lines for hardcoded credentials that are not `the secrets.* context ` references.
5. Confirm each workflow declares an explicit `permissions:` block.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js --root=. --output=.tmp/ci-workflow/report.json
```

### Patch-scoped run

```bash
node .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js --root=. --changed-files-file=.tmp/changed-files.txt --output=.tmp/ci-workflow/report-patch.json
```

## Inputs this skill expects

- `.github/workflows/*.yml` workflow definitions
- `package.json` scripts (to know which gate commands should be invoked)
- optional governed suppression ledger via `--suppressions`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js`

## Repo-specific triage questions

- do the CI workflows actually run every gate that exists as a `package.json` script?
- are all third-party actions pinned to immutable commit SHAs?
- is any token, password, or key inlined instead of referenced from encrypted secrets?

## Manual verification after fixes

- re-run this audit and confirm the missing-gate findings are cleared
- trigger the workflow on a draft PR and confirm each gate executes
- confirm `permissions:` blocks still allow the workflow to complete

## Boundaries and false-positive guards

- local (`./...`) and `docker://` action refs are intentionally not flagged for SHA pinning
- lines that reference `the secrets.* context ` are never treated as hardcoded credentials
- a gate is considered present if its keyword appears in any workflow, even via a reusable workflow call

## Follow-up skill chain

- `secrets-and-env-audit`
- `dependency-health-audit`
- `feature-ship-readiness`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.

## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing the governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
