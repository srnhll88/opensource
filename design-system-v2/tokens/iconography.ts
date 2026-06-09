/**
 * Design System V2 - Iconography Tokens
 *
 * Standardized icon sizing, spacing, alignment rules, and optical
 * correction values for consistent icon usage across the app.
 *
 * Design Philosophy:
 * - Icons should optically align with adjacent text
 * - Touch targets must meet 44px minimum (WCAG)
 * - Icon weight should match font weight context
 * - Consistent padding ratios inside containers
 *
 * @version 2.0.0
 * @updated 2026-03-07
 */

const baseIconScale = {
  '2xs': 10,
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  '2xl': 28,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
  '7xl': 80,
} as const;

// ============================================================================
// ICON SIZE SCALE
// ============================================================================

/**
 * Icon size scale mapped to semantic usage.
 * All values in dp (density-independent pixels).
 */
export const iconSize = {
  /** 10dp - Micro indicators (online dot, unread dot) */
  '2xs': baseIconScale['2xs'],
  /** 12dp - Inline text icons, badges */
  xs: baseIconScale.xs,
  /** 14dp - Caption-level icons, helper text */
  sm: baseIconScale.sm,
  /** 16dp - Body text companion, form field icons */
  md: baseIconScale.md,
  /** 20dp - Default standalone icon, list leading */
  lg: baseIconScale.lg,
  /** 24dp - Navigation icons, primary actions */
  xl: baseIconScale.xl,
  /** 28dp - Emphasized icons, tab bar */
  '2xl': baseIconScale['2xl'],
  /** 32dp - Card header icons, section icons */
  '3xl': baseIconScale['3xl'],
  /** 40dp - Feature icons, onboarding */
  '4xl': baseIconScale['4xl'],
  /** 48dp - Hero icons, empty states */
  '5xl': baseIconScale['5xl'],
  /** 64dp - Illustration icons */
  '6xl': baseIconScale['6xl'],
  /** 80dp - Full-page empty state */
  '7xl': baseIconScale['7xl'],
} as const;

export type IconSizeToken = keyof typeof iconSize;

export const iconRoleSize = {
  inline: baseIconScale.md,
  button: baseIconScale.lg,
  nav: baseIconScale.xl,
  header: baseIconScale.xl,
  tab: baseIconScale.xl,
  fab: baseIconScale.xl,
  empty: baseIconScale['6xl'],
  hero: baseIconScale['7xl'],
} as const;

export type IconRoleSize = keyof typeof iconRoleSize;

// ============================================================================
// ICON-TO-TEXT ALIGNMENT
// ============================================================================

/**
 * Optical alignment offsets for icons next to text.
 * Most icons need a slight upward shift to align with text baseline.
 * Values are translateY offsets in dp.
 */
export const iconTextAlignment = {
  /** Icon with caption text (10-12px) */
  caption: { translateY: -0.5, iconSize: iconSize.xs },
  /** Icon with body text (14-16px) */
  body: { translateY: -1, iconSize: iconSize.md },
  /** Icon with subtitle text (18-20px) */
  subtitle: { translateY: -1, iconSize: iconSize.lg },
  /** Icon with heading text (24-28px) */
  heading: { translateY: -1.5, iconSize: iconSize.xl },
  /** Icon with display text (32px+) */
  display: { translateY: -2, iconSize: iconSize['3xl'] },
} as const;

export type IconTextContext = keyof typeof iconTextAlignment;

// ============================================================================
// ICON SPACING (GAP BETWEEN ICON AND TEXT)
// ============================================================================

/**
 * Standard spacing between icon and adjacent text/content.
 * Based on icon size for proportional gaps.
 */
export const iconGap = {
  /** 4dp - Tight (inline icons in text) */
  tight: 4,
  /** 6dp - Compact (small buttons, chips) */
  compact: 6,
  /** 8dp - Default (buttons, list items) */
  default: 8,
  /** 10dp - Comfortable (cards, form fields) */
  comfortable: 10,
  /** 12dp - Spacious (section headers) */
  spacious: 12,
  /** 16dp - Loose (feature cards, onboarding) */
  loose: 16,
} as const;

export type IconGapSize = keyof typeof iconGap;

// ============================================================================
// ICON CONTAINER SIZES (TOUCH TARGETS)
// ============================================================================

/**
 * Container/hit area sizes for tappable icons.
 * Ensures minimum 44dp touch target per WCAG 2.1.
 */
