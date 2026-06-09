# Feature Ship Checklist

## Minimum merge checklist

- The feature directory resolves cleanly under `features/<feature>` or an explicit `--feature-dir`.
- The feature has tests under `__tests__/features/<feature>` when business logic, hooks, or screens changed.
- If the feature appears in app navigation or home surfaces, add or update `auth/constants/featureRegistry.ts`.
- If notifications, external links, or route restoration can open the feature, review `notifications/services/DeepLinkService.ts`.
- If the feature stores user-scoped data, add or update:
  - `database/schemas/<feature>.schema.ts`
  - `database/schema.ts`
  - `database/sync-rules/sync-rules.yaml`
  - relevant migrations under `database/migrations`

## Audit selection

- Data model or service changes:
  - `feature-security-audit` (`security`)
  - `data-integrity-audit` (`data-integrity`)
  - `offline-sync-audit` (`offline-sync`)
  - `performance-audit` (`performance`)
  - `testing-quality-audit` (`testing-quality`)
- UI-heavy screen or design-system changes:
  - `design-system-compat-auditor` (`ui`)
  - `accessibility-audit` (`accessibility`)
  - `i18n-audit` (`i18n`)
  - `performance-audit` (`performance`)
  - `testing-quality-audit` (`testing-quality`)
- Notification, route, or deep-link changes:
  - `feature-security-audit` (`security`)
  - `accessibility-audit` (`accessibility`)
  - `i18n-audit` (`i18n`)
  - `testing-quality-audit` (`testing-quality`)
- Pure copy or formatting changes:
  - `i18n-audit` (`i18n`)
  - `accessibility-audit` (`accessibility`)

## Readiness output

The readiness report should answer:

1. What repo contracts are missing?
2. Which smallest audit subset must run for this feature and why, including schema-backed features with light feature-side code?
3. Is there sync/schema risk?
4. Are the generator aliases real?
5. What is the next smallest set of actions before merge?
