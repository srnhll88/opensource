# push-notification-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: push-notification-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| PUSH-NOTIF-001 | error | notifications | no | Push token registration lacks explicit cleanup or error handling. |
| PUSH-NOTIF-002 | error | notifications | no | Missing user notification preference gating check before push dispatch. |
| PUSH-NOTIF-003 | warn | notifications | no | Notification trigger does not specify a channel or category. |
| PUSH-NOTIF-004 | warn | notifications | no | Notification queue does not enforce a maximum retry count limit. |

## Rule details

### PUSH-NOTIF-001

- Severity: error
- Category: notifications
- Supports fix plan: no
- Source: .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js:21
- Summary: Push token registration lacks explicit cleanup or error handling.
- Remediation: Provide catch blocks or invalid token delete routines in the registration lifecycle.

### PUSH-NOTIF-002

- Severity: error
- Category: notifications
- Supports fix plan: no
- Source: .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js:29
- Summary: Missing user notification preference gating check before push dispatch.
- Remediation: Check user notification preferences from the database before triggering a push notification.

### PUSH-NOTIF-003

- Severity: warn
- Category: notifications
- Supports fix plan: no
- Source: .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js:37
- Summary: Notification trigger does not specify a channel or category.
- Remediation: Pass a channelId or categoryId to allow the operating system to categorize the notification.

### PUSH-NOTIF-004

- Severity: warn
- Category: notifications
- Supports fix plan: no
- Source: .agents/skills/push-notification-audit/scripts/run_push_notification_audit.js:45
- Summary: Notification queue does not enforce a maximum retry count limit.
- Remediation: Define a max_retries or retryCount threshold on queue execution loop.

