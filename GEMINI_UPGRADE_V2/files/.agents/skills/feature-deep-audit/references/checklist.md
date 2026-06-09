# feature-deep-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Blockers to fix first

- [DEEP-SUPABASE-001] Supabase mutation is awaited without explicit error handling.
- [DEEP-SYNC-001] PowerSync schema defines column '${localColumn}' for table '${tableName}', but this column does not exist in Supabase SQL migrations.
- [DEEP-SYNC-002] Feature schema tables are not covered by SQL migrations.
- [DEEP-SYNC-003] Feature schema tables are not covered by PowerSync sync rules.

## High-priority follow-up

- [DEEP-REACT-001] Effect subscribes or starts an interval without a cleanup return.
- [DEEP-STATE-001] Zustand selector creates a new array without an equality function.
- [DEEP-STATE-002] Persisted Zustand state appears to include sensitive fields without an explicit partialize guard.
- [DEEP-SUPABASE-002] Supabase insert or upsert is missing an explicit client-generated id.
- [DEEP-SUPABASE-003] Supabase update or delete appears to be missing an explicit tenant filter.
- [DEEP-SYNC-004] Feature schema file exists but is not registered in database/schema.ts.

## Warning review

- [DEEP-SYNC-005] PowerSync sync rules reference stale or schema-missing feature tables.

