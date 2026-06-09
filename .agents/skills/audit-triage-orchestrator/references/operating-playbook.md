# Audit Triage Orchestrator Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `.agents/skills/COMMAND_CATALOG.json` — authoritative command templates and follow-up chains for child audits
2. Read `.agents/skills/END_TO_END_WORKFLOWS.md` — the intended orchestration order for readiness, patch reruns, and escalations
3. Read `__tests__/scripts/auditTriage.test.js` — existing regression coverage for this orchestrator in the memo snapshot
4. Read `.security/reports/` — previous deep/security artifacts already checked into the repo and useful for comparison

## Repo hotspots to inspect first

- `features/<feature>/**` — the changed feature scope the child audits should normalize around
- `.tmp/audit-triage/**` — expected colocated work dir for nested audit outputs
- `.agents/skills/tests/**` — contract and smoke tests that prove the orchestrator still chains correctly

## Triage questions

- is readiness asking for multiple deep audits that need one ranked backlog?
- does the patch touch UI, schema, sync, and tests together, making one combined queue easier to execute?
- are there existing child artifacts that should be reused instead of rerunning the same expensive scan?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the selected child audits actually cover the touched UI, data, sync, testing, and security surfaces
- confirm duplicate findings from multiple audits collapse into one owner-ordered remediation queue entry where appropriate
- confirm merge-blocking findings are listed before coverage gaps and nice-to-have follow-ups

## Boundaries and false-positive guards

- do not treat the orchestrator as a scanner that invents new issues; it should normalize child reports instead
- do not widen a patch-scoped review into a full feature or repo run unless the changed-files evidence is ambiguous
- propagate child execution failures as exit=1 instead of silently dropping them from the queue

## Canonical command templates

### Feature-scoped

node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --output=.tmp/triage/tasks.json --work-dir=.tmp/triage/tasks-artifacts

### Patch-scoped rerun

node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --only=security,data-integrity,offline-sync,deep-audit --changed-files-file=.tmp/changed-files.txt --output=.tmp/triage/tasks-patch.json --work-dir=.tmp/triage/tasks-patch-artifacts

### Advanced or escalation

node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --skip=performance --fail-fast --output=.tmp/triage/tasks-fast.json --work-dir=.tmp/triage/tasks-fast-artifacts

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/audit-triage-orchestrator/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#audit-triage-orchestrator`
