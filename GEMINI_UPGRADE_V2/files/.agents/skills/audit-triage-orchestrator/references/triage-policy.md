# Triage Policy

## Canonical triage order

Use this order when several audits report the same change:

1. `feature-security-audit` (`security`)
2. `data-integrity-audit` (`data-integrity`)
3. `offline-sync-audit` (`offline-sync`)
4. `accessibility-audit` (`accessibility`)
5. `performance-audit` (`performance`)
6. `i18n-audit` (`i18n`)
7. `design-system-compat-auditor` (`ui`)
8. `testing-quality-audit` (`testing-quality`)

The suite may execute in a different order. Triage order is independent from execution order.

## Decision-owner rules

- `feature-security-audit` (`security`) owns authz, tenant isolation, injection, secrets, unsafe URLs/storage, and RLS concerns.
- `data-integrity-audit` (`data-integrity`) owns parsing, coercion, IDs, timestamps, money, SQL correctness, and write-shape safety.
- `offline-sync-audit` (`offline-sync`) owns retry, queueing, conflict handling, transaction boundaries, reconnect safety, and sync parity.
- `accessibility-audit` (`accessibility`) owns screen-reader semantics, focus order, labels, hit targets, keyboard flow, and dynamic type.
- `performance-audit` (`performance`) owns latency, query cost, bundle/startup weight, render churn, and runtime budget regressions.
- `i18n-audit` (`i18n`) owns missing translations, pluralization, locale-sensitive formatting, and hard-coded copy.
- `design-system-compat-auditor` (`ui`) owns design-system shell usage, token violations, visual consistency, and component contract drift.
- `testing-quality-audit` (`testing-quality`) owns missing tests, brittle mocks, async hygiene, and weak coverage around risky paths.

## Tie-break rules

- If the issue can expose or cross user data, `security` wins even if integrity or sync audits also flag it.
- If the issue can corrupt data but is not primarily an exploit or scope problem, `data-integrity` wins.
- If the main failure mode appears during reconnect, replay, or conflict resolution, `offline-sync` wins.
- If the issue is mainly cost or smoothness, `performance` wins.
- `testing-quality` does not take ownership away from product-risk audits; it records confidence debt around them.

## Audit sets by change type

- Data model or service changes:
  - `feature-security-audit` (`security`)
  - `data-integrity-audit` (`data-integrity`)
  - `offline-sync-audit` (`offline-sync`)
  - `performance-audit` (`performance`)
  - `testing-quality-audit` (`testing-quality`)
- UI-heavy screen or component changes:
  - `design-system-compat-auditor` (`ui`)
  - `accessibility-audit` (`accessibility`)
  - `i18n-audit` (`i18n`)
  - `performance-audit` (`performance`)
  - `testing-quality-audit` (`testing-quality`)
- Notification or deep-link changes:
  - `feature-security-audit` (`security`)
  - `accessibility-audit` (`accessibility`)
  - `i18n-audit` (`i18n`)
  - `testing-quality-audit` (`testing-quality`)
- Copy-only or locale-formatting changes:
  - `i18n-audit` (`i18n`)
  - `accessibility-audit` (`accessibility`)

## Output contract

The final triage summary should list:

1. Blocking issues first.
2. One root-cause owner per issue.
3. Other affected audits as secondary evidence.
4. The minimum audit subset to re-run after fixes.
5. Run-scoped suite output paths so triage does not depend on stale repo-wide reports.

## Execution notes

- When triaging a single feature directory such as `features/<feature>`, route `security` through `.agents/skills/feature-security-audit/scripts/run_feature_security_audit.js` instead of the repo-wide security master audit.
- Keep raw suite output separate from the orchestrated fix queue:
  - `<output>.suite.json` for raw per-audit execution details
  - `<output>.json` for grouped fix issues
  - `<output>.md` for a human-readable queue
- Group repeated `testing-quality` coverage findings by feature area (`hooks`, `services`, `screens`) so the queue stays actionable instead of listing one coverage issue per file.
