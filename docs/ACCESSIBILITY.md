# Accessibility (a11y) Design & Implementation Guidelines

This document outlines the accessibility principles, automated test gates, and best practices implemented in the **Expo Local-First Starter Kit** to satisfy and maintain our **WCAG 2.2 AA** compatibility rating.

---

## ♿ Core Guarantees

### 1. Contrast Compliance

Every default text/background token pair across our five themes (Light, Dark, OLED Black, Warm Light, and Warm Dark) must satisfy the WCAG AA contrast ratios:

- **Normal text** (below 18pt/24px): **≥ 4.5:1** contrast ratio.
- **Large text** (18pt/24px or larger): **≥ 3.0:1** contrast ratio.

_These rules are programmatically enforced via `__tests__/design-system/contrast.test.ts`._

### 2. Touch Target Sizes

All interactive elements (buttons, inputs, sliders, selection chips) must have a minimum interactive dimension of **44 × 44 physical pixels** (per WCAG 2.5.2 and Apple's Human Interface Guidelines). This prevents accidental taps and aids users with physical motor impairments.

_These rules are programmatically enforced via `__tests__/accessibility/components.a11y.test.tsx`._

### 3. Screen Reader Semantics & Labels

Interactive components must declare their role and accessible label so screen readers (VoiceOver/TalkBack) can accurately describe them:

- Expose `accessibilityRole` (e.g. `'button'`, `'checkbox'`, `'text'`).
- Always define a unique, translated `accessibilityLabel` or use label/placeholder props.
- Reflect component status (disabled, selected, checked) using `accessibilityState`.

### 4. Reduced Motion Support

Users can opt to restrict or turn off layout animations to prevent motion sickness and conserve battery.
Our animation layer respects the native setting:

- Access the setting via `useReducedMotion()` hook.
- When `reducedMotion` is enabled, heavy animations are dynamically bypassed, returning immediate layout changes.

---

## 🧪 Automated Testing Gates

We run automated accessibility tests on every commit:

1. **Contrast Check**:
   ```bash
   npm test __tests__/design-system/contrast.test.ts
   ```
2. **Component a11y Check**:
   ```bash
   npm test __tests__/accessibility/components.a11y.test.tsx
   ```

---

## 📖 Best Practices for Contributors

To ensure accessibility does not regress when adding new screens or custom widgets, follow these rules:

1. **Do not use static text strings** for interactive labels; use translated labels from the translation catalogs.
2. **Do not inline color definitions** in styles; always utilize the theme system variables (`theme.colors.text.primary`, etc.).
3. **Always wrap custom interactive nodes** in standard `Pressable` wrapper components or components from `design-system-v2` that have built-in accessibility forwarding.
