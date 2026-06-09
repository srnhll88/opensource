# expo-config-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [EXPO-CONF-001] iOS permission usage description string is missing or empty in app.json.
  - Expected fix: Provide a clear user-facing description string under expo.ios.infoPlist (e.g. NSCameraUsageDescription).
- [EXPO-CONF-003] App URL scheme is missing in app.json.
  - Expected fix: Set expo.scheme in app.json to support deep linking and redirect flows.

## Warning review

- [EXPO-CONF-002] Runtime version or updates configuration is missing in app.json.
  - Expected fix: Declare expo.runtimeVersion and configure expo.updates policy for EAS compatibility.
- [EXPO-CONF-004] New architecture flag newArchEnabled is not configured in eas.json profiles.
  - Expected fix: Explicitly configure newArchEnabled under build profiles in eas.json to avoid builder architecture drift.

