# offline-sync-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: offline-sync-audit
- Rule count: 12

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| SYNC-ID-001 | error | identity | no | Timestamp/random-generated ID detected in a sync write path. |
| SYNC-NET-001 | warn | network-write | no | Network write appears without nearby retry, queue, or reconnect handling. |
| SYNC-NET-002 | error | network-write | no | Network write appears without try/catch or explicit catch handling. |
| SYNC-NET-003 | warn | network-cancellation | no | fetch write appears without timeout or cancellation support. |
| SYNC-POWERSYNC-001 | error | powersync-transaction | no | Direct local write appears outside writeTransaction. |
| SYNC-RETRY-001 | warn | retry-control | no | Retry-style timer logic appears without max-attempt guards. |
| SYNC-STORAGE-001 | warn | offline-storage | no | AsyncStorage key suggests pending sync or queue durability logic. |
| SYNC-STORAGE-002 | warn | offline-storage | no | AsyncStorage write does not appear to be awaited or returned. |
| SYNC-SUPABASE-001 | warn | supabase-write | no | Supabase write appears without nearby retry/queue/replay signals. |
| SYNC-SUPABASE-002 | error | supabase-mutation-scope | no | Supabase ${match[1]} appears without row filters. |
| SYNC-SUPABASE-003 | warn | supabase-upsert | no | Supabase upsert appears without onConflict. |
| SYNC-SUPABASE-004 | error | supabase-write | no | Supabase write appears without explicit failure/replay handling. |

## Rule details

### SYNC-ID-001

- Severity: error
- Category: identity
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:125
- Summary: Timestamp/random-generated ID detected in a sync write path.
- Remediation: Use stable UUIDs or repo-standard ID helpers to avoid replay conflicts.

### SYNC-NET-001

- Severity: warn
- Category: network-write
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:53
- Summary: Network write appears without nearby retry, queue, or reconnect handling.
- Remediation: Define how the write behaves when offline and on transient failure.

### SYNC-NET-002

- Severity: error
- Category: network-write
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:63
- Summary: Network write appears without try/catch or explicit catch handling.
- Remediation: Handle failure explicitly and decide whether to retry, queue, or surface recovery UX.

### SYNC-NET-003

- Severity: warn
- Category: network-cancellation
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:73
- Summary: fetch write appears without timeout or cancellation support.
- Remediation: Use AbortController or a timeout wrapper on unstable network paths.

### SYNC-POWERSYNC-001

- Severity: error
- Category: powersync-transaction
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:137
- Summary: Direct local write appears outside writeTransaction.
- Remediation: Wrap local writes in writeTransaction so replay stays atomic.

### SYNC-RETRY-001

- Severity: warn
- Category: retry-control
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:188
- Summary: Retry-style timer logic appears without max-attempt guards.
- Remediation: Bound retries and define escalation behavior for repeated failures.

### SYNC-STORAGE-001

- Severity: warn
- Category: offline-storage
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:161
- Summary: AsyncStorage key suggests pending sync or queue durability logic.
- Remediation: Verify replay, cleanup, corruption recovery, and drain guarantees for the queue.

### SYNC-STORAGE-002

- Severity: warn
- Category: offline-storage
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:174
- Summary: AsyncStorage write does not appear to be awaited or returned.
- Remediation: Await local durability writes so pending offline state is not silently dropped.

### SYNC-SUPABASE-001

- Severity: warn
- Category: supabase-write
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:114
- Summary: Supabase write appears without nearby retry/queue/replay signals.
- Remediation: Document or implement replay-safe offline behavior around the write path.

### SYNC-SUPABASE-002

- Severity: error
- Category: supabase-mutation-scope
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:84
- Summary: Supabase ${match[1]} appears without row filters.
- Remediation: Scope the mutation before it can fan out into unintended synced writes.

### SYNC-SUPABASE-003

- Severity: warn
- Category: supabase-upsert
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:93
- Summary: Supabase upsert appears without onConflict.
- Remediation: Make merge behavior deterministic with an explicit conflict target.

### SYNC-SUPABASE-004

- Severity: error
- Category: supabase-write
- Supports fix plan: no
- Source: .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js:105
- Summary: Supabase write appears without explicit failure/replay handling.
- Remediation: Handle offline/network failure and define retry or queue behavior for the mutation.

