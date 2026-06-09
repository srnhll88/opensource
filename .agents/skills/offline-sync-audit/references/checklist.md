# offline-sync-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [SYNC-ID-001] Timestamp/random-generated ID detected in a sync write path.
  - Expected fix: Use stable UUIDs or repo-standard ID helpers to avoid replay conflicts.
- [SYNC-NET-002] Network write appears without try/catch or explicit catch handling.
  - Expected fix: Handle failure explicitly and decide whether to retry, queue, or surface recovery UX.
- [SYNC-POWERSYNC-001] Direct local write appears outside writeTransaction.
  - Expected fix: Wrap local writes in writeTransaction so replay stays atomic.
- [SYNC-SUPABASE-002] Supabase ${match[1]} appears without row filters.
  - Expected fix: Scope the mutation before it can fan out into unintended synced writes.
- [SYNC-SUPABASE-004] Supabase write appears without explicit failure/replay handling.
  - Expected fix: Handle offline/network failure and define retry or queue behavior for the mutation.

## Warning review

- [SYNC-NET-001] Network write appears without nearby retry, queue, or reconnect handling.
  - Expected fix: Define how the write behaves when offline and on transient failure.
- [SYNC-NET-003] fetch write appears without timeout or cancellation support.
  - Expected fix: Use AbortController or a timeout wrapper on unstable network paths.
- [SYNC-RETRY-001] Retry-style timer logic appears without max-attempt guards.
  - Expected fix: Bound retries and define escalation behavior for repeated failures.
- [SYNC-STORAGE-001] AsyncStorage key suggests pending sync or queue durability logic.
  - Expected fix: Verify replay, cleanup, corruption recovery, and drain guarantees for the queue.
- [SYNC-STORAGE-002] AsyncStorage write does not appear to be awaited or returned.
  - Expected fix: Await local durability writes so pending offline state is not silently dropped.
- [SYNC-SUPABASE-001] Supabase write appears without nearby retry/queue/replay signals.
  - Expected fix: Document or implement replay-safe offline behavior around the write path.
- [SYNC-SUPABASE-003] Supabase upsert appears without onConflict.
  - Expected fix: Make merge behavior deterministic with an explicit conflict target.

