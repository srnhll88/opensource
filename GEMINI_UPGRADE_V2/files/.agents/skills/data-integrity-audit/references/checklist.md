# data-integrity-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [DATA-ID-001] Timestamp/random-generated ID detected in a write path.
  - Expected fix: Use stable UUID helpers or repository-standard ID generation.
- [DATA-SQL-CONCAT-001] SQL string concatenation detected.
  - Expected fix: Parameterize values and keep only reviewed, allowlisted structural fragments dynamic.
- [DATA-SQL-PLACEHOLDER-001] SQL placeholder count (${placeholderCount}) does not match bound params (${paramCount}).
  - Expected fix: Align SQL placeholders and the bound params array.
- [DATA-SQL-WHERE-001] ${verb} statement appears without WHERE.
  - Expected fix: Add an explicit predicate or move reviewed bulk operations into migrations/admin-only code.
- [DATA-SUPABASE-FILTER-001] Supabase ${match[1]} appears without explicit row filters.
  - Expected fix: Scope mutations with eq/match/filter before executing the write.

## Warning review

- [DATA-ANY-001] any is used in a data-critical path.
  - Expected fix: Replace any with validated schema output or explicit domain types.
- [DATA-CAST-001] Double assertion detected in a data path.
  - Expected fix: Validate the source value before narrowing it to the target type.
- [DATA-JSON-001] JSON.parse appears without a nearby recovery guard.
  - Expected fix: Wrap JSON.parse in safe parsing helpers and validate the decoded shape.
- [DATA-MONEY-001] Floating-point arithmetic on money-like fields detected.
  - Expected fix: Use integer cents or decimal-safe helpers for money arithmetic.
- [DATA-NONNULL-001] Non-null assertion on chained access detected.
  - Expected fix: Add explicit guards or fail fast before accessing the value.
- [DATA-NUM-001] Numeric coercion appears without nearby finite/NaN validation.
  - Expected fix: Validate numeric coercions before persisting or deriving business logic from them.
- [DATA-PARSEINT-001] parseInt appears without an explicit radix.
  - Expected fix: Pass radix 10 (or the intended radix) and validate the parsed result.
  - The executable audit can emit a fix plan for this rule when requested.
- [DATA-SUPABASE-SELECT-001] Supabase select(*) detected.
  - Expected fix: Select explicit columns to reduce schema drift and overfetch risk.
- [DATA-SUPABASE-VALIDATE-001] Supabase mutation payload ${match[1]} appears without obvious validation context.
  - Expected fix: Parse or normalize mutation payloads before insert/update/upsert calls.

