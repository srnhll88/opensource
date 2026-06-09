# Push Notification Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `docs/NOTIFICATIONS.md` — push architecture
2. Read `notifications/core/NotificationManager.ts` — manager implementation

## Repo hotspots to inspect first

- `notifications/push/PushTokenManager.ts` — token registration and cleanup
- `notifications/services/NotificationQueueService.ts` — queue retry logic
- `notifications/services/PreferencesGateService.ts` — user settings verification

## Triage questions

- is there a push token registration cleanup strategy?
- does the queue service retry mutates correctly?

## Recommended execution rhythm

1. Run the push notification audit.
2. Inspect if token registers handle cleanup.
3. Verify that push commands gate by user settings.

## Manual verification after fixes

- confirm mock notifications can launch on local simulators
- test queue failures using mocked network failures to verify retries behave correctly

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/push-notification-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#push-notification-audit`
