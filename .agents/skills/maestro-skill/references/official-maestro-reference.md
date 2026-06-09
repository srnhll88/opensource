# Official Maestro Reference

Last checked against official Maestro docs: 2026-05-04.

Use this file as a compact reference. If exact behavior matters, verify against the official docs before editing.

Official sources:

- https://docs.maestro.dev/maestro-cli
- https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli
- https://docs.maestro.dev/maestro-cli/run-your-first-test-with-the-maestro-cli
- https://docs.maestro.dev/maestro-cli/maestro-cli-commands-and-options
- https://docs.maestro.dev/maestro-cli/environment-variables
- https://docs.maestro.dev/maestro-flows
- https://docs.maestro.dev/get-started/supported-platform/react-native
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/how-to-use-selectors
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/nested-flows
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/wait-commands
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/loops
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/conditions
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/parameters-and-constants
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/hooks
- https://docs.maestro.dev/maestro-flows/flow-control-and-logic/permissions
- https://docs.maestro.dev/maestro-flows/javascript/javascript-overview
- https://docs.maestro.dev/maestro-flows/javascript/make-http-requests
- https://docs.maestro.dev/maestro-flows/javascript/generate-synthetic-data
- https://docs.maestro.dev/reference/workspace-configuration
- https://docs.maestro.dev/maestro-flows/workspace-management/test-discovery-and-tags
- https://docs.maestro.dev/maestro-flows/workspace-management/test-reports-and-artifacts
- https://docs.maestro.dev/maestro-cloud
- https://docs.maestro.dev/maestro-cloud/ci-cd-integration/github-actions

## Flow Basics

Maestro flows are YAML files with a configuration block, then `---`, then commands.

```yaml
appId: com.example.app
name: Login smoke
tags:
  - smoke
  - auth
---
- launchApp
- assertVisible: Login
```

Keep each flow focused on one journey or one screen behavior. Reuse subflows with `runFlow`.

## Selectors

Maestro interacts through the accessibility tree. Common selector forms:

```yaml
- tapOn: Login

- tapOn:
    text: Login
    enabled: true

- tapOn:
    id: submit_button
    enabled: true

- tapOn:
    text: Edit
    below: Profile
```

Official docs recommend visible text for user-facing static content, IDs for language-independent stability, relational selectors for disambiguation, regex for dynamic values, and state selectors like `enabled: true` before actions.

Repo override: old existing `testID` values are untrusted. Do not treat `id` selectors as ready unless newly added or freshly verified.

## Workspace Configuration

Use `.maestro/config.yaml` for larger suites.

Important keys:

- `appId`
- `flows`
- `env`
- `testOutputDir`
- `includeTags`
- `excludeTags`
- `executionOrder`

Folder discovery is not automatically recursive unless configured with patterns such as `tests/**`.

## CLI Commands

Common local commands:

```powershell
maestro --version
maestro test flow.yaml
maestro test .maestro/tests --config .maestro/config.yaml
maestro test .maestro/tests --include-tags=smoke
maestro test .maestro/tests --exclude-tags=destructive,flaky
maestro test .maestro/tests --format=JUNIT --output=.tmp/maestro-local/report.xml
maestro test .maestro/tests --test-output-dir=.tmp/maestro-local
maestro test .maestro/tests --shards=2
maestro record .maestro/tests/auth/login.yaml
maestro start-device --platform=android
maestro cloud --app-file app.apk --flows .maestro/tests
```

Useful flags:

- `--config=<file>`
- `--device=<id>` or `--udid=<id>`
- `--platform=android|ios|web`
- `--include-tags=<tags>`
- `--exclude-tags=<tags>`
- `--format=JUNIT|HTML|NOOP`
- `--output=<path>`
- `--test-output-dir=<path>`
- `--debug-output=<path>`
- `--flatten-debug-output`
- `--shards=<count>`
- `--verbose`
- `-e`, `--env=<KEY=VALUE>`

## Nested Flows

Use `runFlow` for login, reset, navigation, and repeated setup.

```yaml
- runFlow:
    file: ../common/login.yaml
    env:
      USERNAME: ${USERNAME}
      PASSWORD: ${PASSWORD}
```

## Tags

Tags control local and CI execution:

```yaml
tags:
  - smoke
  - navigation
  - budget
```

Multiple include tags use OR logic. Exclude tags remove matching flows after inclusion.

Recommended repo tags:

- `smoke`
- `navigation`
- `form`
- `collection`
- `overlay`
- `picker`
- `state`
- `auth`
- `permission`
- `offline`
- `sync`
- `destructive`
- `external`
- `nightly`
- `release`
- `local`
- `generated`
- `promoted`
- `flaky`

## CI And Cloud

For local CI, run promoted flows with tags and JUnit output. For Maestro Cloud, use named parameters such as `--app-file` and `--flows`; official docs recommend named parameters for long-lived scripts.

Do not upload secrets in flow files. Use environment variables or CI secrets.
