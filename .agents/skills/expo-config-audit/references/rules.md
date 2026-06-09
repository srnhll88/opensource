# expo-config-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: expo-config-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| EXPO-CONF-001 | error | permissions | no | iOS permission usage description string is missing or empty in app.json. |
| EXPO-CONF-002 | warn | updates | no | Runtime version or updates configuration is missing in app.json. |
| EXPO-CONF-003 | error | scheme | no | App URL scheme is missing in app.json. |
| EXPO-CONF-004 | warn | new-arch | no | New architecture flag newArchEnabled is not configured in eas.json profiles. |

## Rule details

### EXPO-CONF-001

- Severity: error
- Category: permissions
- Supports fix plan: no
- Source: .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js:17
- Summary: iOS permission usage description string is missing or empty in app.json.
- Remediation: Provide a clear user-facing description string under expo.ios.infoPlist (e.g. NSCameraUsageDescription).

### EXPO-CONF-002

- Severity: warn
- Category: updates
- Supports fix plan: no
- Source: .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js:25
- Summary: Runtime version or updates configuration is missing in app.json.
- Remediation: Declare expo.runtimeVersion and configure expo.updates policy for EAS compatibility.

### EXPO-CONF-003

- Severity: error
- Category: scheme
- Supports fix plan: no
- Source: .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js:33
- Summary: App URL scheme is missing in app.json.
- Remediation: Set expo.scheme in app.json to support deep linking and redirect flows.

### EXPO-CONF-004

- Severity: warn
- Category: new-arch
- Supports fix plan: no
- Source: .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js:41
- Summary: New architecture flag newArchEnabled is not configured in eas.json profiles.
- Remediation: Explicitly configure newArchEnabled under build profiles in eas.json to avoid builder architecture drift.

