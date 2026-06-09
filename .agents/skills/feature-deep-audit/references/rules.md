# feature-deep-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: feature-deep-audit
- Rule count: 11

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| DEEP-REACT-001 | high | memory-leak | no | Effect subscribes or starts an interval without a cleanup return. |
| DEEP-STATE-001 | high | render-thrash | no | Zustand selector creates a new array without an equality function. |
| DEEP-STATE-002 | high | persisted-pii | no | Persisted Zustand state appears to include sensitive fields without an explicit partialize guard. |
| DEEP-SUPABASE-001 | critical | silent-failure | no | Supabase mutation is awaited without explicit error handling. |
| DEEP-SUPABASE-002 | high | sync-identity | no | Supabase insert or upsert is missing an explicit client-generated id. |
| DEEP-SUPABASE-003 | high | tenant-scope | no | Supabase update or delete appears to be missing an explicit tenant filter. |
| DEEP-SYNC-001 | critical | sync-parity | no | PowerSync schema defines column '${localColumn}' for table '${tableName}', but this column does not exist in Supabase SQL migrations. |
| DEEP-SYNC-002 | critical | sync-parity | no | Feature schema tables are not covered by SQL migrations. |
| DEEP-SYNC-003 | critical | sync-parity | no | Feature schema tables are not covered by PowerSync sync rules. |
| DEEP-SYNC-004 | high | sync-registration | no | Feature schema file exists but is not registered in database/schema.ts. |
| DEEP-SYNC-005 | medium | sync-parity | no | PowerSync sync rules reference stale or schema-missing feature tables. |

## Rule details

### DEEP-REACT-001

- Severity: high
- Category: memory-leak
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:547
- Summary: Effect subscribes or starts an interval without a cleanup return.

### DEEP-STATE-001

- Severity: high
- Category: render-thrash
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:506
- Summary: Zustand selector creates a new array without an equality function.

### DEEP-STATE-002

- Severity: high
- Category: persisted-pii
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:591
- Summary: Persisted Zustand state appears to include sensitive fields without an explicit partialize guard.

### DEEP-SUPABASE-001

- Severity: critical
- Category: silent-failure
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:449
- Summary: Supabase mutation is awaited without explicit error handling.

### DEEP-SUPABASE-002

- Severity: high
- Category: sync-identity
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:484
- Summary: Supabase insert or upsert is missing an explicit client-generated id.

### DEEP-SUPABASE-003

- Severity: high
- Category: tenant-scope
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:567
- Summary: Supabase update or delete appears to be missing an explicit tenant filter.

### DEEP-SYNC-001

- Severity: critical
- Category: sync-parity
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:351
- Summary: PowerSync schema defines column '${localColumn}' for table '${tableName}', but this column does not exist in Supabase SQL migrations.

### DEEP-SYNC-002

- Severity: critical
- Category: sync-parity
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:26
- Summary: Feature schema tables are not covered by SQL migrations.

### DEEP-SYNC-003

- Severity: critical
- Category: sync-parity
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:31
- Summary: Feature schema tables are not covered by PowerSync sync rules.

### DEEP-SYNC-004

- Severity: high
- Category: sync-registration
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:36
- Summary: Feature schema file exists but is not registered in database/schema.ts.

### DEEP-SYNC-005

- Severity: medium
- Category: sync-parity
- Supports fix plan: no
- Source: .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js:41
- Summary: PowerSync sync rules reference stale or schema-missing feature tables.