export const iconContainer = {
  /** 32dp - Compact icon button (use sparingly, below WCAG min) */
  xs: { size: 32, iconSize: iconSize.md, padding: 8 },
  /** 36dp - Small icon button (below WCAG min, avoid for primary actions) */
  sm: { size: 36, iconSize: iconSize.lg, padding: 8 },
  /** 44dp - Default icon button (WCAG minimum) */
  md: { size: 44, iconSize: iconSize.xl, padding: 10 },
  /** 48dp - Comfortable icon button */
  lg: { size: 48, iconSize: iconSize.xl, padding: 12 },
  /** 56dp - FAB / prominent action */
  xl: { size: 56, iconSize: iconSize['2xl'], padding: 14 },
  /** 64dp - Large FAB */
  '2xl': { size: 64, iconSize: iconSize['3xl'], padding: 16 },
} as const;

export type IconContainerSize = keyof typeof iconContainer;
export type IconContainerContext = 'toolbar' | 'header' | 'fab' | 'inline' | 'card';

// ============================================================================
// ICON WEIGHT MATCHING
// ============================================================================

/**
 * Recommended icon stroke weight to match surrounding font weight.
 * Most icon sets use 1.5-2px stroke by default.
 * Feather icons use 2px stroke which matches regular/medium weight text.
 */
export const iconWeightMap = {
  /** Thin text (100-300 weight) - use thinner icon variant if available */
  light: { strokeWidth: 1.5, opacity: 0.85 },
  /** Regular text (400 weight) - default icon weight */
  regular: { strokeWidth: 2, opacity: 1 },
  /** Medium text (500 weight) - slightly bolder */
  medium: { strokeWidth: 2, opacity: 1 },
  /** Bold text (600-700 weight) - bolder icon variant */
  bold: { strokeWidth: 2.5, opacity: 1 },
  /** Heavy text (800-900 weight) - heaviest icon variant */
  heavy: { strokeWidth: 3, opacity: 1 },
} as const;

export type IconWeight = keyof typeof iconWeightMap;

// ============================================================================
// ICON PADDING RATIOS
// ============================================================================

/**
 * Padding ratio inside icon containers (e.g., circular avatar with icon).
 * padding = containerSize * ratio
 */
export const iconPaddingRatio = {
  /** Tight fit - icon fills most of the container */
  tight: 0.2,
  /** Default fit - balanced padding */
  default: 0.25,
  /** Spacious fit - generous padding */
  spacious: 0.3,
  /** Badge fit - icon is relatively small in container */
  badge: 0.35,
} as const;

// ============================================================================
// ICON COLOR RULES
// ============================================================================

/**
 * Semantic icon color usage guidelines.
 * Maps intent to theme color paths.
 */
export const iconColorMap = {
  /** Default icon color */
  default: 'text.secondary',
  /** Primary action icons */
  primary: 'interactive.primary',
  /** Active/selected state */
  active: 'interactive.primary',
  /** Inactive/disabled state */
  inactive: 'text.disabled',
  /** Success state */
  success: 'semantic.success',
  /** Warning state */
  warning: 'semantic.warning',
  /** Error state */
  error: 'semantic.error',
  /** Info state */
  info: 'semantic.info',
  /** Inverse (on dark backgrounds) */
  inverse: 'text.inverse',
} as const;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get the recommended icon size for a given text size
 */
export function getIconSizeForText(textSize: number): number {
  if (textSize <= 12) return iconSize.xs;
  if (textSize <= 14) return iconSize.sm;
  if (textSize <= 16) return iconSize.md;
  if (textSize <= 20) return iconSize.lg;
  if (textSize <= 24) return iconSize.xl;
  if (textSize <= 28) return iconSize['2xl'];
  if (textSize <= 32) return iconSize['3xl'];
  return iconSize['4xl'];
}

export function getIconRoleSize(role: IconRoleSize = 'button'): number {
  return iconRoleSize[role] ?? iconRoleSize.button;
}

/**
 * Get icon container config for a given context
 */
export function getIconContainer(
  context: IconContainerContext
): (typeof iconContainer)[IconContainerSize] {
  switch (context) {
    case 'toolbar':
      return iconContainer.md;
    case 'header':
      return iconContainer.md;
    case 'fab':
      return iconContainer.xl;
    case 'inline':
      return iconContainer.sm;
    case 'card':
      return iconContainer.lg;
    default:
      return iconContainer.md;
  }
}

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  iconSize,
  iconRoleSize,
  iconTextAlignment,
  iconGap,
  iconContainer,
  iconWeightMap,
  iconPaddingRatio,
  iconColorMap,
  getIconSizeForText,
  getIconRoleSize,
  getIconContainer,
};
