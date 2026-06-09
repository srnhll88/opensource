# Repo Hotspots by Skill

This guide maps each skill to the **real** repo paths it should inspect first. All paths below were verified against this snapshot (Expo Local-First Starter Kit). Use `features/tasks` as the canonical feature; `auth/` and `notifications/` are the other user-facing surfaces.

## `accessibility-audit`

### Read first
- `docs/DESIGN_SYSTEM.md` — UI / design-system rules
- `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` — canonical DSv2 ownership and shell components
- `design-system-v2/components/screen/SCREEN_COMPONENT_REFACTOR_SPEC.md` — screen shell expectations
- `design-system-v2/accessibility/` — FocusScope, LiveRegion, SkipLink, KeyboardShortcuts

### Hotspots
- `features/tasks/screens/**` and `features/tasks/components/**`
- `auth/screens/**`, `notifications/screens/**`
- `design-system-v2/components/**` — shared Button, Pressable, Form, Image wrappers
- `design-system-v2/components/screen/**` — canonical shells that can hide inherited semantics

## `audit-triage-orchestrator`

### Read first
- `.agents/skills/COMMAND_CATALOG.json` — command templates and follow-up chains
- `.agents/skills/END_TO_END_WORKFLOWS.md` — orchestration order
- `.agents/skills/tests/**` — contract/smoke coverage for the orchestrator

### Hotspots
- `features/tasks/**` — the changed feature scope child audits normalize around
- `.tmp/audit-triage/**` — colocated work dir for nested audit outputs

## `data-integrity-audit`

### Read first
- `database/schema.ts` and `database/schemas/*.schema.ts`
- `database/sync-rules/sync-rules.yaml` — replication boundaries
- `database/connector.ts` — upload queue, dependency ordering, conflict handling
- `supabase/functions/**` — server-side code that shapes records before sync

### Hotspots
- `features/tasks/services/**`, `features/tasks/types/**`
- `database/utils/**` — sqlSecurity, safeJson, queryHelpers, queryMonitor
- `supabase/**` — SQL assets when the patch touches DB boundaries

## `design-system-compat-auditor`

### Read first
- `docs/DESIGN_SYSTEM.md` — canonical UI guide
- `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` — DSv2 ownership and canonical imports
- `design-system-v2/components/screen/index.ts` — exported canonical screen shells
- `.ui-audit-config.json` (optional; defaults apply when absent)

### Hotspots
- `features/tasks/screens/**`, `features/tasks/components/**`
- `design-system-v2/components/**`
- `design-system-v2/components/screen/**`

## `feature-deep-audit`

### Read first
- `auth/constants/featureRegistry.ts` — feature registration / ownership metadata
- `features/tasks/services/**`, `features/tasks/hooks/**`

### Hotspots
- `features/tasks/services/**` — async workflows, persistence, sync boundaries
- `features/tasks/hooks/**` — stateful hooks; stale closures, duplicated effects
- `features/tasks/types/**` — record-shape dependencies

## `feature-security-audit`

### Read first
- `database/connector.ts`, `database/utils/sqlSecurity.ts`
- `config/supabase.ts`, `supabase/functions/**`
- `auth/services/**`, `auth/validators/**`

### Hotspots
- `features/tasks/services/**` — query construction, data writes
- `auth/**` — auth, deep links, session handling
- `supabase/functions/**` — edge functions and privileged routes

## `feature-ship-readiness`

### Read first
- `auth/constants/featureRegistry.ts`
- `features/tasks/**`, `__tests__/**`
- `database/schema.ts`, `database/sync-rules/sync-rules.yaml`

### Hotspots
- `features/tasks/{screens,services,hooks,types}/**`
- `__tests__/**` — evidence of executable tests

## `i18n-audit`

### Read first
- `localization/translations/{en,tr,es,ar,fr,de}/**`
- `localization/**` — i18n setup and helpers

### Hotspots
- `features/tasks/**`, `auth/**`, `notifications/**` — user-visible copy, alerts, empty states
- `localization/translations/ar/**` — RTL coverage

## `offline-sync-audit`

### Read first
- `database/PowerSyncProvider.tsx`, `database/connector.ts`, `database/powersync.ts`
- `database/sync-rules/sync-rules.yaml`
- `docs/SYNC_AND_CONFLICTS.md`

### Hotspots
- `features/tasks/services/**` — write paths that must survive reconnect/retry
- `shared/offlineStorageService.ts`
- `database/utils/**`

## `performance-audit`

### Read first
- `perf-budgets.json`
- `docs/PERFORMANCE.md`

### Hotspots
- `features/tasks/screens/**`, `features/tasks/components/**` — long lists, image-heavy screens
- `design-system-v2/animations/**`
- `notifications/services/**` — polling/timers/background work

## `screen-system-migrator`

### Read first
- `design-system-v2/components/screen/index.ts` and `Screen.tsx`
- `design-system-v2/components/screen/SCREEN_COMPONENT_REFACTOR_SPEC.md`
- `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md`

### Hotspots
- `features/tasks/screens/**`, `auth/screens/**`, `notifications/screens/**`

## `supabase-powersync-data-layer`

### Read first
- `database/PowerSyncProvider.tsx`, `database/connector.ts`, `database/powersync.ts`, `database/schema.ts`
- `database/sync-rules/sync-rules.yaml`
- `docs/DATABASE.md`, `docs/SYNC_AND_CONFLICTS.md`

### Hotspots
- `features/tasks/services/**`, `features/tasks/hooks/**`
- `database/**`, `supabase/**`

## `testing-quality-audit`

### Read first
- `jest.config.js`, `jest.setup.js`
- `__tests__/**`

### Hotspots
- `features/tasks/**`, `database/**`, `auth/**` — services/hooks that need executable coverage
- `__tests__/**` — test hygiene, skips, flake sources

## `maestro-skill`

### Read first
- `.maestro/{smoke,auth,task-crud,offline-sync}.yaml`
- `.github/workflows/e2e.yml`

### Hotspots
- `features/tasks/screens/**`, `auth/screens/**`, `notifications/screens/**`
- `design-system-v2/components/**` — stable testID / accessibility-label source
