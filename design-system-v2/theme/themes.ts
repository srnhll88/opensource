/**
 * Design System V2 - Premium Theme Definitions
 *
 * Complete theme objects combining all design tokens into cohesive themes.
 * Provides Light, Dark, OLED, and Warm theme variants.
 *
 * Features:
 * - Full TypeScript strict typing
 * - System theme detection support
 * - Smooth theme transition support
 * - Premium color palettes (v7.0.0 - violet/teal/coral)
 * - Responsive typography
 * - Modern shadow system
 *
 * @version 7.0.0 - Premium Edition (aligned with v7.0.0 tokens)
 * @updated 2025-12-23
 */

import {
  lightThemeColors,
  darkThemeColors,
  oledThemeColors,
  warmLightThemeColors,
  warmDarkThemeColors,
} from '../tokens';
import {
  spacing,
  borderRadius,
  avatarSizes,
  touchTargets,
  semanticSpacing,
  illustrationSizes,
} from '../tokens';
import { fontFamilies, fontWeights, fontSizeScale, typography } from '../tokens';
import {
  shadows,
  darkShadows,
  semanticShadows,
  boldSemanticShadows,
  coloredShadows,
} from '../tokens';
import {
  durations,
  easings,
  springConfigs,
  animationPresets,
  pressScales,
  staggerDelays,
} from '../tokens';
import { breakpoints, deviceCategories } from '../tokens';
import { zIndex, semanticZIndex } from '../tokens';
import { opacity, semanticOpacity } from '../tokens';
import { borderWidth, borderStyle } from '../tokens';
import { blurIntensity, gradients } from '../tokens';

// ============================================================================
// THEME TYPE DEFINITION
// ============================================================================

type WidenThemeValue<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends readonly (infer U)[]
      ? readonly WidenThemeValue<U>[]
      : T extends object
        ? { [K in keyof T]: WidenThemeValue<T[K]> }
        : T;

export type ThemeColors = WidenThemeValue<typeof lightThemeColors>;
export type RuntimeThemeColors = ThemeColors;

const themeTypographyPresets = {
  hero: typography.hero,
  h1: typography.h1,
  h2: typography.h2,
  h3: typography.h3,
  bodyLarge: typography.bodyLarge,
  bodyMedium: typography.bodyMedium,
  bodySmall: typography.bodySmall,
  label: typography.label,
  caption: typography.caption,
  overline: typography.overline,
  button: typography.button,
  input: typography.input,
  tab: typography.tab,
  body: typography.body,
  bodyBold: typography.bodyBold,
} as const;

const themeBoldTypographyPresets = {
  hero: {
    ...typography.hero,
    fontWeight: fontWeights.semibold,
  },
  h1: {
    ...typography.h1,
    fontWeight: fontWeights.bold,
  },
  h2: {
    ...typography.h2,
    fontWeight: fontWeights.bold,
  },
  h3: {
    ...typography.h3,
    fontWeight: fontWeights.semibold,
  },
  label: {
    ...typography.label,
    fontWeight: fontWeights.semibold,
  },
  button: {
    ...typography.button,
    fontWeight: fontWeights.bold,
  },
} as const;

export interface ThemeTypography {
  families: typeof fontFamilies;
  weights: typeof fontWeights;
  sizes: typeof fontSizeScale;
  lineHeights: typeof typography.lineHeights;
  letterSpacing: typeof typography.letterSpacing;
  presets: typeof themeTypographyPresets;
  boldPresets: typeof themeBoldTypographyPresets;
  labelSmall: {
    fontSize: number;
    fontWeight: string;
    letterSpacing: number;
  };
}

export interface ThemeAnimations {
  durations: typeof durations;
  easings: typeof easings;
  springs: typeof springConfigs;
  presets: typeof animationPresets;
  pressScales: typeof pressScales;
  staggerDelays: typeof staggerDelays;
}

export interface ThemeBorders {
  width: typeof borderWidth;
  style: typeof borderStyle;
}

export interface ThemeEffects {
  blur: typeof blurIntensity;
  gradients: typeof gradients;
}
export type RuntimeThemeEffects = ThemeEffects;

/**
 * Complete theme object structure
 * All themes implement this interface
 */
export interface Theme {
  // Theme metadata
  name: ThemeName;
  displayName: string;
  isDark: boolean;
  isWarm: boolean;

  // Color system
  colors: ThemeColors;

  // Spacing system
  spacing: typeof spacing;
  semanticSpacing: typeof semanticSpacing;
  borderRadius: typeof borderRadius;
  illustrationSizes: typeof illustrationSizes;
  avatarSizes: typeof avatarSizes;
  touchTargets: typeof touchTargets;

  // Typography system
  typography: ThemeTypography;

  // Shadow system
  shadows: typeof shadows | typeof darkShadows;
  semanticShadows: typeof semanticShadows | typeof boldSemanticShadows;
  coloredShadows: typeof coloredShadows;

  // Animation system
  animations: ThemeAnimations;

  // Responsive system
  breakpoints: typeof breakpoints;
  deviceCategories: typeof deviceCategories;

  // Z-Index system
  zIndex: typeof zIndex;
  semanticZIndex: typeof semanticZIndex;

  // Opacity system
  opacity: typeof opacity;
  semanticOpacity: typeof semanticOpacity;

  // Border system
  borders: ThemeBorders;

  // Effects system
  effects: ThemeEffects;
}

// ============================================================================
// THEME NAME TYPE
// ============================================================================

export type ThemeName = 'light' | 'dark' | 'oled' | 'warmLight' | 'warmDark';
export const themeNames = ['light', 'dark', 'oled', 'warmLight', 'warmDark'] as const;

// ============================================================================
// BASE THEME FACTORY
// ============================================================================

