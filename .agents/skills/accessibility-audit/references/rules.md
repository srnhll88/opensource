# accessibility-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: accessibility-audit
- Rule count: 12

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| A11Y-FORM-001 | warn | form-label | no | ${inputMatch[1]} appears without explicit label metadata. |
| A11Y-IMAGE-001 | warn | image-metadata | no | ${imageMatch[1]} appears without explicit accessibility metadata. |
| A11Y-INTERACT-001 | warn | interactive-label | no | ${match[1]} appears without accessibilityLabel. |
| A11Y-INTERACT-002 | warn | interactive-role | no | Interactive control with onPress appears without accessibilityRole. |
| A11Y-INTERACT-003 | error | interactive-hidden | no | Interactive control is hidden from accessibility APIs. |
| A11Y-INTERACT-004 | warn | disabled-state | no | Disabled interactive control appears without accessibilityState.disabled. |
| A11Y-MODAL-001 | error | modal-dismissal | no | Modal appears without onRequestClose. |
| A11Y-STATUS-001 | warn | loading-state | no | ActivityIndicator appears without assistive-tech label or role. |
| A11Y-TEXT-001 | warn | text-readability | no | Very small text size detected (${value}). |
| A11Y-TEXT-002 | warn | dynamic-type | no | allowFontScaling={false} detected. |
| A11Y-TEXT-003 | warn | dynamic-type | no | maxFontSizeMultiplier is restricted to ${value}. |
| A11Y-TOUCH-001 | warn | touch-target | no | Interactive control appears to define a touch target smaller than 44px. |

## Rule details

### A11Y-FORM-001

- Severity: warn
- Category: form-label
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:145
- Summary: ${inputMatch[1]} appears without explicit label metadata.
- Remediation: Add label or accessibilityLabel so assistive technology can describe the control.

### A11Y-IMAGE-001

- Severity: warn
- Category: image-metadata
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:133
- Summary: ${imageMatch[1]} appears without explicit accessibility metadata.
- Remediation: Provide accessibilityLabel for meaningful images or mark decorative images as inaccessible.

### A11Y-INTERACT-001

- Severity: warn
- Category: interactive-label
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:65
- Summary: ${match[1]} appears without accessibilityLabel.
- Remediation: Add a concise accessibilityLabel that describes the action or state.

### A11Y-INTERACT-002

- Severity: warn
- Category: interactive-role
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:88
- Summary: Interactive control with onPress appears without accessibilityRole.
- Remediation: Add accessibilityRole such as button, link, switch, or checkbox.

### A11Y-INTERACT-003

- Severity: error
- Category: interactive-hidden
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:107
- Summary: Interactive control is hidden from accessibility APIs.
- Remediation: Do not hide actionable controls from assistive technology unless they are purely decorative duplicates.

### A11Y-INTERACT-004

- Severity: warn
- Category: disabled-state
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:98
- Summary: Disabled interactive control appears without accessibilityState.disabled.
- Remediation: Mirror disabled state with accessibilityState={{ disabled: true }}.

### A11Y-MODAL-001

- Severity: error
- Category: modal-dismissal
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:169
- Summary: Modal appears without onRequestClose.
- Remediation: Provide onRequestClose so Android and assistive users can dismiss the modal.

### A11Y-STATUS-001

- Severity: warn
- Category: loading-state
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:157
- Summary: ActivityIndicator appears without assistive-tech label or role.
- Remediation: Add accessibilityRole="progressbar" or an accessibilityLabel that explains loading state.

### A11Y-TEXT-001

- Severity: warn
- Category: text-readability
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:183
- Summary: Very small text size detected (${value}).
- Remediation: Raise fontSize or move to a tokenized typography scale with better readability.

### A11Y-TEXT-002

- Severity: warn
- Category: dynamic-type
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:196
- Summary: allowFontScaling={false} detected.
- Remediation: Allow font scaling unless the UI has an explicitly reviewed accessibility exception.

### A11Y-TEXT-003

- Severity: warn
- Category: dynamic-type
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:210
- Summary: maxFontSizeMultiplier is restricted to ${value}.
- Remediation: Allow larger dynamic type unless product has an explicit, reviewed exception.

### A11Y-TOUCH-001

- Severity: warn
- Category: touch-target
- Supports fix plan: no
- Source: .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js:119
- Summary: Interactive control appears to define a touch target smaller than 44px.
- Remediation: Increase hit target size or wrap the control with a larger accessible touch surface.

