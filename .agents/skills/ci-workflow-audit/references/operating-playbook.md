# CI Workflow Audit — Operating Playbook

Repo-aware companion to `README.md`, `SKILL.md`, and `references/skill-contract.json` for auditing GitHub Actions in this Expo / React Native local-first app.

## Read order

1. `.github/workflows/ci.yml` — lint, typecheck, unit test, i18n, and docs gates.
2. `.github/workflows/e2e.yml` — Maestro end-to-end gate.
3. `.github/workflows/security.yml`, `codeql.yml`, `dependency-review.yml` — security and dependency gates when present.
4. `.github/workflows/release.yml`, `release-please.yml` — release automation and token scopes when present.
5. `package.json` — authoritative npm scripts used by CI.
6. `.github/dependabot.yml` — dependency update policy.
7. `.github/CODEOWNERS` — ownership for CI/release/security surfaces.

## Repo hotspots to inspect first

- `.github/workflows/**` — workflow triggers, permissions, jobs, action pinning, secrets usage.
- `.github/dependabot.yml` — scheduled updates for npm and GitHub Actions.
- `.github/CODEOWNERS` — required review ownership for CI/security/release files.
- `package.json` — scripts referenced by workflows must exist.
- `release-please-config.json` and `.release-please-manifest.json` — release automation configuration.

## How to run

```bash
node .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js --root=. --output=.tmp/ci-workflow/report.json
node .agents/skills/ci-workflow-audit/scripts/run_ci_workflow_audit.js --root=. --changed-files-file=.tmp/changed-files.txt --output=.tmp/ci-workflow/patch.json
```

Governed exceptions: use `--suppressions=<path>` with optional `--strict-suppressions=true`.

## Review checklist

- [ ] `CI-WF-001`: required gates are present: lint, typecheck, tests, e2e, i18n, perf/docs as applicable.
- [ ] `CI-WF-002`: third-party actions are pinned to immutable SHAs or have a documented policy exception.
- [ ] `CI-WF-003`: no hardcoded tokens/passwords/keys; secrets only come from the `secrets.*` context.
- [ ] `CI-WF-004`: workflows declare least-privilege `permissions:` blocks.
- [ ] Workflow scripts match real `package.json` script names.
- [ ] Release workflows cannot publish from untrusted fork contexts.

## Manual verification after fixes

- Re-run the CI workflow audit on the same changed-files scope.
- Confirm every workflow command exists in `package.json` or is a documented external CLI.
- Confirm required branch protection checks match the workflow job names.
- Confirm release and security workflows use least-privilege tokens and trusted triggers.

## Boundaries and false-positive guards

- Do not require workflows that are intentionally out-of-scope for a template repo unless release readiness depends on them.
- Do not flag first-party local actions as third-party action pinning issues.
- Treat `exit=2` as completed-with-findings, not as a scanner crash.

## Escalate to

- `secrets-and-env-audit` when secret leakage extends beyond workflows into app/env code.
- `dependency-health-audit` when tool versions or package update policy are risky.
- `release-governance-audit` when ownership, release automation, labels, or changelog policy are incomplete.
- `feature-ship-readiness` to confirm the complete gate before merge.

## Output contract

Emits JSON, Markdown, and SARIF artifacts with `reportVersion`, `skillId`, `suiteContractVersion`, and `artifactPaths`. Exit `0` clean, `2` completed-with-blocking-findings, `1` execution failure.

Use `references/skill-contract.json` for machine-readable metadata and `.agents/skills/COMMAND_CATALOG.json#ci-workflow-audit` for command templates.
