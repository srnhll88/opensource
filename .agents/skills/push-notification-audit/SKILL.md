---
name: push-notification-audit
description: audit notification feature code (token lifecycle, queue retry, channel configuration, preference enforcement) for correctness and reliability. Use when editing push service, template, queue, or settings.
---

# Push Notification Audit

## Mission

Static push notification surface scanner checking for token registration lifecycle, channel categories, preference validation, and retry queue resilience.

## Use this skill when

- a patch changes `notifications/` code or files
- modifying database tables (`push_tokens`, `notification_queue`, `user_notification_preferences`)
- updating push templates or delivery logic

## Read first in this repo

1. Read `docs/NOTIFICATIONS.md` — system architecture for push services
2. Read `notifications/core/NotificationManager.ts` — push manager lifecycle

## Repo hotspots to inspect first

- `notifications/push/PushTokenManager.ts` — token registration and cleanup
- `notifications/services/NotificationQueueService.ts` — queue retry/idempotency
- `notifications/services/PreferencesGateService.ts` — preference checking before push

## Investigation flow

1. Parse code files in `notifications/`.
2. Inspect if token registration handles cleanup or error states.
3. Verify if push commands enforce preferences before send.
4. Verify if queue runs have retries or retry counts.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js --output=.tmp/push-audit/report.json
```

## Inputs this skill expects

- files under `notifications/**`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/push-notification-audit/scripts/run_push_notification_audit.js`

## Repo-specific triage questions

- does token registration handle cleanup on invalid/stale tokens?
- do push notifications check preferences before sending?
- does the queue service specify maximum retry count?

## Manual verification after fixes

- run local notification tests inside mock environment
- test push token registration and check database inserts in local Supabase

## Boundaries and false-positive guards

- ignore minor formatting or log warnings in notification templates
- local notification scheduling does not require remote token registration check

## Follow-up skill chain

- `offline-sync-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.


## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
