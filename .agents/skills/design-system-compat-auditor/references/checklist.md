# design-system-compat-auditor review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [DS-FORM-001] App code imports forms from a deep design-system-v2/forms path instead of the public barrel.
  - Expected fix: Import form primitives from design-system-v2/forms so legacy wrappers and canonical exports stay centralized.
  - The executable audit can emit a fix plan for this rule when requested.
- [DS-IMPORT-001] ${decision.family} is imported from a non-canonical design-system-v2 path.
  - Expected fix: Use the canonical path ${canonical} or the relevant public barrel instead of ${nonCanonical}.
  - The executable audit can emit a fix plan for this rule when requested.
- [DS-LAYOUT-003] Ad hoc shadow or elevation styling detected.
  - Expected fix: Use approved elevation tokens or shared surface components instead of per-file shadow definitions.
- [DS-SHELL-001] Route-level screen file does not appear to use a shared template or the canonical Screen shell.
  - Expected fix: Move the screen onto shared/templates where it matches an existing shell, or use design-system-v2/components/screen for canonical Screen composition.
- [DS-SHELL-002] SafeView is legacy compatibility only and should not be used for app screens.
  - Expected fix: Use shared/templates for standard screens or design-system-v2/components/screen for canonical Screen-based layouts.
- [DS-SHELL-003] SafeFrame is a low-level legacy compatibility wrapper and should not be used for route-level app screens.
  - Expected fix: Migrate to shared/templates or the canonical Screen component.
- [DS-THEME-001] Raw color literal detected in a style object.
  - Expected fix: Use design-system-v2 theme or token values instead of raw color literals.
- [DS-TYPE-001] Raw fontFamily literal detected.
  - Expected fix: Use typography tokens or shared text variants instead of hard-coded font families.
- [DS-TYPE-002] Raw ${prop} literal detected (${match[2]}).
  - Expected fix: Use typography tokens or shared text variants instead of raw typography values.
- [DS-UX-002] Direct React Native Alert.alert usage detected.
  - Expected fix: Use the shared alert wrapper or the design-system notification surface so UX behavior stays consistent.
- [DS-UX-004] Legacy Touchable component detected in app UI.
  - Expected fix: Use Pressable or approved design-system interactive primitives instead of legacy Touchable components.

## Warning review

- [DS-IMPORT-002] Screen is imported from the direct file path instead of the screen barrel.
  - Expected fix: Import { Screen } from design-system-v2/components/screen so screen-system exports stay stable across refactors.
  - The executable audit can emit a fix plan for this rule when requested.
- [DS-LAYOUT-001] Literal spacing value detected (${match[1]}).
  - Expected fix: Use spacing tokens or shared layout helpers instead of raw numeric spacing.
- [DS-LAYOUT-002] Literal borderRadius detected (${match[1]}).
  - Expected fix: Use radius tokens rather than raw borderRadius literals.
- [DS-LAYOUT-004] Absolute positioning with hard-coded offsets detected.
  - Expected fix: Prefer shared layout primitives or document the exception where overlap is intentional.
- [DS-LAYOUT-005] Hard-coded zIndex detected (${match[1]}).
  - Expected fix: Use layering tokens or document the stacking exception explicitly.
- [DS-MOTION-001] Hard-coded animation duration detected.
  - Expected fix: Use motion tokens so reduced-motion behavior and timing stay coherent.
- [DS-RESP-001] Ad hoc window-width breakpoint logic detected.
  - Expected fix: Prefer shared responsive helpers or design-system breakpoint utilities.
- [DS-RESP-002] Direct numeric breakpoint comparison with useWindowDimensions detected.
  - Expected fix: Prefer named responsive helpers instead of literal breakpoint math in feature UI.
- [DS-RESP-003] Direct PixelRatio usage detected.
  - Expected fix: Prefer design-system sizing primitives over ad hoc pixel-ratio calculations.
- [DS-SHELL-005] Screen usage appears without an explicit preset.
  - Expected fix: Set a Screen preset so shell behavior stays reviewable and migration-safe.
- [DS-SHELL-006] Screen usage appears without testID.
  - Expected fix: Add a stable testID to route-level Screen usage so regression coverage and analytics hooks stay consistent.
- [DS-TEMPLATE-003] ${baseName} is documented as templated in ${feature}/SCREEN_MIGRATION.md but the file does not import shared/templates.
  - Expected fix: Confirm whether the migration doc is stale or the screen regressed away from the shared template layer.
  - The executable audit can emit a fix plan for this rule when requested.
- [DS-TEMPLATE-004] Shared template is imported from a deep file path instead of the shared/templates barrel.
  - Expected fix: Import templates from shared/templates to preserve the public screen-template surface.
  - The executable audit can emit a fix plan for this rule when requested.
- [DS-THEME-004] Raw color literal detected in JSX props.
  - Expected fix: Route color props through shared theme helpers or design-system tokens.
- [DS-THEME-005] Direct react-native useColorScheme usage detected in app code.
  - Expected fix: Use the design-system theme provider or color-scheme utilities instead of wiring theme state ad hoc.
- [DS-UX-003] Direct expo-haptics import detected.
  - Expected fix: Use the shared haptics wrapper instead of calling expo-haptics directly from feature UI.

