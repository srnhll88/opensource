# Export patch spec

Codex should patch `design-system-v2/components/index.ts` so that the repo exports:

- `AppPressable`
- `AppIconAction`

If the file already exports them, verify that the implementation paths resolve correctly.

Do not leave the repo in a state where components import `AppIconAction` from the DS index or component folder but the file is missing.
