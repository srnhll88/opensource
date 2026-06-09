/**
 * Design System V2 - Color Tokens
 *
 * Canonical color tokens follow a layered model:
 * 1. `palette.ts` contains raw values
 * 2. This file defines scales, semantic tones, and theme color schemes
 * 3. Canonical exports are semantic tones, brand scales, and theme schemes
 */

import {
  accentPalette,
  baseColors,
  brandPalette,
  colorScales,
  neutralPalette,
  oledPalette,
  semanticPalette,
  warmPalette,
} from './palette';
import { resolveColorRoles, type ColorRoleScheme, type ColorRoleSchemeInput } from './colorRoles';

export type ColorScaleStep = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
export type ColorScale = Record<ColorScaleStep, string>;
export type SemanticToneName = 'success' | 'warning' | 'error' | 'info';
export type ThemeColorSchemeName = 'light' | 'dark' | 'oled' | 'warmLight' | 'warmDark';
export type GlassSchemeName = 'light' | 'dark';

export interface SemanticTone {
  light: string;
  main: string;
  dark: string;
}

function withAlpha(color: string, opacity: number): string {
  const normalized = color.trim().replace(/^#/, '');
  const expanded =
    normalized.length === 3
      ? normalized
          .split('')
          .map((part) => `${part}${part}`)
          .join('')
      : normalized;
  const r = Number.parseInt(expanded.slice(0, 2), 16);
  const g = Number.parseInt(expanded.slice(2, 4), 16);
  const b = Number.parseInt(expanded.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

const core = {
  ...baseColors,
  ...brandPalette,
  ...semanticPalette,
  lightBg: neutralPalette.lightBg,
  lightSurface: neutralPalette.lightSurface,
  lightSurfaceHover: neutralPalette.lightSurfaceHover,
  lightBorder: neutralPalette.lightBorder,
  lightText: neutralPalette.lightText,
  lightTextMuted: neutralPalette.lightTextMuted,
  darkBg: neutralPalette.darkBg,
  darkSurface: neutralPalette.darkSurface,
  darkSurfaceHover: neutralPalette.darkSurfaceHover,
  darkBorder: neutralPalette.darkBorder,
  darkText: neutralPalette.darkText,
  darkTextMuted: neutralPalette.darkTextMuted,
} as const;

export const semanticTones: Record<SemanticToneName, SemanticTone> = {
  success: { light: colorScales.emerald[100], main: core.success, dark: colorScales.emerald[600] },
  warning: { light: colorScales.amber[100], main: core.warning, dark: colorScales.amber[700] },
  error: { light: colorScales.red[100], main: core.error, dark: colorScales.red[700] },
  info: { light: colorScales.blue[100], main: core.info, dark: colorScales.blue[700] },
} as const;

export const primaryScale: ColorScale = colorScales.cyan;
export const secondaryScale: ColorScale = colorScales.rose;
export const neutralScale: ColorScale = colorScales.slate;

const semanticSuccessScale: ColorScale = colorScales.emerald;
const semanticWarningScale: ColorScale = colorScales.amber;
const semanticErrorScale: ColorScale = colorScales.red;
const semanticInfoScale: ColorScale = colorScales.blue;

export const semanticScales = {
  success: semanticSuccessScale,
  warning: semanticWarningScale,
  error: semanticErrorScale,
  info: semanticInfoScale,
} as const;

export const brandColorScales = {
  primary: primaryScale,
  secondary: secondaryScale,
  neutral: neutralScale,
} as const;

export const accentColors = {
  cyan: core.cyan,
  gold: core.warning,
  rose: core.coral,
  indigo: accentPalette.indigo,
  coral: core.coral,
  amber: core.warning,
  teal: accentPalette.teal,
  blue: accentPalette.blue,
  violet: accentPalette.violet,
  emerald: accentPalette.emerald,
  orange: accentPalette.orange,
  navy: accentPalette.navy,
} as const;

const lightColorScheme = {
  primary: {
    main: core.cyan,
    light: core.cyanLight,
    dark: core.cyanDark,
    contrast: core.white,
    surface: withAlpha(core.cyan, 0.1),
    muted: withAlpha(core.cyan, 0.05),
  },
  secondary: {
    main: core.coral,
    light: core.coralLight,
    dark: core.coralDark,
    contrast: core.white,
    surface: withAlpha(core.coral, 0.1),
    muted: withAlpha(core.coral, 0.05),
  },
  accent: accentColors,
  semantic: {
    success: semanticTones.success.main,
    successLight: semanticTones.success.light,
    successSurface: withAlpha(core.success, 0.1),
    successMuted: withAlpha(core.success, 0.05),
    warning: semanticTones.warning.main,
    warningLight: semanticTones.warning.light,
    warningSurface: withAlpha(core.warning, 0.1),
    warningMuted: withAlpha(core.warning, 0.05),
    error: semanticTones.error.main,
    errorLight: semanticTones.error.light,
    errorSurface: withAlpha(core.error, 0.1),
    errorMuted: withAlpha(core.error, 0.05),
    info: semanticTones.info.main,
    infoLight: semanticTones.info.light,
    infoSurface: withAlpha(core.info, 0.1),
    infoMuted: withAlpha(core.info, 0.05),
  },
  background: {
    primary: core.lightBg,
    secondary: core.lightSurfaceHover,
    tertiary: neutralScale[200],
    elevated: core.white,
    sunken: neutralScale[200],
    overlay: withAlpha(core.lightText, 0.6),
    scrim: withAlpha(core.lightText, 0.4),
  },
  surface: {
    primary: core.lightSurface,
    secondary: core.lightBg,
    tertiary: core.lightSurfaceHover,
    elevated: core.white,
    sunken: core.lightBg,
    disabled: core.lightSurfaceHover,
    hover: core.lightSurfaceHover,
    active: neutralScale[200],
  },
  text: {
    primary: core.lightText,
    secondary: core.lightTextMuted,
    tertiary: neutralScale[400],
    disabled: neutralScale[300],
    inverse: core.white,
    onPrimary: core.white,
    onSecondary: core.white,
    link: core.cyanDark,
    linkHover: core.cyan,
    success: semanticTones.success.dark,
    warning: semanticTones.warning.dark,
    error: semanticTones.error.dark,
  },
  border: {
    primary: core.lightBorder,
    secondary: neutralScale[100],
    tertiary: neutralScale[200],
    focus: core.cyan,
    error: semanticTones.error.main,
    success: semanticTones.success.main,
    disabled: core.lightBorder,
    hover: neutralScale[300],
  },
  interactive: {
    primary: core.cyan,
    primaryHover: core.cyanDark,
    primaryActive: core.cyanDark,
    secondary: core.coral,
    secondaryHover: core.coralDark,
    secondaryActive: core.coralDark,
    tertiary: core.lightSurfaceHover,
    tertiaryHover: neutralScale[200],
    disabled: core.lightSurfaceHover,
    disabledText: neutralScale[400],
  },
  glass: {
    background: withAlpha(core.white, 0.85),
    backgroundSubtle: withAlpha(core.white, 0.6),
    border: withAlpha(core.white, 0.4),
    shadow: withAlpha(core.lightText, 0.08),
  },
} as const;

const darkColorScheme = {
  primary: {
    main: core.cyan,
    light: core.cyanLight,
    dark: core.cyanDark,
    contrast: core.darkBg,
    surface: withAlpha(core.cyan, 0.15),
    muted: withAlpha(core.cyan, 0.08),
  },
  secondary: {
    main: core.coral,
    light: core.coralLight,
    dark: core.coralDark,
    contrast: core.darkBg,
    surface: withAlpha(core.coral, 0.15),
    muted: withAlpha(core.coral, 0.08),
  },
  accent: accentColors,
  semantic: {
    success: semanticTones.success.main,
    successLight: withAlpha(core.success, 0.2),
    successSurface: withAlpha(core.success, 0.1),
    successMuted: withAlpha(core.success, 0.05),
    warning: semanticTones.warning.main,
    warningLight: withAlpha(core.warning, 0.2),
    warningSurface: withAlpha(core.warning, 0.1),
    warningMuted: withAlpha(core.warning, 0.05),
    error: semanticTones.error.main,
    errorLight: withAlpha(core.error, 0.2),
    errorSurface: withAlpha(core.error, 0.1),
    errorMuted: withAlpha(core.error, 0.05),
    info: semanticTones.info.main,
    infoLight: withAlpha(core.info, 0.2),
    infoSurface: withAlpha(core.info, 0.1),
    infoMuted: withAlpha(core.info, 0.05),
  },
  background: {
    primary: core.darkBg,
    secondary: core.darkSurface,
    tertiary: core.darkSurfaceHover,
    elevated: neutralScale[800],
    sunken: core.black,
    overlay: withAlpha(core.black, 0.7),
    scrim: withAlpha(core.black, 0.5),
  },
  surface: {
    primary: core.darkSurface,
    secondary: core.darkBg,
    tertiary: core.darkSurfaceHover,
    elevated: neutralScale[800],
    sunken: core.darkBg,
    disabled: core.darkSurfaceHover,
    hover: withAlpha(core.white, 0.04),
    active: withAlpha(core.white, 0.08),
  },
  text: {
    primary: core.darkText,
    secondary: core.darkTextMuted,
    tertiary: neutralScale[500],
    disabled: neutralScale[700],
    inverse: core.darkBg,
    onPrimary: core.white,
    onSecondary: core.white,
    link: core.cyan,
    linkHover: core.cyanLight,
    success: semanticTones.success.main,
    warning: semanticTones.warning.main,
    error: semanticTones.error.main,
  },
  border: {
    primary: core.darkBorder,
    secondary: neutralScale[900],
    tertiary: neutralScale[700],
    focus: core.cyan,
    error: semanticTones.error.main,
    success: semanticTones.success.main,
    disabled: neutralScale[900],
    hover: neutralScale[700],
  },
  interactive: {
    primary: core.cyan,
    primaryHover: core.cyanLight,
    primaryActive: core.cyanDark,
    secondary: core.coral,
    secondaryHover: core.coralLight,
    secondaryActive: core.coralDark,
    tertiary: core.darkSurfaceHover,
    tertiaryHover: neutralScale[700],
    disabled: core.darkSurfaceHover,
    disabledText: neutralScale[600],
  },
  glass: {
    background: withAlpha(core.darkSurface, 0.75),
    backgroundSubtle: withAlpha(core.darkSurface, 0.5),
    border: withAlpha(core.white, 0.08),
    shadow: withAlpha(core.black, 0.5),
  },
} as const;

const oledColorScheme = {
  ...darkColorScheme,
  background: {
    primary: core.black,
    secondary: oledPalette.surface,
    tertiary: oledPalette.surfaceVariant,
    elevated: oledPalette.elevated,
    sunken: core.black,
    overlay: withAlpha(core.black, 0.8),
    scrim: withAlpha(core.black, 0.6),
  },
  surface: {
    primary: oledPalette.surface,
    secondary: core.black,
    tertiary: oledPalette.surfaceVariant,
    elevated: oledPalette.elevated,
    sunken: core.black,
    disabled: oledPalette.elevated,
    hover: withAlpha(core.white, 0.05),
    active: withAlpha(core.white, 0.09),
  },
  border: {
    ...darkColorScheme.border,
    primary: oledPalette.elevated,
    secondary: oledPalette.surfaceVariant,
    tertiary: oledPalette.outline,
    disabled: oledPalette.surfaceVariant,
    hover: oledPalette.outline,
  },
  interactive: {
    ...darkColorScheme.interactive,
    tertiary: oledPalette.surfaceVariant,
    tertiaryHover: oledPalette.elevated,
    disabled: oledPalette.surfaceVariant,
    disabledText: neutralScale[600],
  },
  glass: {
    background: withAlpha(core.black, 0.82),
    backgroundSubtle: withAlpha(oledPalette.surface, 0.56),
    border: withAlpha(core.white, 0.09),
    shadow: withAlpha(core.black, 0.68),
  },
} as const;

const warmLightColorScheme = {
  ...lightColorScheme,
  background: {
    primary: warmPalette.light.background,
    secondary: warmPalette.light.backgroundAlt,
    tertiary: warmPalette.light.surfaceVariant,
    elevated: warmPalette.light.surfaceRaised,
    sunken: warmPalette.light.surfaceSunken,
    overlay: withAlpha(warmPalette.light.text, 0.52),
    scrim: withAlpha(warmPalette.light.text, 0.34),
  },
  surface: {
    primary: warmPalette.light.surfaceRaised,
    secondary: warmPalette.light.background,
    tertiary: warmPalette.light.backgroundAlt,
    elevated: core.white,
    sunken: warmPalette.light.surfaceSunken,
    disabled: warmPalette.light.surfaceDisabled,
    hover: warmPalette.light.backgroundAlt,
    active: warmPalette.light.surfaceVariant,
  },
  text: {
    ...lightColorScheme.text,
    primary: warmPalette.light.text,
    secondary: warmPalette.light.textMuted,
    tertiary: warmPalette.light.textSubtle,
    disabled: warmPalette.light.textDisabled,
  },
  border: {
    ...lightColorScheme.border,
    primary: warmPalette.light.border,
    secondary: warmPalette.light.surfaceSunken,
    tertiary: warmPalette.light.surfaceVariant,
    disabled: warmPalette.light.border,
    hover: warmPalette.light.borderHover,
  },
  interactive: {
    ...lightColorScheme.interactive,
    tertiary: warmPalette.light.backgroundAlt,
    tertiaryHover: warmPalette.light.surfaceVariant,
    disabled: warmPalette.light.surfaceDisabled,
    disabledText: warmPalette.light.disabledText,
  },
  glass: {
    background: withAlpha(warmPalette.light.glassBase, 0.82),
    backgroundSubtle: withAlpha(warmPalette.light.glassBase, 0.58),
    border: withAlpha(warmPalette.light.border, 0.65),
    shadow: withAlpha(warmPalette.light.text, 0.1),
  },
} as const;

const warmDarkColorScheme = {
  ...darkColorScheme,
  background: {
    primary: warmPalette.dark.background,
    secondary: warmPalette.dark.backgroundAlt,
    tertiary: warmPalette.dark.surfaceVariant,
    elevated: warmPalette.dark.surfaceRaised,
    sunken: warmPalette.dark.surfaceSunken,
    overlay: withAlpha(core.black, 0.72),
    scrim: withAlpha(core.black, 0.54),
  },
  surface: {
    primary: warmPalette.dark.backgroundAlt,
    secondary: warmPalette.dark.background,
    tertiary: warmPalette.dark.surfaceVariant,
    elevated: warmPalette.dark.surfaceRaised,
    sunken: warmPalette.dark.surfaceSunken,
    disabled: warmPalette.dark.surfaceVariant,
    hover: withAlpha(warmPalette.dark.text, 0.05),
    active: withAlpha(warmPalette.dark.text, 0.1),
  },
  text: {
    ...darkColorScheme.text,
    primary: warmPalette.dark.text,
    secondary: warmPalette.dark.textMuted,
    tertiary: warmPalette.dark.textSubtle,
    disabled: warmPalette.dark.textDisabled,
    inverse: warmPalette.dark.background,
  },
  border: {
    ...darkColorScheme.border,
    primary: warmPalette.dark.border,
    secondary: warmPalette.dark.borderSubtle,
    tertiary: warmPalette.dark.borderHover,
    disabled: warmPalette.dark.borderSubtle,
    hover: warmPalette.dark.borderHover,
  },
  interactive: {
    ...darkColorScheme.interactive,
    tertiary: warmPalette.dark.surfaceVariant,
    tertiaryHover: warmPalette.dark.tertiaryHover,
    disabled: warmPalette.dark.surfaceVariant,
    disabledText: warmPalette.dark.disabledText,
  },
  glass: {
    background: withAlpha(warmPalette.dark.backgroundAlt, 0.82),
    backgroundSubtle: withAlpha(warmPalette.dark.backgroundAlt, 0.58),
    border: withAlpha(warmPalette.dark.glassBorder, 0.1),
    shadow: withAlpha(core.black, 0.56),
  },
} as const;

function withColorRoles<T extends ColorRoleSchemeInput>(
  scheme: T
): T & { readonly roles: ColorRoleScheme } {
  return {
    ...scheme,
    roles: resolveColorRoles(scheme),
  };
}

export const themeColorSchemes = {
  light: withColorRoles(lightColorScheme),
  dark: withColorRoles(darkColorScheme),
  oled: withColorRoles(oledColorScheme),
  warmLight: withColorRoles(warmLightColorScheme),
  warmDark: withColorRoles(warmDarkColorScheme),
} as const;

export type ThemeColorScheme = (typeof themeColorSchemes)[ThemeColorSchemeName];

export const lightThemeColors = themeColorSchemes.light;
export const darkThemeColors = themeColorSchemes.dark;
export const oledThemeColors = themeColorSchemes.oled;
export const warmLightThemeColors = themeColorSchemes.warmLight;
export const warmDarkThemeColors = themeColorSchemes.warmDark;
export const lightColorRoles = themeColorSchemes.light.roles;
export const darkColorRoles = themeColorSchemes.dark.roles;
export const oledColorRoles = themeColorSchemes.oled.roles;
export const warmLightColorRoles = themeColorSchemes.warmLight.roles;
export const warmDarkColorRoles = themeColorSchemes.warmDark.roles;

export const glassColorSchemes = {
  light: {
    background: withAlpha(core.white, 0.75),
    backgroundHover: withAlpha(core.white, 0.85),
    border: withAlpha(core.white, 0.35),
    borderSubtle: withAlpha(core.white, 0.2),
    shadow: withAlpha(core.lightText, 0.08),
  },
  dark: {
    background: withAlpha(core.darkSurface, 0.7),
    backgroundHover: withAlpha(core.lightText, 0.8),
    border: withAlpha(core.white, 0.1),
    borderSubtle: withAlpha(core.white, 0.05),
    shadow: withAlpha(core.black, 0.4),
  },
} as const;

export type GlassColorScheme = (typeof glassColorSchemes)[GlassSchemeName];

export default {
  semanticTones,
  primaryScale,
  secondaryScale,
  neutralScale,
  semanticScales,
  brandColorScales,
  accentColors,
  themeColorSchemes,
  lightThemeColors,
  darkThemeColors,
  oledThemeColors,
  warmLightThemeColors,
  warmDarkThemeColors,
  lightColorRoles,
  darkColorRoles,
  oledColorRoles,
  warmLightColorRoles,
  warmDarkColorRoles,
  glassColorSchemes,
};
