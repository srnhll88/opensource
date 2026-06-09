/**
 * Design System V2 - RTL (Right-to-Left) Support Utilities
 *
 * Provides directional style helpers, icon flipping, and layout utilities
 * for proper RTL language support (Arabic, Hebrew, etc.).
 *
 * @version 1.0.0
 */

import { I18nManager } from 'react-native';

const directionalIconMap: Record<string, string> = {
  'chevron-right': 'chevron-left',
  'chevron-left': 'chevron-right',
  'chevrons-right': 'chevrons-left',
  'chevrons-left': 'chevrons-right',
  'arrow-right': 'arrow-left',
  'arrow-left': 'arrow-right',
  'caret-right': 'caret-left',
  'caret-left': 'caret-right',
};

function swapDirectionalSuffix(iconName: string): string {
  if (iconName.endsWith('-right')) {
    return `${iconName.slice(0, -'-right'.length)}-left`;
  }

  if (iconName.endsWith('-left')) {
    return `${iconName.slice(0, -'-left'.length)}-right`;
  }

  return iconName;
}

/**
 * Check if the current layout direction is RTL
 */
export const isRTL = (): boolean => I18nManager.isRTL;

/**
 * Force RTL layout direction
 */
export const forceRTL = (value: boolean): void => {
  I18nManager.forceRTL(value);
  I18nManager.allowRTL(value);
};

// =========================================================================
// DIRECTIONAL STYLE HELPERS
// =========================================================================

/**
 * Apply margin to the start side (left in LTR, right in RTL)
 */
export const marginStart = (value: number) =>
  isRTL() ? { marginRight: value } : { marginLeft: value };

/**
 * Apply margin to the end side (right in LTR, left in RTL)
 */
export const marginEnd = (value: number) =>
  isRTL() ? { marginLeft: value } : { marginRight: value };

/**
 * Apply padding to the start side (left in LTR, right in RTL)
 */
export const paddingStart = (value: number) =>
  isRTL() ? { paddingRight: value } : { paddingLeft: value };

/**
 * Apply padding to the end side (right in LTR, left in RTL)
 */
export const paddingEnd = (value: number) =>
  isRTL() ? { paddingLeft: value } : { paddingRight: value };

/**
 * Apply border to the start side (left in LTR, right in RTL)
 */
export const borderStart = (width: number, color: string) =>
  isRTL()
    ? { borderRightWidth: width, borderRightColor: color }
    : { borderLeftWidth: width, borderLeftColor: color };

/**
 * Apply border to the end side (right in LTR, left in RTL)
 */
export const borderEnd = (width: number, color: string) =>
  isRTL()
    ? { borderLeftWidth: width, borderLeftColor: color }
    : { borderRightWidth: width, borderRightColor: color };

// =========================================================================
// ICON HELPERS
// =========================================================================

/**
 * Flip directional icon names for RTL layouts.
 * Maps chevron and arrow directions to their RTL equivalents.
 */
export const flipIconForRTL = (iconName: string): string => {
  if (!isRTL()) {
    return iconName;
  }

  return directionalIconMap[iconName] || swapDirectionalSuffix(iconName);
};

// =========================================================================
// LAYOUT HELPERS
// =========================================================================

/**
 * Get the appropriate flex row direction for the current layout
 */
export const rowDirection = (): 'row' | 'row-reverse' =>
  isRTL() ? ('row-reverse' as const) : ('row' as const);

/**
 * Get text alignment for the start side
 */
export const textStart = (): 'left' | 'right' => (isRTL() ? ('right' as const) : ('left' as const));

/**
 * Get text alignment for the end side
 */
export const textEnd = (): 'left' | 'right' => (isRTL() ? ('left' as const) : ('right' as const));

/**
 * Get scaleX transform for flipping elements in RTL
 */
export const rtlScaleX = (): Array<{ scaleX: number }> => (isRTL() ? [{ scaleX: -1 }] : []);

// =========================================================================
// HOOK
// =========================================================================

/**
 * Hook providing all RTL utilities with current direction state.
 *
 * Usage:
 * ```typescript
 * const { isRTL, marginStart, flipIconForRTL } = useRTL();
 * ```
 */
export const useRTL = () => ({
  isRTL: isRTL(),
  marginStart,
  marginEnd,
  paddingStart,
  paddingEnd,
  borderStart,
  borderEnd,
  flipIconForRTL,
  rowDirection,
  textStart,
  textEnd,
  rtlScaleX,
});
