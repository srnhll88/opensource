# Repo Testing System Reference

Use this file when planning, authoring, repairing, or promoting Maestro flows for this actual repo snapshot.

## Current project facts

- App id: `com.example.expolocalfirststarter`.
- Existing Maestro root: `.maestro/`.
- Existing flows: `.maestro/smoke.yaml`, `.maestro/auth.yaml`, `.maestro/task-crud.yaml`, `.maestro/offline-sync.yaml`.
- E2E CI workflow: `.github/workflows/e2e.yml` when present.
- Canonical feature under test: `features/tasks/`.
- Other user-facing surfaces: `auth/`, `notifications/`.
- UI source of truth: `design-system-v2/components/**` and `docs/DESIGN_SYSTEM.md`.

## Existing roots

Feature and app roots:

```text
features/tasks
auth
notifications
design-system-v2/components
design-system-v2/components/screen
.maestro
__tests__
```

Do not invent game roots, budget/books/places/workout roots, or generated test-discovery scripts unless they are actually added to the repo.

## Flow authoring rules

- Prefer stable accessibility labels and stable `testID` values from design-system components.
- Treat old `testID` values as untrusted until one local run proves they work.
- Keep destructive flows idempotent by creating their own test data or cleaning up safely.
- Prefer small, composable flows: smoke, auth, task CRUD, offline sync.
- Keep drafts separate from production CI flows until verified.

## Suggested output locations for new discovery tooling

If a future test-discovery tool is added, use:

```text
.tmp/test-discovery/manifest.json
.tmp/test-discovery/coverage-map.md
.tmp/test-discovery/missing-selectors.md
.tmp/test-discovery/blocked-surfaces.md
.tmp/test-discovery/seed-data-plan.md
.tmp/test-discovery/maestro-promotion-plan.md
```

Do not document these outputs as existing until the tool exists.

## Coverage states

- `covered`
- `drafted`
- `partial`
- `audit_only`
- `missing`
- `blocked`
- `not_applicable`

Never count `.maestro/drafts` as production coverage.

## Selector trust states

- `legacy_testid_untrusted`
- `missing`
- `ambiguous`
- `dynamic`
- `label_only`
- `new_selector_pending_runtime_check`
- `verified_selector`

## Priority

- P0: launch, auth, navigation shell, data loss, account/security-visible failures.
- P1: task CRUD, forms, high-use lists, permissions, sync/offline.
- P2: notifications, settings, filters, secondary screens.
- P3: rare branches, help/about, low-risk cosmetic paths.

Start with:

```text
auth
features/tasks
notifications
design-system-v2/components/screen
```

## Report summary format

```text
Target: features/tasks
Screens: <count>
Surfaces: <count>
Jest evidence: <weak|partial|strong>
Maestro executable: <count>
Maestro drafts: <count>
Ignored legacy testIDs: <count>
Blocked: <count>
Top blockers: missing verified selectors, missing seed data, unknown destructive side effects
Next: add selectors to create/edit forms, define task seed fixture, generate or repair flow
```
