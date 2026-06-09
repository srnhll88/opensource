/**
 * Design System V2 - Main Entry Point
 *
 * Exports all tokens, components, hooks, and themes.
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

// Tokens
export * from './tokens';
export { lightenOklch, darkenOklch, type ResponsiveValue } from './tokens';

// Theme
export * from './theme';

// Components
export * from './components';
export { ErrorState } from './components';

// Hooks
export * from './hooks';
export { useDebouncedCallback } from './hooks';

// Animations
export * from './animations';
export { type SpringConfig } from './animations';

// Utils
export {
  haptics,
  triggerHaptic,
  triggerHapticEvent,
  triggerHapticSequence,
  alert,
  withOpacity,
  normalizeColor,
  normalizeHexColor,
  lighten,
  darken,
  isLightColor,
  getContrastingTextColor,
  colorUtils,
  isRTL,
  forceRTL,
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
  useRTL,
  resolveResponsiveValue,
  useResponsiveValue,
  getResponsiveBreakpoint,
  getResponsiveDeviceType,
  createCustomTheme,
  createThemeFromColors,
  interpolateThemes,
  useRenderCount,
  useAfterInteractions,
  useThrottledCallback,
  useMountTime,
  usePrevious,
  useStableCallback,
  useAnimatedThemeColors,
  useAnimatedBackground,
  useThemeTransitionOverlay,
  hexToHSL,
  hslToHex,
  generateDynamicPalette,
  generateTonalPalette,
  getContrastColor,
  checkContrast,
  getContrastRatio,
  fixContrast,
  suggestForeground,
  meetsContrast,
  gestureUtils,
  type CustomThemeConfig,
  type DeepPartial,
  type LegacyDeviceType,
} from './utils';

// Accessibility
export * from './accessibility';
