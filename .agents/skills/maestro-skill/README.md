# maestro-skill

Guidance-only skill for planning, authoring, repairing, promoting, and running **Maestro** end-to-end UI flows for this Expo / React Native local-first app. It does not emit executable scanner artifacts.

## What it covers

This skill is grounded in the real flow suite under `.maestro/`:

- `.maestro/smoke.yaml` — app launches and renders the first screen
- `.maestro/auth.yaml` — sign-in against local Supabase
- `.maestro/task-crud.yaml` — create / edit / complete a task (local-first write path)
- `.maestro/offline-sync.yaml` — create offline, then sync on reconnect (the headline feature)

Flows run in CI via `.github/workflows/e2e.yml` on an Android emulator.

## When to use

- a patch changes screens, navigation, forms, or the critical task / auth / offline-sync flows
- flows under `.maestro/` must be created, repaired, promoted, or run
- a release review needs smoke + critical-path coverage before merge

## How to use

1. Read `.maestro/` and extend existing flows rather than duplicating them.
2. Prefer stable user-visible text and accessibility labels as selectors; add `testID`s in the DSv2 component when needed.
3. Keep flows small, tagged, deterministic, and free of destructive side effects in smoke runs.
4. Verify with `maestro test .maestro/<flow>.yaml`, then promote.

This skill supports no changed-files scanning of its own; scope it by choosing which screens/flows to author or run.

## Machine-readable metadata

- `references/skill-contract.json`
- `references/operating-playbook.md`

See also `../SUITE_MANIFEST.json` and `../COMMAND_CATALOG.json`.
