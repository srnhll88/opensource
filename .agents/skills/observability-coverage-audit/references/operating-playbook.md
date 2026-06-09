# Observability Coverage Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `shared/logger.ts` — levels-aware, redact-safe logger
2. Read `observability/sentry.ts` — boots telemetry

## Repo hotspots to inspect first

- `shared/logger.ts` — central chokepoint for all console outputs
- `observability/sentry.ts` — telemetry startup bootstrap config
- `App.js` — bootstrap script loaded at root

## Triage questions

- did the patch introduce raw `console.*` statements?
- does any `catch` scope ignore the captured exception entirely?
- is the screen bounded by an ErrorBoundary fallback?

## Recommended execution rhythm

1. Scan codebase using `run_observability_coverage_audit.js` to identify console statements or empty catch scopes.
2. Replace console logs with namespaced logger instances.
3. Add logger warnings or Sentry exception calls inside empty catch scopes.

## Manual verification after fixes

- run local build variants to ensure standard error triggers map to diagnostic outputs correctly.
- check that logs show proper redactions for credentials.

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/observability-coverage-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#observability-coverage-audit`
