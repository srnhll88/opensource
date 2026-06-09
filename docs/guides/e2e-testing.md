# End-to-End Testing with Maestro

This repo includes Maestro flow files under:

```text
.maestro/
```

Current flows:

- `smoke.yaml` — launches the app and checks the first screen.
- `auth.yaml` — covers the authentication entry path.
- `task-crud.yaml` — covers the core task flow.
- `offline-sync.yaml` — covers offline/sync behavior.

## Run a flow

Install Maestro from <https://maestro.mobile.dev/> and start a simulator or
emulator. Then run:

```bash
maestro test .maestro/smoke.yaml
```

Run all current flows:

```bash
maestro test .maestro
```

## Golden path to keep healthy

The most important public demo path is:

1. open the app,
2. reach the tasks screen,
3. create a task,
4. mark it complete,
5. verify offline behavior,
6. reconnect and verify sync.

When adding new screens, add stable `testID` values so Maestro can find them.

## CI note

The `.github/workflows/e2e.yml` workflow is the place to run Maestro in CI. Keep
the smoke flow small so it stays fast and reliable.
