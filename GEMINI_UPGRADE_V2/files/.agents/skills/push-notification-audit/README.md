# Push Notification Audit

This skill provides automated static scanning of `notifications/` features to ensure push reliability, token lifecycle safety, and preference checking.

## Key Checks

- **Token Lifecycle Safety (`PUSH-NOTIF-001`)**: Ensures push tokens have cleanup and error handling on registration failures.
- **Preference Verification (`PUSH-NOTIF-002`)**: Assures client preference gating is checked before sending notifications.
- **Channel Categories (`PUSH-NOTIF-003`)**: Verifies that notifications declare a channel ID or category.
- **Queue Retry Resilience (`PUSH-NOTIF-004`)**: Assures the notification queue implements a maximum retry limit.

## Usage

```bash
node .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js --output=.tmp/push-audit/report.json
```

## Companions

- `references/skill-contract.json`
- `references/operating-playbook.md`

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
