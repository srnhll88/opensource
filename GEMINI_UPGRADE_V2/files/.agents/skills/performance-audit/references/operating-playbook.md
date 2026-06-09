# Performance Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `design-system-v2/utils/performance.ts` — shared performance helpers and conventions in DSv2
2. Read `design-system-v2/components/CachedImage.tsx` — canonical image component and caching behavior
3. Read `features/tasks/domain/plannerPerformanceDiagnostics.ts` — real feature-local performance diagnostics already present in the repo
4. Read `features/tasks/PERFORMANCE_ACCESSIBILITY_AUDIT.md` — existing performance guidance grounded in feature work

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — screen-level rendering, virtualization, and expensive composition
- `features/<feature>/hooks/**` — polling, intervals, subscriptions, and repeated query work
- `features/<feature>/services/**` — background work that can re-trigger rendering or network churn
- `design-system-v2/components/**` — shared components that can fan out regressions broadly
- `notifications/screens/**` — notification dashboards and history views with potentially heavy lists

## Triage questions

- did the patch touch long lists, image-heavy screens, timers, polling, or repeated queries?
- is there an existing baseline or metrics file that should be preserved for deterministic gating?
- should accessibility or testing follow-up run because the performance fix also changes user interaction patterns?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm long lists, heavy cards, and image-rich screens still use the intended caching, memoization, and virtualization approach
- confirm timers, polling, and async effects are bounded and cleaned up on navigation changes
- confirm governed suppressions are justified with a real owner, reason, and expiry before treating a performance regression as accepted debt

## Boundaries and false-positive guards

- do not treat every async call as a performance defect; prioritize repeated or user-facing expensive work
- rerun with the same baseline or changed-files scope when comparing regressions across iterations
- escalate into design-system or testing follow-up when the bottleneck is a shared component or missing perf coverage

## Canonical command templates

### Feature-scoped

node .agents/skills/performance-audit/scripts/run_performance_audit.js --feature=tasks --output=.tmp/performance/tasks.json

### Patch-scoped rerun

node .agents/skills/performance-audit/scripts/run_performance_audit.js --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --output=.tmp/performance/tasks-patch.json --baseline=.ui-baseline.json --emit-fix-plan

### Advanced or escalation

node .agents/skills/performance-audit/scripts/run_performance_audit.js --feature=tasks --strict-lists=true --strict-leaks=true --strict-async-io=true --strict-queries=true --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/performance/tasks-suppressions.json --output=.tmp/performance/tasks-governed.json

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/performance-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#performance-audit`
