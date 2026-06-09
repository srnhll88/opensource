---
name: offline-sync-audit
description: audit feature and shared code for offline queue durability, retry or replay hazards, unsynced state handling, and mutation-scope mistakes. use when local-first behavior, background sync, or sync recovery code changes.
---

# Offline Sync Audit

## Mission

Static scanner for offline queue, retry, replay, and sync-resilience risks.

## Use this skill when

- a patch changes PowerSync flows, background sync, offline mutation queues, or replay logic
- a feature adds write paths that must survive reconnect or retry safely
- QA found stale pending state, duplicate replay, or unsynced mutation issues

## Read first in this repo

1. Read `database/powersync.ts` — PowerSync setup and client behavior
2. Read `database/PowerSyncProvider.tsx` — provider wiring that can affect replay and hydration behavior
3. Read `database/sync-rules/sync-rules.yaml` — replication contract and sync exposure
4. Read `database/dev/PowerSyncTestSuite.ts` — local PowerSync validation support in the repo snapshot

## Repo hotspots to inspect first

- `features/<feature>/services/**` — write paths, retry loops, and replay-sensitive logic
- `features/<feature>/hooks/**` — pending-state and reconnect orchestration
- `database/**` — shared local-first infrastructure, schema, and sync helpers
- `scripts/migration-sync-rules-audit.js` — repo-side migration/sync diagnostics that explain parity drift
- `features/tasks/**/services/storage/**` — storage-heavy game flows that may share local durability patterns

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
node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --feature=tasks --output=.tmp/offline-sync/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --dirs=features/tasks,database --changed-files-file=.tmp/changed-files.txt --output=.tmp/offline-sync/tasks-patch.json --emit-fix-plan
```

### Advanced or escalation path

```bash
node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/offline-sync/tasks-suppressions.json --output=.tmp/offline-sync/tasks-governed.json
```

## Inputs this skill expects

- feature write paths, queue helpers, and retry orchestration
- database PowerSync configuration and sync rules
- optional governed suppressions for accepted debt

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON for safe remediation metadata
- optional suppression ledger JSON for governed debt tracking

- Primary entrypoint: `.agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js`

## Repo-specific triage questions

- did the patch touch queueing, retries, reconnect logic, pending-state storage, or write transactions?
- did schema or sync-rules changes make parity or replay safety more fragile?
- should security or data-layer review run too because the same patch changes direct writes or architecture boundaries?

## Manual verification after fixes

- confirm writes are bounded, replay-safe, and wrapped in the expected local transaction or queue pattern
- confirm retry timers, reconnect handlers, and pending-state storage have a bounded recovery story
- confirm findings that are really architecture problems get escalated into the data-layer or security skills

## Boundaries and false-positive guards

- do not mark every AsyncStorage write as a sync defect unless it is part of pending, queue, or replay behavior
- avoid widening a focused patch rerun into unrelated local-first surfaces when changed-files already isolate the write path
- treat server-enforced or schema-enforced guarantees as complementary evidence, not as a substitute for client replay safety

## Follow-up skill chain

- `supabase-powersync-data-layer`
- `feature-security-audit`
- `audit-triage-orchestrator`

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
