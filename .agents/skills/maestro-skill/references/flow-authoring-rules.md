# Flow Authoring Rules

Use this file when writing or repairing Maestro YAML.

## File Placement

Drafts:

```text
.maestro/drafts/generated/<target>/<category>/<flow_name>.yaml
```

Promoted tests:

```text
.maestro/tests/<target>/<category>/<flow_name>.yaml
```

Reusable subflows:

```text
.maestro/subflows/common/<name>.yaml
.maestro/subflows/<target>/<name>.yaml
```

## Flow Shape

```yaml
appId: com.example.expolocalfirststarter
name: Budget transaction create validation
tags:
  - form
  - budget
  - generated
---
- launchApp
- runFlow: ../../../subflows/budget/open_transaction_create.yaml
- assertVisible: New Transaction
```

Use `appId`, `name`, and `tags` in every promoted flow. Drafts should also include them whenever possible.

## Selector Policy

Allowed in promoted flows:

- stable visible text for static user-facing labels
- stable accessibility labels
- freshly verified IDs
- relational selectors anchored to stable labels
- state filters such as `enabled: true`

Blocked in promoted flows:

- old unverified `testID` selectors
- coordinate selectors
- dynamic user-data text
- ambiguous labels without relational selector
- raw indexes unless there is no semantic alternative and the flow remains draft-only

## Assertions

Every flow should assert after:

- launch
- route entry
- opening overlay
- filling a form enough to change enabled state
- submit or cancel
- navigation return
- destructive confirmation, if allowed

Prefer:

```yaml
- assertVisible: Transaction
- assertNotVisible: Loading
- tapOn:
    text: Save
    enabled: true
```

## Forms

Form flow minimum:

- open screen
- assert title/root
- assert submit disabled or validation visible
- fill required fields with deterministic data
- assert submit enabled
- cancel or submit based on safety

Use unique test data:

```text
E2E ${MAESTRO_TEST_RUN_ID}
```

If cleanup is not available, keep submit paths as draft or use cancel-only flows.

## Lists And Cards

List flow minimum:

- open list
- assert list root or title
- assert empty or seeded item
- search/filter/sort if present
- tap one deterministic row only when it has stable text or verified selector
- assert detail screen

## Overlays And Pickers

Overlay flow minimum:

- open overlay
- assert overlay title/root
- select or dismiss
- assert returned screen state

Do not test every picker value in Maestro. Use one deterministic value and cover logic elsewhere.

## Destructive And External Actions

Destructive examples:

- delete
- reset
- archive
- clear
- logout
- remove account
- cancel subscription

External examples:

- purchase
- share
- email
- SMS
- browser link
- import/export
- notification send
- camera/media picker

Rules:

- Never include these in smoke.
- Tag destructive flows with `destructive` and usually `nightly`.
- Require isolated seed data.
- Require cleanup or reversible state.
- For external paths, prefer asserting that the option appears, not executing it.

## Games

Use Maestro for shell confidence:

- open game menu
- choose difficulty
- start game
- perform one deterministic action
- pause/resume if available
- open stats/settings
- return

Use Jest for:

- rules
- scoring
- board generation
- win/loss detection
- AI
- timers
- serialization

## Promotion Checklist

Promote only when all are true:

- deterministic route entry
- no old unverified `testID`
- no coordinates
- clear assertions
- seed data ready
- cleanup ready for mutations
- correct tags
- local run passes
- repeated local run passes when stateful

If any item fails, keep the flow in drafts and write the blocker in `.tmp/test-discovery/blocked-surfaces.md`.
