# design-system-compat-auditor rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: design-system-compat-auditor
- Rule count: 27

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| DS-FORM-001 | error | forms | yes | App code imports forms from a deep design-system-v2/forms path instead of the public barrel. |
| DS-IMPORT-001 | error | imports | yes | ${decision.family} is imported from a non-canonical design-system-v2 path. |
| DS-IMPORT-002 | warn | imports | yes | Screen is imported from the direct file path instead of the screen barrel. |
| DS-LAYOUT-001 | warn | layout | no | Literal spacing value detected (${match[1]}). |
| DS-LAYOUT-002 | warn | layout | no | Literal borderRadius detected (${match[1]}). |
| DS-LAYOUT-003 | error | layout | no | Ad hoc shadow or elevation styling detected. |
| DS-LAYOUT-004 | warn | layout | no | Absolute positioning with hard-coded offsets detected. |
| DS-LAYOUT-005 | warn | layout | no | Hard-coded zIndex detected (${match[1]}). |
| DS-MOTION-001 | warn | motion | no | Hard-coded animation duration detected. |
| DS-RESP-001 | warn | responsive | no | Ad hoc window-width breakpoint logic detected. |
| DS-RESP-002 | warn | responsive | no | Direct numeric breakpoint comparison with useWindowDimensions detected. |
| DS-RESP-003 | warn | responsive | no | Direct PixelRatio usage detected. |
| DS-SHELL-001 | error | shell | no | Route-level screen file does not appear to use a shared template or the canonical Screen shell. |
| DS-SHELL-002 | error | shell | no | SafeView is legacy compatibility only and should not be used for app screens. |
| DS-SHELL-003 | error | shell | no | SafeFrame is a low-level legacy compatibility wrapper and should not be used for route-level app screens. |
| DS-SHELL-005 | warn | shell | no | Screen usage appears without an explicit preset. |
| DS-SHELL-006 | warn | shell | no | Screen usage appears without testID. |
| DS-TEMPLATE-003 | warn | templates | yes | ${baseName} is documented as templated in ${feature}/SCREEN_MIGRATION.md but the file does not import shared/templates. |
| DS-TEMPLATE-004 | warn | templates | yes | Shared template is imported from a deep file path instead of the shared/templates barrel. |
| DS-THEME-001 | error | theme | no | Raw color literal detected in a style object. |
| DS-THEME-004 | warn | theme | no | Raw color literal detected in JSX props. |
| DS-THEME-005 | warn | theme | no | Direct react-native useColorScheme usage detected in app code. |
| DS-TYPE-001 | error | typography | no | Raw fontFamily literal detected. |
| DS-TYPE-002 | error | typography | no | Raw ${prop} literal detected (${match[2]}). |
| DS-UX-002 | error | ux | no | Direct React Native Alert.alert usage detected. |
| DS-UX-003 | warn | ux | no | Direct expo-haptics import detected. |
| DS-UX-004 | error | ux | no | Legacy Touchable component detected in app UI. |

## Rule details

### DS-FORM-001

- Severity: error
- Category: forms
- Supports fix plan: yes
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:199
- Summary: App code imports forms from a deep design-system-v2/forms path instead of the public barrel.
- Remediation: Import form primitives from design-system-v2/forms so legacy wrappers and canonical exports stay centralized.

### DS-IMPORT-001

- Severity: error
- Category: imports
- Supports fix plan: yes
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:239
- Summary: ${decision.family} is imported from a non-canonical design-system-v2 path.
- Remediation: Use the canonical path ${canonical} or the relevant public barrel instead of ${nonCanonical}.

### DS-IMPORT-002

- Severity: warn
- Category: imports
- Supports fix plan: yes
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:211
- Summary: Screen is imported from the direct file path instead of the screen barrel.
- Remediation: Import { Screen } from design-system-v2/components/screen so screen-system exports stay stable across refactors.

### DS-LAYOUT-001

- Severity: warn
- Category: layout
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:426
- Summary: Literal spacing value detected (${match[1]}).
- Remediation: Use spacing tokens or shared layout helpers instead of raw numeric spacing.

### DS-LAYOUT-002

- Severity: warn
- Category: layout
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:438
- Summary: Literal borderRadius detected (${match[1]}).
- Remediation: Use radius tokens rather than raw borderRadius literals.

### DS-LAYOUT-003

- Severity: error
- Category: layout
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:448
- Summary: Ad hoc shadow or elevation styling detected.
- Remediation: Use approved elevation tokens or shared surface components instead of per-file shadow definitions.

### DS-LAYOUT-004

- Severity: warn
- Category: layout
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:457
- Summary: Absolute positioning with hard-coded offsets detected.
- Remediation: Prefer shared layout primitives or document the exception where overlap is intentional.

