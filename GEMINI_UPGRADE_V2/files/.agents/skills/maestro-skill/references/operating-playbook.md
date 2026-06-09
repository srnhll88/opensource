# Maestro Skill — Operating Playbook

This is the repo-aware read order and verification checklist for Maestro E2E work in this Expo / React Native local-first app. This skill is guidance-only and emits no scanner artifacts.

## Repo hotspots to inspect first

1. `.maestro/smoke.yaml`, `.maestro/auth.yaml`, `.maestro/task-crud.yaml`, `.maestro/offline-sync.yaml` — the real existing flows.
2. `.github/workflows/e2e.yml` — the CI execution path (Android emulator + Maestro).
3. `docs/DESIGN_SYSTEM.md` and `design-system-v2/components/screen/index.ts` — selector ownership.
4. `features/tasks/screens/**`, `auth/screens/**`, `notifications/screens/**` — the surfaces to cover.
5. `database/PowerSyncProvider.tsx`, `database/connector.ts` — sync state exercised by `offline-sync.yaml`.

## Authoring checklist

- [ ] Extend an existing flow before creating a new one.
- [ ] Selectors use stable user-visible text or accessibility labels; new `testID`s live in DSv2 components.
- [ ] Flow is small, tagged, and scoped to one feature or critical path.
- [ ] No destructive/side-effecting actions in smoke flows.
- [ ] Seed data and cleanup are explicit when the flow mutates state.

## Manual verification after fixes

- [ ] `maestro test .maestro/<flow>.yaml` passes locally.
- [ ] Flow passes twice consecutively (deterministic).
- [ ] Created records are cleaned up; no cross-test pollution.
- [ ] No coordinate-tap fallbacks remain.

## Escalate to

- `accessibility-audit` when the covered screens need a11y semantics validated.
- `design-system-compat-auditor` when selectors reveal non-canonical components.
- `testing-quality-audit` when E2E gaps imply missing unit/integration coverage.

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/maestro-skill/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#maestro-skill`
