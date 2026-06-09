---
name: maestro-skill
description: Plan, author, repair, promote, and run Maestro end-to-end UI flows for this Expo / React Native local-first app. Use when a patch changes screens, navigation, forms, or the critical task / auth / offline-sync paths and needs deterministic E2E coverage, or when flows under .maestro/ must be created, fixed, or verified. Treat any pre-existing testID as untrusted legacy evidence until validated.
---

# Maestro E2E Skill

## Mission

Guidance-only skill for building and maintaining deterministic Maestro E2E coverage of this repo's critical paths. This skill does not emit executable scanner artifacts; it plans, authors, and verifies `.maestro/*.yaml` flows.

## Use this skill when

- a patch changes screens, navigation, forms, or the critical task / auth / offline-sync flows
- flows under `.maestro/` must be created, repaired, promoted, or run
- a release review needs smoke + critical-path UI coverage before merge

## Read first in this repo

1. `.maestro/` — the real flow suite already present: `smoke.yaml`, `auth.yaml`, `task-crud.yaml`, `offline-sync.yaml`
2. `.github/workflows/e2e.yml` — how flows run in CI (Android emulator + Maestro)
3. `docs/DESIGN_SYSTEM.md` — UI ownership; selectors should target DSv2 components and stable labels
4. `features/tasks/screens/**` and `auth/screens/**` — the primary user-facing entrypoints to cover
5. `references/flow-authoring-rules.md`, `references/official-maestro-reference.md`, `references/repo-testing-system.md`

## Repo hotspots to inspect first

- `features/tasks/screens/**` — task list, create, edit, complete (the headline local-first write path)
- `auth/screens/**` — sign-in / sign-up flows that gate every other screen
- `notifications/screens/**` — user-facing notification surfaces
- `database/PowerSyncProvider.tsx`, `database/connector.ts` — sync state that `offline-sync.yaml` exercises
- `design-system-v2/components/**` — where stable `testID`s and accessibility labels should originate

## Investigation flow

1. Resolve the smallest target (a feature, screen group, or changed-files scope) that represents the patch.
2. Read the existing `.maestro/` flows before authoring new ones; extend, do not duplicate.
3. Inventory screens, navigation, interactive controls, forms, and loading/empty/error/offline states for the target.
4. Identify selector readiness: prefer stable user-visible text and accessibility labels; add `testID`s in the DSv2 component when needed.
5. Author small, tagged, deterministic flows; keep destructive/side-effecting actions out of smoke flows.
6. Verify selector stability, route entry, seed-data needs, and cleanup before promoting a flow.

## Non-negotiable rules

- Treat Maestro work as test automation, not UI redesign.
- No blind random tapping; no coordinate taps except as a clearly-marked temporary diagnostic.
- No destructive, purchase, share, notification-send, logout, or external side effects in smoke flows.
- Generated drafts are not production coverage; do not claim full coverage when selectors, route entry, seed data, or cleanup are missing.
- Do not trust pre-existing `testID` values; record them as `legacy_testid_untrusted` until validated.
- Keep flows small, tagged, deterministic, and feature-scoped. Preserve unrelated worktree changes.

## Inputs this skill expects

- the real flow suite under `.maestro/**`
- screen and component sources under `features/**`, `auth/**`, `notifications/**`, `design-system-v2/**`
- a seeded local Supabase test user for auth/task flows (see `scripts/seed/`)

## Output contract

- guidance only: Maestro flow plans, authored `.maestro/*.yaml` flows, and a verification checklist
- this skill does not emit JSON/Markdown/SARIF scanner artifacts

## Manual verification after authoring

- run `maestro test .maestro/smoke.yaml` locally or via `.github/workflows/e2e.yml`
- confirm each flow passes twice in a row (determinism) and cleans up created data
- confirm selectors resolve without coordinate fallbacks

## Follow-up skill chain

- `accessibility-audit` — validate the same screens for a11y semantics
- `design-system-compat-auditor` — confirm selectors target canonical DSv2 components
- `testing-quality-audit` — confirm unit/integration coverage complements E2E

Use `references/skill-contract.json` for machine-readable metadata. Use `references/operating-playbook.md` for the repo-aware read order and verification checklist.

## References

- `references/flow-authoring-rules.md`
- `references/official-maestro-reference.md`
- `references/repo-testing-system.md`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../SUITE_MANIFEST.json`
- `../COMMAND_CATALOG.json`
