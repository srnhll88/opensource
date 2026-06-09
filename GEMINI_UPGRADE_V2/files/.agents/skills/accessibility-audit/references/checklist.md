# accessibility-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [A11Y-INTERACT-003] Interactive control is hidden from accessibility APIs.
  - Expected fix: Do not hide actionable controls from assistive technology unless they are purely decorative duplicates.
- [A11Y-MODAL-001] Modal appears without onRequestClose.
  - Expected fix: Provide onRequestClose so Android and assistive users can dismiss the modal.

## Warning review

- [A11Y-FORM-001] ${inputMatch[1]} appears without explicit label metadata.
  - Expected fix: Add label or accessibilityLabel so assistive technology can describe the control.
- [A11Y-IMAGE-001] ${imageMatch[1]} appears without explicit accessibility metadata.
  - Expected fix: Provide accessibilityLabel for meaningful images or mark decorative images as inaccessible.
- [A11Y-INTERACT-001] ${match[1]} appears without accessibilityLabel.
  - Expected fix: Add a concise accessibilityLabel that describes the action or state.
- [A11Y-INTERACT-002] Interactive control with onPress appears without accessibilityRole.
  - Expected fix: Add accessibilityRole such as button, link, switch, or checkbox.
- [A11Y-INTERACT-004] Disabled interactive control appears without accessibilityState.disabled.
  - Expected fix: Mirror disabled state with accessibilityState={{ disabled: true }}.
- [A11Y-STATUS-001] ActivityIndicator appears without assistive-tech label or role.
  - Expected fix: Add accessibilityRole="progressbar" or an accessibilityLabel that explains loading state.
- [A11Y-TEXT-001] Very small text size detected (${value}).
  - Expected fix: Raise fontSize or move to a tokenized typography scale with better readability.
- [A11Y-TEXT-002] allowFontScaling={false} detected.
  - Expected fix: Allow font scaling unless the UI has an explicitly reviewed accessibility exception.
- [A11Y-TEXT-003] maxFontSizeMultiplier is restricted to ${value}.
  - Expected fix: Allow larger dynamic type unless product has an explicit, reviewed exception.
- [A11Y-TOUCH-001] Interactive control appears to define a touch target smaller than 44px.
  - Expected fix: Increase hit target size or wrap the control with a larger accessible touch surface.

