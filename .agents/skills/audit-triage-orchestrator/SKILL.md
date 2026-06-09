---
name: audit-triage-orchestrator
description: run the selected audit skills on one scope, normalize their outputs, and build a blocker-ordered remediation queue with one owner per problem cluster. use after readiness checks or before merge when several audit skills need to be combined into one fix plan.
---

# Audit Triage Orchestrator

## Mission

Repo-aware orchestrator that merges multiple audit outputs into one blocker queue.

## Use this skill when

- readiness has selected multiple audits and you need one remediation queue
- a patch touches ui, data, tests, and sync concerns together
- Codex needs one ranked owner-ordered backlog rather than many independent reports

## Read first in this repo

1. Read `.agents/skills/COMMAND_CATALOG.json` — authoritative command templates and follow-up chains for child audits
2. Read `.agents/skills/END_TO_END_WORKFLOWS.md` — the intended orchestration order for readiness, patch reruns, and escalations
3. Read `__tests__/scripts/auditTriage.test.js` — existing regression coverage for this orchestrator in the memo snapshot
4. Read `.security/reports/` — previous deep/security artifacts already checked into the repo and useful for comparison

## Repo hotspots to inspect first

- `features/<feature>/**` — the changed feature scope the child audits should normalize around
- `.tmp/audit-triage/**` — expected colocated work dir for nested audit outputs
- `.agents/skills/tests/**` — contract and smoke tests that prove the orchestrator still chains correctly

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
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --output=.tmp/triage/tasks.json --work-dir=.tmp/triage/tasks-artifacts
```

### Patch-scoped rerun

```bash
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --only=security,data-integrity,offline-sync,deep-audit --changed-files-file=.tmp/changed-files.txt --output=.tmp/triage/tasks-patch.json --work-dir=.tmp/triage/tasks-patch-artifacts
```

### Advanced or escalation path

```bash
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/tasks --skip=performance --fail-fast --output=.tmp/triage/tasks-fast.json --work-dir=.tmp/triage/tasks-fast-artifacts
```

## Inputs this skill expects

- one feature-like scope under features/<feature> or another narrow dirs list
- optional changed-files list to keep all child audits patch-scoped
- optional work dir to retain child artifacts beside the summary

## Output contract

- summary JSON and Markdown with reportVersion, selectedAudits, featureSelection, runFailures, and workDir metadata
- child audit artifacts for every scanner that ran
- normalized blocker queue for follow-up execution

- Primary entrypoint: `.agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js`

## Repo-specific triage questions

- is readiness asking for multiple deep audits that need one ranked backlog?
- does the patch touch UI, schema, sync, and tests together, making one combined queue easier to execute?
- are there existing child artifacts that should be reused instead of rerunning the same expensive scan?

## Manual verification after fixes

- confirm the selected child audits actually cover the touched UI, data, sync, testing, and security surfaces
- confirm duplicate findings from multiple audits collapse into one owner-ordered remediation queue entry where appropriate
- confirm merge-blocking findings are listed before coverage gaps and nice-to-have follow-ups

## Boundaries and false-positive guards

- do not treat the orchestrator as a scanner that invents new issues; it should normalize child reports instead
- do not widen a patch-scoped review into a full feature or repo run unless the changed-files evidence is ambiguous
- propagate child execution failures as exit=1 instead of silently dropping them from the queue

## Follow-up skill chain

- `feature-security-audit`
- `feature-deep-audit`
- `design-system-compat-auditor`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/triage-policy.md`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
