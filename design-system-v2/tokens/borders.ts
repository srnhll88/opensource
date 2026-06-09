/**
 * Design System V2 - Border Tokens
 *
 * Border widths, styles, and radius semantic aliases.
 *
 * @version 3.1.0 - Compatibility Update
 * @updated 2026-03-05
 */

const visibleDividerWidth = 1;

// ============================================================================
// BORDER WIDTHS
// ============================================================================

export const borderWidth = {
  /** No border */
  none: 0,
  /** Deterministic visible hairline */
  hairline: visibleDividerWidth,
  /** 1px — default thin border for inputs, cards */
  thin: 1,
  /** 2px — medium emphasis border, focus rings */
  medium: 2,
  /** 3px — thick border for emphasis / decorative use */
  thick: 3,
  /** 4px — heavy separator / strong divider */
  heavy: 4,

  // BACKWARD COMPATIBILITY ALIASES
  regular: 1,
  bold: 2,
} as const;

export type BorderWidthKey = keyof typeof borderWidth;

// ============================================================================
// SEMANTIC BORDER WIDTHS
// ============================================================================

export const semanticBorderWidth = {
  /** Default card/container border */
  default: borderWidth.thin,
  /** Input field border */
  input: borderWidth.thin,
  /** Focused input or active tab indicator */
  focus: borderWidth.medium,
  /** Error/invalid input border */
  error: borderWidth.medium,
  /** Divider between sections */
  divider: visibleDividerWidth,
  /** Strong separator between major sections */
  separator: borderWidth.thin,
} as const;

// ============================================================================
// BORDER STYLES
// ============================================================================

export const borderStyle = {
  solid: 'solid' as const,
  dotted: 'dotted' as const,
  dashed: 'dashed' as const,
} as const;

export type BorderStyleKey = keyof typeof borderStyle;

export default {
  borderWidth,
  semanticBorderWidth,
  borderStyle,
};
