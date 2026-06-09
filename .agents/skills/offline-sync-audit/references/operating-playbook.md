# Offline Sync Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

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

## Triage questions

- did the patch touch queueing, retries, reconnect logic, pending-state storage, or write transactions?
- did schema or sync-rules changes make parity or replay safety more fragile?
- should security or data-layer review run too because the same patch changes direct writes or architecture boundaries?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm writes are bounded, replay-safe, and wrapped in the expected local transaction or queue pattern
- confirm retry timers, reconnect handlers, and pending-state storage have a bounded recovery story
- confirm findings that are really architecture problems get escalated into the data-layer or security skills

## Boundaries and false-positive guards

- do not mark every AsyncStorage write as a sync defect unless it is part of pending, queue, or replay behavior
- avoid widening a focused patch rerun into unrelated local-first surfaces when changed-files already isolate the write path
- treat server-enforced or schema-enforced guarantees as complementary evidence, not as a substitute for client replay safety

## Canonical command templates

### Feature-scoped

node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --feature=tasks --output=.tmp/offline-sync/tasks.json

### Patch-scoped rerun

node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --dirs=features/tasks,database --changed-files-file=.tmp/changed-files.txt --output=.tmp/offline-sync/tasks-patch.json --emit-fix-plan

### Advanced or escalation

node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/offline-sync/tasks-suppressions.json --output=.tmp/offline-sync/tasks-governed.json

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/offline-sync-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#offline-sync-audit`