/**
 * Create a theme with shared values
 */
const createBaseTheme = (
  name: ThemeName,
  displayName: string,
  isDark: boolean,
  isWarm: boolean,
  colors: ThemeColors,
  shadowSet: typeof shadows | typeof darkShadows,
  semanticShadowSet: typeof semanticShadows | typeof boldSemanticShadows
): Theme => ({
  name,
  displayName,
  isDark,
  isWarm,

  colors,

  spacing,
  semanticSpacing,
  borderRadius,
  illustrationSizes,
  avatarSizes,
  touchTargets,

  typography: {
    families: fontFamilies,
    weights: fontWeights,
    sizes: fontSizeScale,
    lineHeights: typography.lineHeights,
    letterSpacing: typography.letterSpacing,
    presets: themeTypographyPresets,
    boldPresets: themeBoldTypographyPresets,
    labelSmall: {
      fontSize: fontSizeScale.xs,
      fontWeight: fontWeights.medium,
      letterSpacing: typography.letterSpacing.normal,
    },
  },

  shadows: shadowSet,
  semanticShadows: semanticShadowSet,
  coloredShadows,

  animations: {
    durations,
    easings,
    springs: springConfigs,
    presets: animationPresets,
    pressScales,
    staggerDelays,
  },

  breakpoints,
  deviceCategories,

  zIndex,
  semanticZIndex,

  opacity,
  semanticOpacity,

  borders: {
    width: borderWidth,
    style: borderStyle,
  },

  effects: {
    blur: blurIntensity,
    gradients,
  },
});

// ============================================================================
// LIGHT THEME
// ============================================================================

export const lightTheme: Theme = createBaseTheme(
  'light',
  'Light',
  false,
  false,
  lightThemeColors,
  shadows,
  semanticShadows
);

// ============================================================================
// DARK THEME
// ============================================================================

export const darkTheme: Theme = createBaseTheme(
  'dark',
  'Dark',
  true,
  false,
  darkThemeColors,
  darkShadows,
  semanticShadows
);

// ============================================================================
// OLED THEME
// ============================================================================

export const oledTheme: Theme = createBaseTheme(
  'oled',
  'OLED Black',
  true,
  false,
  oledThemeColors,
  darkShadows,
  semanticShadows
);

// ============================================================================
// WARM LIGHT THEME
// ============================================================================

export const warmLightTheme: Theme = createBaseTheme(
  'warmLight',
  'Warm Light',
  false,
  true,
  warmLightThemeColors,
  shadows,
  boldSemanticShadows
);

// ============================================================================
// WARM DARK THEME
// ============================================================================

export const warmDarkTheme: Theme = createBaseTheme(
  'warmDark',
  'Warm Dark',
  true,
  true,
  warmDarkThemeColors,
  darkShadows,
  boldSemanticShadows
);

// ============================================================================
// THEME COLLECTION
// ============================================================================

export const themes = {
  light: lightTheme,
  dark: darkTheme,
  oled: oledTheme,
  warmLight: warmLightTheme,
  warmDark: warmDarkTheme,
} as const;

export const defaultTheme = lightTheme;

// ============================================================================
// THEME UTILITIES
// ============================================================================

/**
 * Get theme by name
 */
export const getTheme = (themeName: ThemeName): Theme => {
  return themes[themeName] || defaultTheme;
};

/**
 * Check if theme is dark
 */
export const isDarkTheme = (theme: Theme | ThemeName): boolean => {
  if (typeof theme === 'string') {
    return themes[theme]?.isDark ?? false;
  }
  return theme.isDark;
};

/**
 * Check if theme is warm style
 */
export const isWarmTheme = (theme: Theme | ThemeName): boolean => {
  if (typeof theme === 'string') {
    return themes[theme]?.isWarm ?? false;
  }
  return theme.isWarm;
};

/**
 * Get opposite theme (light <-> dark)
 */
export const getOppositeTheme = (themeName: ThemeName): ThemeName => {
  switch (themeName) {
    case 'light':
      return 'dark';
    case 'dark':
    case 'oled':
      return 'light';
    case 'warmLight':
      return 'warmDark';
    case 'warmDark':
      return 'warmLight';
    default:
      return 'light';
  }
};

/**
 * Toggle between light and dark
 */
export const toggleTheme = (currentTheme: ThemeName): ThemeName => {
  return getOppositeTheme(currentTheme);
};

/**
 * Get all available theme names
 */
export const getThemeNames = (): ThemeName[] => {
  return [...themeNames];
};

/**
 * Get themes grouped by category
 */
export const getThemesByCategory = () => ({
  standard: ['light', 'dark', 'oled'] as ThemeName[],
  warm: ['warmLight', 'warmDark'] as ThemeName[],
  light: ['light', 'warmLight'] as ThemeName[],
  dark: ['dark', 'oled', 'warmDark'] as ThemeName[],
});

/**
 * Get theme display info for settings UI
 */
export const getThemeDisplayInfo = (themeName: ThemeName) => {
  const theme = themes[themeName];
  return {
    name: themeName,
    displayName: theme.displayName,
    isDark: theme.isDark,
    isWarm: theme.isWarm,
    previewColors: {
      background: theme.colors.background.primary,
      primary: theme.colors.primary.main,
      text: theme.colors.text.primary,
    },
  };
};

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  // Themes
  lightTheme,
  darkTheme,
  oledTheme,
  warmLightTheme,
  warmDarkTheme,
  themes,
  defaultTheme,

  // Utilities
  getTheme,
  isDarkTheme,
  isWarmTheme,
  getOppositeTheme,
  toggleTheme,
  getThemeNames,
  getThemesByCategory,
  getThemeDisplayInfo,
};
