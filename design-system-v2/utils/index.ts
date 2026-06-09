/**
 * Design System V2 - Utils Export
 *
 * @version 3.0.0
 * @updated 2026-02-09
 */

export {
  default as haptics,
  triggerHaptic,
  triggerHapticEvent,
  triggerHapticSequence,
} from './haptics';
export { default as alert } from './alert';

// Color Utilities (most used - 100+ imports across codebase)
export {
  withOpacity,
  normalizeColor,
  normalizeHexColor,
  lighten,
  darken,
  isLightColor,
  getContrastingTextColor,
} from './colorUtils';
export { default as colorUtils } from './colorUtils';

// RTL Support
export {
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
} from './rtl';

// Responsive Props
export {
  resolveResponsiveValue,
  useResponsiveValue,
  getResponsiveBreakpoint,
  getResponsiveDeviceType,
  type ResponsiveValue,
  type Breakpoint,
  type DeviceType,
  type LegacyDeviceType,
} from './responsive';

// Custom Theme Creation
export {
  createCustomTheme,
  createThemeFromColors,
  interpolateThemes,
  type CustomThemeConfig,
  type DeepPartial,
} from './createCustomTheme';

// Performance Monitoring
export {
  useRenderCount,
  useAfterInteractions,
  useDebouncedCallback,
  useThrottledCallback,
  useMountTime,
  usePrevious,
  useStableCallback,
} from './performance';

// Theme Transitions
export {
  useAnimatedThemeColors,
  useAnimatedBackground,
  useThemeTransitionOverlay,
} from './themeTransition';

// Dynamic Color
export {
  hexToHSL,
  hslToHex,
  generateDynamicPalette,
  generateTonalPalette,
  getContrastColor,
} from './dynamicColor';

// Contrast Fixer
export {
  getContrastRatio,
  checkContrast,
  fixContrast,
  suggestForeground,
  meetsContrast,
} from './contrastFixer';

// Gesture Utilities
export { default as gestureUtils } from './gestureUtils';
