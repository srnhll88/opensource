# data-integrity-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: data-integrity-audit
- Rule count: 14

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| DATA-ANY-001 | warn | typing | no | any is used in a data-critical path. |
| DATA-CAST-001 | warn | typing | no | Double assertion detected in a data path. |
| DATA-ID-001 | error | identity | no | Timestamp/random-generated ID detected in a write path. |
| DATA-JSON-001 | warn | parsing | no | JSON.parse appears without a nearby recovery guard. |
| DATA-MONEY-001 | warn | money-arithmetic | no | Floating-point arithmetic on money-like fields detected. |
| DATA-NONNULL-001 | warn | nullability | no | Non-null assertion on chained access detected. |
| DATA-NUM-001 | warn | numeric-validation | no | Numeric coercion appears without nearby finite/NaN validation. |
| DATA-PARSEINT-001 | warn | parsing | yes | parseInt appears without an explicit radix. |
| DATA-SQL-CONCAT-001 | error | sql | no | SQL string concatenation detected. |
| DATA-SQL-PLACEHOLDER-001 | error | sql | no | SQL placeholder count (${placeholderCount}) does not match bound params (${paramCount}). |
| DATA-SQL-WHERE-001 | error | sql | no | ${verb} statement appears without WHERE. |
| DATA-SUPABASE-FILTER-001 | error | supabase | no | Supabase ${match[1]} appears without explicit row filters. |
| DATA-SUPABASE-SELECT-001 | warn | supabase | no | Supabase select(*) detected. |
| DATA-SUPABASE-VALIDATE-001 | warn | supabase | no | Supabase mutation payload ${match[1]} appears without obvious validation context. |

## Rule details

### DATA-ANY-001

- Severity: warn
- Category: typing
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:172
- Summary: any is used in a data-critical path.
- Remediation: Replace any with validated schema output or explicit domain types.

### DATA-CAST-001

- Severity: warn
- Category: typing
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:182
- Summary: Double assertion detected in a data path.
- Remediation: Validate the source value before narrowing it to the target type.

### DATA-ID-001

- Severity: error
- Category: identity
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:252
- Summary: Timestamp/random-generated ID detected in a write path.
- Remediation: Use stable UUID helpers or repository-standard ID generation.

### DATA-JSON-001

- Severity: warn
- Category: parsing
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:203
- Summary: JSON.parse appears without a nearby recovery guard.
- Remediation: Wrap JSON.parse in safe parsing helpers and validate the decoded shape.

### DATA-MONEY-001

- Severity: warn
- Category: money-arithmetic
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:261
- Summary: Floating-point arithmetic on money-like fields detected.
- Remediation: Use integer cents or decimal-safe helpers for money arithmetic.

### DATA-NONNULL-001

- Severity: warn
- Category: nullability
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:191
- Summary: Non-null assertion on chained access detected.
- Remediation: Add explicit guards or fail fast before accessing the value.

### DATA-NUM-001

- Severity: warn
- Category: numeric-validation
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:241
- Summary: Numeric coercion appears without nearby finite/NaN validation.
- Remediation: Validate numeric coercions before persisting or deriving business logic from them.

### DATA-PARSEINT-001

- Severity: warn
- Category: parsing
- Supports fix plan: yes
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:221
- Summary: parseInt appears without an explicit radix.
- Remediation: Pass radix 10 (or the intended radix) and validate the parsed result.

### DATA-SQL-CONCAT-001

- Severity: error
- Category: sql
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:270
- Summary: SQL string concatenation detected.
- Remediation: Parameterize values and keep only reviewed, allowlisted structural fragments dynamic.

### DATA-SQL-PLACEHOLDER-001

- Severity: error
- Category: sql
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:299
- Summary: SQL placeholder count (${placeholderCount}) does not match bound params (${paramCount}).
- Remediation: Align SQL placeholders and the bound params array.

### DATA-SQL-WHERE-001

- Severity: error
- Category: sql
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:323
- Summary: ${verb} statement appears without WHERE.
- Remediation: Add an explicit predicate or move reviewed bulk operations into migrations/admin-only code.

### DATA-SUPABASE-FILTER-001

- Severity: error
- Category: supabase
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:334
- Summary: Supabase ${match[1]} appears without explicit row filters.
- Remediation: Scope mutations with eq/match/filter before executing the write.

### DATA-SUPABASE-SELECT-001

- Severity: warn
- Category: supabase
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:343
- Summary: Supabase select(*) detected.
- Remediation: Select explicit columns to reduce schema drift and overfetch risk.

### DATA-SUPABASE-VALIDATE-001

- Severity: warn
- Category: supabase
- Supports fix plan: no
- Source: .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js:354
- Summary: Supabase mutation payload ${match[1]} appears without obvious validation context.
- Remediation: Parse or normalize mutation payloads before insert/update/upsert calls.

