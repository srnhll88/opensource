# Repo Context Summary

This skills suite is grounded in the **actual** repo snapshot: the Expo Local-First Starter Kit (React Native / Expo SDK 52, PowerSync + Supabase). Earlier drafts of this suite were grounded against a different, larger app (with `legacy game folders`, `server/`, dozens of features, and `ui_latest/`); those paths do **not** exist here and have been removed.

## Architecture highlights (verified in this snapshot)

- React Native / Expo app using `expo-router`.
- Feature surfaces: `features/tasks/` (the one product feature), plus `auth/` and `notifications/` as first-class app areas.
  - `features/tasks/{components,hooks,screens,services,types}`
  - `auth/{components,hooks,navigation,screens,services,stores,validators,constants}` — includes `auth/constants/featureRegistry.ts`
  - `notifications/{components,context,core,hooks,navigation,push,screens,services,templates,types,utils}`
- Local-first data stack based on PowerSync + Supabase:
  - `database/PowerSyncProvider.tsx`
  - `database/connector.ts`
  - `database/powersync.ts`
  - `database/schema.ts`
  - `database/schemas/*.schema.ts`
  - `database/sync-rules/sync-rules.yaml`
- Real `design-system-v2/` package: `components/`, `forms/`, `accessibility/`, `animations/`, `hooks/`, `premium/`, `showcase/`, `theme/`, `tokens/`, `utils/`.
  - Screen shell ownership in `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md`.
  - Canonical screen shells in `design-system-v2/components/screen/` (e.g. `Screen.tsx`, `SafeFrame.tsx`), exported via `design-system-v2/components/screen/index.ts`.
  - Screen refactor contract in `design-system-v2/components/screen/SCREEN_COMPONENT_REFACTOR_SPEC.md`.
- `shared/` contains `logger.ts`, `ads.ts`, `offlineStorageService.ts` (there is **no** `shared/templates/` directory).
- Localization: `localization/translations/{en,tr,es,ar,fr,de}` (EN/TR/ES/AR/FR/DE; AR enables RTL coverage).
- E2E: `.maestro/{smoke,auth,task-crud,offline-sync}.yaml`, run by `.github/workflows/e2e.yml`.
- Observability/quality scaffolding present at repo root: `observability/sentry.ts`, `shared/logger.ts`, `flags/`, `perf-budgets.json`, `commitlint.config.js`, `.gitleaks.toml`, `release-please-config.json`.
- Long-form docs under `docs/`: `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `DATABASE.md`, `SYNC_AND_CONFLICTS.md`, `ACCESSIBILITY.md`, `PERFORMANCE.md`, `OBSERVABILITY.md`, `THREAT_MODEL.md`, `FEATURE_FLAGS.md`, `NOTIFICATIONS.md`, `COOKBOOK.md`, `FEATURES.md`, `SECURITY_CHECKLIST.md`.

## What is intentionally NOT in this repo

The following were referenced by earlier drafts and are **absent**; skills must not depend on them:

- legacy game trees from older drafts
- `server/`, `server/src/` (server-side logic lives in `supabase/functions/`)
- `ui_latest/ui_guide.md` (UI policy now lives in `docs/DESIGN_SYSTEM.md`)
- `shared/templates/` and `shared/templates/TEMPLATE_SYSTEM_CONTRACT.md` (screen shells live in `design-system-v2/components/screen/`)
- `features/planner`, `features/goals`, `features/activities`, `sample`, `activities-v2`
- `.ui-audit-config.json`, `.ui-baseline.json` are optional policy files; when absent, the UI/design-system audits apply built-in defaults.

## How scanners stay grounded

The executable scanners auto-discover the repo via `_shared/repo_context.js` (`findRepoRoot` + live directory reads), so they already operate correctly on the real tree (e.g. the accessibility scan covers 111 files, i18n covers 111 files). This document and the per-skill docs have been re-grounded so the human/agent guidance matches what the scanners actually see.
