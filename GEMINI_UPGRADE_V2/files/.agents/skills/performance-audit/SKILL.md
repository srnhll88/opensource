---
name: performance-audit
description: audit ui and feature code for list rendering, heavy imports, timer leaks, async-io churn, and query or baseline regressions. use when a patch changes rendering, data loading, background work, or any user-perceived hot path.
---

# Performance Audit

## Mission

Static scanner for render-path, list, import, timer, async-IO, and baseline performance regressions.

## Use this skill when

- a patch changes long lists, image-heavy screens, polling, timers, or background tasks
- QA reports jank, slow mount, memory churn, or repeated query work
- you need a baseline-aware merge gate for a performance-sensitive surface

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
node .agents/skills/performance-audit/scripts/run_performance_audit.js --feature=tasks --output=.tmp/performance/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/performance-audit/scripts/run_performance_audit.js --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --output=.tmp/performance/tasks-patch.json --baseline=.ui-baseline.json --emit-fix-plan
```

### Advanced or escalation path

```bash
node .agents/skills/performance-audit/scripts/run_performance_audit.js --feature=tasks --strict-lists=true --strict-leaks=true --strict-async-io=true --strict-queries=true --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/performance/tasks-suppressions.json --output=.tmp/performance/tasks-governed.json
```

## Inputs this skill expects

- feature screens, hooks, services, and any shared performance-sensitive helpers
- optional baseline and metrics files for regression-aware review
- optional governed suppressions for accepted debt

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON for safe performance hygiene edits
- optional suppression ledger JSON for governed debt tracking

- Primary entrypoint: `.agents/skills/performance-audit/scripts/run_performance_audit.js`

## Repo-specific triage questions

- did the patch touch long lists, image-heavy screens, timers, polling, or repeated queries?
- is there an existing baseline or metrics file that should be preserved for deterministic gating?
- should accessibility or testing follow-up run because the performance fix also changes user interaction patterns?

## Manual verification after fixes

- confirm long lists, heavy cards, and image-rich screens still use the intended caching, memoization, and virtualization approach
- confirm timers, polling, and async effects are bounded and cleaned up on navigation changes
- confirm governed suppressions are justified with a real owner, reason, and expiry before treating a performance regression as accepted debt

## Boundaries and false-positive guards

- do not treat every async call as a performance defect; prioritize repeated or user-facing expensive work
- rerun with the same baseline or changed-files scope when comparing regressions across iterations
- escalate into design-system or testing follow-up when the bottleneck is a shared component or missing perf coverage

## Follow-up skill chain

- `design-system-compat-auditor`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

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
