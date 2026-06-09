---
name: observability-coverage-audit
description: audit try/catch blocks, console logging calls, Sentry error handling, and ErrorBoundary screen layouts for swallowed exceptions, direct console usage, and missing tracking. Use when implementing error tracking, logging, or adding client screens.
---

# Observability Coverage Audit

## Mission

Static analysis checking tool for diagnostic log discipline, Sentry coverage, swallowed catches, and screen boundary crash guards.

## Use this skill when

- a patch updates telemetry or logging settings under `observability/` or `shared/logger.ts`
- new features or screens are created where crash telemetry needs validation
- try/catch statements or console log calls are added/modified

## Read first in this repo

1. Read `shared/logger.ts` — custom level-aware, redact-safe logger implementation
2. Read `observability/sentry.ts` — Sentry tracing bootstrapper

## Repo hotspots to inspect first

- `shared/logger.ts` — application log dispatcher
- `observability/sentry.ts` — error reporting bootstrap
- `App.js` — root entrypoint booting Sentry

## Investigation flow

1. Scan codebase files for raw, unsanctioned `console.log/warn/error` statements.
2. Search for empty or swallowed `catch (err) {}` structures.
3. Verify that screens are configured with ErrorBoundary wraps or Sentry logging wrappers.
4. Ensure critical replication failures are tracked.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js --output=.tmp/observability-coverage/report.json
```

### Patch-scoped run

```bash
node .agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/observability-coverage/report-patch.json
```

## Inputs this skill expects

- `features/`, `auth/`, `notifications/`, `shared/` JS/TS files
- `observability/sentry.ts`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/observability-coverage-audit/scripts/run_observability_coverage_audit.js`

## Repo-specific triage questions

- does the patch use raw `console.*` calls instead of the shared `logger`?
- does any `try/catch` block catch an exception but suppress it without logging or rethrowing?
- are top-level screen containers wrapped with error boundary fallbacks?

## Manual verification after fixes

- trigger test exceptions on local simulator to verify they pop up Sentry notifications
- review development server debug streams to confirm console outputs show proper redacts

## Boundaries and false-positive guards

- ignore raw console.log inside test files (`__tests__/`) or dev/reset helper scripts
- ignore swallowed errors if they contain explicit comments explaining why suppression is safe (e.g. `/* noop */`)

## Follow-up skill chain

- `testing-quality-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.


## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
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
---
