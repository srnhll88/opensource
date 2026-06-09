# Decision Matrix

## Use PowerSync when

- The data is user-scoped and should stay available offline.
- Screens need fast local reads, list/detail queries, or optimistic CRUD.
- The feature already owns tables in `database/schemas`.
- The UI should survive reconnects and queued writes.
- The service needs transactional multi-row updates or linked local state changes.

## Use direct Supabase when

- The workflow is auth-related.
- The operation targets storage, admin-like server logic, or remote-only metadata.
- You need a server-owned side effect that does not belong in local SQL state.
- The data should not be cached or edited offline on device.
- The user-visible state should be authoritative on the server, not in local SQL.

## Use both when

- Local PowerSync is the primary feature state, but a remote-only Supabase step still exists.
- A feature writes local data and also triggers storage upload, auth update, or server-only bookkeeping.
- You can state clearly which side is the source of truth and how retries or reconciliation work.

## Service and hook boundary

- Put SQL, `getPowerSync()`, and direct Supabase CRUD in services.
- Keep hooks focused on orchestration, cache invalidation, and view-model shaping.
- Do not move query strings or Supabase mutations into screens just because the change is small.

## Avoid these paths

- Do not add direct Supabase CRUD for tables that already belong to a PowerSync-backed feature unless the remote step is intentionally separate.
- Do not invent new timestamp or id helpers when `nowUTC()`, `toUTCString()`, `uuid()`, or `randomUUID()` already cover the need.
- Do not let local SQL and direct Supabase both mutate the same business row without an explicit reconciliation rule.

## Required follow-up for data-bearing features

- Add or update `database/schemas/<feature>.schema.ts`.
- Register the schema in `database/schema.ts`.
- Add or update migration files.
- Update `database/sync-rules/sync-rules.yaml`.
- Run `node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=<feature> --run-sync-audit`.
- Re-run `data-integrity`, `offline-sync`, `feature-security`, and `performance` audits on the changed scope.
- Finish with `node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/<feature> --only=security,data-integrity,offline-sync,performance,testing-quality`.