### DS-LAYOUT-005

- Severity: warn
- Category: layout
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:468
- Summary: Hard-coded zIndex detected (${match[1]}).
- Remediation: Use layering tokens or document the stacking exception explicitly.

### DS-MOTION-001

- Severity: warn
- Category: motion
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:532
- Summary: Hard-coded animation duration detected.
- Remediation: Use motion tokens so reduced-motion behavior and timing stay coherent.

### DS-RESP-001

- Severity: warn
- Category: responsive
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:505
- Summary: Ad hoc window-width breakpoint logic detected.
- Remediation: Prefer shared responsive helpers or design-system breakpoint utilities.

### DS-RESP-002

- Severity: warn
- Category: responsive
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:514
- Summary: Direct numeric breakpoint comparison with useWindowDimensions detected.
- Remediation: Prefer named responsive helpers instead of literal breakpoint math in feature UI.

### DS-RESP-003

- Severity: warn
- Category: responsive
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:523
- Summary: Direct PixelRatio usage detected.
- Remediation: Prefer design-system sizing primitives over ad hoc pixel-ratio calculations.

### DS-SHELL-001

- Severity: error
- Category: shell
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:284
- Summary: Route-level screen file does not appear to use a shared template or the canonical Screen shell.
- Remediation: Move the screen onto shared/templates where it matches an existing shell, or use design-system-v2/components/screen for canonical Screen composition.

### DS-SHELL-002

- Severity: error
- Category: shell
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:262
- Summary: SafeView is legacy compatibility only and should not be used for app screens.
- Remediation: Use shared/templates for standard screens or design-system-v2/components/screen for canonical Screen-based layouts.

### DS-SHELL-003

- Severity: error
- Category: shell
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:273
- Summary: SafeFrame is a low-level legacy compatibility wrapper and should not be used for route-level app screens.
- Remediation: Migrate to shared/templates or the canonical Screen component.

### DS-SHELL-005

- Severity: warn
- Category: shell
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:295
- Summary: Screen usage appears without an explicit preset.
- Remediation: Set a Screen preset so shell behavior stays reviewable and migration-safe.

### DS-SHELL-006

- Severity: warn
- Category: shell
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:304
- Summary: Screen usage appears without testID.
- Remediation: Add a stable testID to route-level Screen usage so regression coverage and analytics hooks stay consistent.

### DS-TEMPLATE-003

- Severity: warn
- Category: templates
- Supports fix plan: yes
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:315
- Summary: ${baseName} is documented as templated in ${feature}/SCREEN_MIGRATION.md but the file does not import shared/templates.
- Remediation: Confirm whether the migration doc is stale or the screen regressed away from the shared template layer.

### DS-TEMPLATE-004

- Severity: warn
- Category: templates
- Supports fix plan: yes
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:223
- Summary: Shared template is imported from a deep file path instead of the shared/templates barrel.
- Remediation: Import templates from shared/templates to preserve the public screen-template surface.

### DS-THEME-001

- Severity: error
- Category: theme
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:355
- Summary: Raw color literal detected in a style object.
- Remediation: Use design-system-v2 theme or token values instead of raw color literals.

### DS-THEME-004

- Severity: warn
- Category: theme
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:370
- Summary: Raw color literal detected in JSX props.
- Remediation: Route color props through shared theme helpers or design-system tokens.

### DS-THEME-005

- Severity: warn
- Category: theme
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:383
- Summary: Direct react-native useColorScheme usage detected in app code.
- Remediation: Use the design-system theme provider or color-scheme utilities instead of wiring theme state ad hoc.

### DS-TYPE-001

- Severity: error
- Category: typography
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:393
- Summary: Raw fontFamily literal detected.
- Remediation: Use typography tokens or shared text variants instead of hard-coded font families.

### DS-TYPE-002

- Severity: error
- Category: typography
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:414
- Summary: Raw ${prop} literal detected (${match[2]}).
- Remediation: Use typography tokens or shared text variants instead of raw typography values.

### DS-UX-002

- Severity: error
- Category: ux
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:478
- Summary: Direct React Native Alert.alert usage detected.
- Remediation: Use the shared alert wrapper or the design-system notification surface so UX behavior stays consistent.

### DS-UX-003

- Severity: warn
- Category: ux
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:487
- Summary: Direct expo-haptics import detected.
- Remediation: Use the shared haptics wrapper instead of calling expo-haptics directly from feature UI.

### DS-UX-004

- Severity: error
- Category: ux
- Supports fix plan: no
- Source: .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js:496
- Summary: Legacy Touchable component detected in app UI.
- Remediation: Use Pressable or approved design-system interactive primitives instead of legacy Touchable components.

