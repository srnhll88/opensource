# Repo Patterns

## Entry points to inspect

- `shared/validation/withValidation.ts`
- `database/index.ts`
- `database/powersync.ts`
- `database/schema.ts`
- `database/sync-rules/sync-rules.yaml`
- `features/tasks/services/SeriesService.ts`
- `features/tasks/services/BooksService.ts`
- `auth/services/ProfileService.ts`

## Service-layer rules

- Services own SQL and Supabase access. Hooks, screens, and components should not introduce new SQL strings or direct Supabase CRUD calls.
- Validate inputs at the service boundary. `shared/validation/withValidation.ts` is preferred, but the repo is still mixed, so explicit equivalent validation is acceptable when wrapping an existing service would be too disruptive.
- Resolve the current user before reading or writing user-scoped data.
- Generate ids on the client for local-first writes. Prefer the repo helper from `database/index.ts` when it fits the module pattern; otherwise keep `randomUUID()` usage consistent with nearby code.
- Use `nowUTC()` and `toUTCString()` instead of ad hoc timestamps.
- Re-read newly created or updated records after mutation when the caller needs the normalized row shape.
- If a mutation affects linked rows, ordering, or derived state, keep the dependent updates in the same transaction.

## Local-first read rules

- Prefer PowerSync reads for user-scoped list/detail screens and offline-capable feature state.
- Filter by `user_id` or the relevant owner key on every user-scoped read.
- Keep queries bounded and ordered explicitly on large UI paths.
- Use explicit column lists where the feature already maintains them.
- If sort or pagination inputs are dynamic, use the SQL security helpers from `database/index.ts` instead of interpolating column names.
- Keep hooks thin: call a service or shared query helper rather than embedding SQL or Supabase logic in the hook body.

## Local-first mutation rules

- Use `getPowerSync()` or the established database accessor.
- Wrap related writes in `db.writeTransaction(async (tx) => { ... })`.
- Parameterize SQL. Do not build SQL with interpolated user values.
- Include `user_id` or the correct owner key in write predicates.
- Use soft delete markers such as `deleted_at` when the schema already expects them; do not mix hard delete and soft delete semantics casually.
- When deleting or moving linked records, update dependent rows inside the same transaction so the local graph stays coherent.
- Keep list queries bounded when the UI path can grow large.

## Direct Supabase rules

- Direct `update()` and `delete()` calls must scope to the current user or tenant.
- Do not use direct Supabase writes as the default path for user-scoped offline-first feature state.
- Use direct Supabase for auth, storage, remote-only workflows, and server-owned side effects.
- If a direct Supabase write also affects a PowerSync-backed table, document which side is the source of truth and how local state is reconciled.
- Surface errors. Do not swallow promise failures or silently continue on mutation failure.

## Hybrid flow rules

- Use both PowerSync and Supabase only when the feature truly has one local-first state path plus a separate remote-only step.
- Keep one source of truth for the user-visible record. Do not create split-brain writes where local SQL and direct Supabase both mutate the same business row without a reconciliation rule.
- For upload or server-side side effects, persist enough local status to retry or resume safely after reconnect.

## Schema and sync parity

- A data-bearing feature is incomplete if schema, migrations, and sync rules diverge.
- Keep `database/schema.ts` imports aligned with `database/schemas/<feature>.schema.ts`.
- Ensure `database/sync-rules/sync-rules.yaml` places user tables in the correct bucket and keeps ownership filters explicit.
- Use `node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=<feature> --run-sync-audit` when the feature owns synced data.
- Use `node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/<feature> --only=security,data-integrity,offline-sync,performance,testing-quality` after the implementation settles.

## Post-change checks

- `node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=<feature> --run-sync-audit`
- `node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=<feature>`
- `node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js --dirs=features/<feature>,database,services`
- `node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js --dirs=features/<feature>,database,services`
- `node .agents/skills/performance-audit/scripts/run_performance_audit.js --dirs=features/<feature>,database,services`
- `node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=features/<feature> --only=security,data-integrity,offline-sync,performance,testing-quality`
