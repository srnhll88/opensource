/**
 * Design System V2 - Theme Exports
 *
 * Central export point for runtime theme system.
 * Tooling helpers live under `design-system-v2/theme/tooling`.
 *
 * @version 3.0.0
 * @updated 2025-11-30
 *
 * USAGE:
 * import { useTheme, ThemeProvider, Theme } from 'design-system-v2/theme';
 *
 * const { colors, spacing, borderRadius, isDark } = useTheme();
 */

// Theme Provider & Hook (MAIN EXPORTS)
export {
  ThemeProvider,
  useTheme,
  useThemedStyles,
  withTheme,
  getStoredThemePreference,
  getStoredThemeName,
  clearThemeStorage,
} from './ThemeProvider';

export type { ThemeContextValue, ThemeProviderProps, ThemePreference } from './ThemeProvider';

// Theme definitions
export {
  themes,
  themeNames,
  defaultTheme,
  lightTheme,
  darkTheme,
  oledTheme,
  warmLightTheme,
  warmDarkTheme,
  getTheme,
  isDarkTheme,
  isWarmTheme,
  getOppositeTheme,
  toggleTheme,
  getThemeNames,
  getThemesByCategory,
  getThemeDisplayInfo,
} from './themes';

export type {
  Theme,
  ThemeName,
  Theme as ThemeType,
  ThemeColors,
  RuntimeThemeColors,
  ThemeTypography,
  ThemeAnimations,
  ThemeBorders,
  ThemeEffects,
  RuntimeThemeEffects,
} from './themes';

// Default export (themeConfig only - ThemeProvider already exported as named above)
export { default as themeConfig } from './themes';
