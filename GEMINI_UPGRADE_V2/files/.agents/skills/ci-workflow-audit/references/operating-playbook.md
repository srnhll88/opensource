# CI Workflow Audit — Operating Playbook

Repo-aware read order and verification checklist for auditing GitHub Actions in this Expo / React Native local-first app.

## Read order

1. `.github/workflows/ci.yml` — lint / typecheck / test pipeline.
2. `.github/workflows/e2e.yml` — Maestro end-to-end gate.
3. `.github/workflows/security.yml`, `codeql.yml`, `dependency-review.yml` — security gates.
4. `.github/workflows/release.yml`, `release-please.yml` — release automation and token scopes.
5. `package.json` scripts — the gate commands CI is expected to invoke.

## How to run

```bash
node .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js --root=. --output=.tmp/ci-workflow/report.json
```

Patch scope: add `--changed-files-file=.tmp/changed-files.txt`. Governed exceptions: `--suppressions=<path>` with optional `--strict-suppressions`.

## Review checklist

- [ ] CI-WF-001: every required gate (lint, typecheck, test, e2e, i18n:check, perf:check) is wired into CI.
- [ ] CI-WF-002: every third-party action is pinned to a 40-character commit SHA.
- [ ] CI-WF-003: no hardcoded tokens/passwords/keys; all secrets come from `the secrets.* context `.
- [ ] CI-WF-004: each workflow declares an explicit least-privilege `permissions:` block.

## Escalate to

- `secrets-and-env-audit` when secret leakage extends beyond workflows into app/env code.
- `dependency-health-audit` when action/tooling versions look stale or risky.
- `feature-ship-readiness` to confirm the gate is complete before merge.

## Output contract

Emits JSON, Markdown, and SARIF artifacts (reportVersion, skillId, suiteContractVersion, artifactPaths). Exit `0` clean, `2` completed-with-blocking-findings, `1` failure.
