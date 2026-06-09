/**
 * Design System V2 - 2026 Premium Shadow System
 *
 * Aesthetic: Oceanic Depths (Premium Fintech / SaaS)
 *
 * Features:
 * - Ultra-soft, diffused shadows (Apple / Linear style)
 * - Layered depth system (xs → 3xl)
 * - Native Android API 28+ colored glows  (NO layout-breaking borders)
 * - Glassmorphism shadows
 * - Neumorphic inner lighting
 *
 * @version 11.0.0
 */

import type { ViewStyle } from 'react-native';
import {
  accentPalette,
  baseColors,
  brandPalette,
  neutralPalette,
  rgbChannels,
  semanticPalette,
} from './palette';

type RGBChannels = readonly [number, number, number];
interface ShadowStyleConfig {
  color: string;
  height: number;
  opacity: number;
  radius: number;
  elevation: number;
  width?: number;
}

function alpha(channels: RGBChannels, opacity: number): string {
  const [r, g, b] = channels;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

function createShadowStyle({
  color,
  height,
  opacity,
  radius,
  elevation,
  width = 0,
}: ShadowStyleConfig): ViewStyle {
  return {
    shadowColor: color,
    shadowOffset: { width, height },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation,
  };
}

// ============================================================================
// SHADOW COLORS - Oceanic Depths
// ============================================================================

export const shadowColorPalette = {
  /** Light mode shadow - cool slate */
  light: neutralPalette.lightText,
  /** Dark mode shadow - deep midnight */
  dark: baseColors.black,
  /** Neutral shadow */
  neutral: accentPalette.navy,
  /** Warm shadow */
  warm: neutralPalette.lightText,
  /** Glass shadow */
  glass: alpha(rgbChannels.slate900, 0.08),
} as const;

const shadowColors = shadowColorPalette;

/**
 * Colored shadow colors for glow effects
 * Matched to the v11.0.0 Oceanic Depths core palette
 */
export const coloredShadowColors = {
  primary: brandPalette.cyan,
  secondary: brandPalette.coral,
  cyan: brandPalette.cyan,
  rose: accentPalette.rose,
  amber: semanticPalette.warning,
  indigo: accentPalette.indigo,
  coral: brandPalette.coral,
  gold: accentPalette.gold,
  blue: accentPalette.blue,
  teal: accentPalette.teal,
  slate: accentPalette.slate,
  violet: accentPalette.violet,
  emerald: accentPalette.emerald,
  purple: accentPalette.violet,
  success: semanticPalette.success,
  warning: semanticPalette.warning,
  error: semanticPalette.error,
  info: semanticPalette.info,
} as const;

// ============================================================================
// STANDARD SHADOWS  –  ULTRA SOFT & MODERN
// ============================================================================

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  } as ViewStyle,

  xs: createShadowStyle({
    color: shadowColors.light,
    height: 1,
    opacity: 0.02,
    radius: 4,
    elevation: 1,
  }),

  sm: createShadowStyle({
    color: shadowColors.light,
    height: 2,
    opacity: 0.04,
    radius: 12,
    elevation: 3,
  }),

  md: createShadowStyle({
    color: shadowColors.light,
    height: 6,
    opacity: 0.06,
    radius: 24,
    elevation: 6,
  }),

  lg: createShadowStyle({
    color: shadowColors.light,
    height: 12,
    opacity: 0.08,
    radius: 32,
    elevation: 12,
  }),

  xl: createShadowStyle({
    color: shadowColors.light,
    height: 20,
    opacity: 0.1,
    radius: 48,
    elevation: 16,
  }),

  '2xl': createShadowStyle({
    color: shadowColors.light,
    height: 24,
    opacity: 0.12,
    radius: 64,
    elevation: 20,
  }),

  '3xl': createShadowStyle({
    color: shadowColors.light,
    height: 32,
    opacity: 0.15,
    radius: 80,
    elevation: 24,
  }),
} as const;

// ============================================================================
// DARK MODE SHADOWS
// ============================================================================

export const darkShadows = {
  none: shadows.none,

  xs: createShadowStyle({
    color: shadowColors.dark,
    height: 1,
    opacity: 0.18,
    radius: 4,
    elevation: 1,
  }),

  sm: createShadowStyle({
    color: shadowColors.dark,
    height: 4,
    opacity: 0.24,
    radius: 12,
    elevation: 3,
  }),

  md: createShadowStyle({
    color: shadowColors.dark,
    height: 8,
    opacity: 0.3,
    radius: 24,
    elevation: 6,
  }),

  lg: createShadowStyle({
    color: shadowColors.dark,
    height: 16,
    opacity: 0.36,
    radius: 32,
    elevation: 12,
  }),

  xl: createShadowStyle({
    color: shadowColors.dark,
    height: 24,
    opacity: 0.42,
    radius: 48,
    elevation: 16,
  }),

  '2xl': createShadowStyle({
    color: shadowColors.dark,
    height: 32,
    opacity: 0.48,
    radius: 64,
    elevation: 20,
  }),

  '3xl': createShadowStyle({
    color: shadowColors.dark,
    height: 48,
    opacity: 0.54,
    radius: 80,
    elevation: 24,
  }),
} as const;

// ============================================================================
// GLASSMORPHISM SHADOWS
// ============================================================================

export const glassShadows = {
  card: createShadowStyle({
    color: shadowColors.glass,
    height: 4,
    opacity: 1,
    radius: 24,
    elevation: 0,
  }),

  elevated: createShadowStyle({
    color: shadowColors.glass,
    height: 8,
    opacity: 1,
    radius: 32,
    elevation: 0,
  }),

  floating: createShadowStyle({
    color: shadowColors.glass,
    height: 16,
    opacity: 1,
    radius: 48,
    elevation: 0,
  }),

  sheet: createShadowStyle({
    color: alpha(rgbChannels.black, 0.1),
    height: -8,
    opacity: 1,
    radius: 32,
    elevation: 0,
  }),
} as const;

// ============================================================================
// SEMANTIC SHADOWS
// ============================================================================

export const semanticShadows = {
  card: shadows.sm,
  cardHover: shadows.md,
  cardElevated: shadows.lg,
  header: shadows.xs,
  navbar: shadows.sm,
  modal: shadows.xl,
  bottomSheet: shadows['2xl'],
  actionSheet: shadows['2xl'],
  dropdown: shadows.lg,
  popover: shadows.lg,
  tooltip: shadows.md,
  fab: shadows.lg,
  floating: shadows.xl,
  buttonPressed: shadows.xs,
  inputFocus: shadows.sm,
} as const;

// ============================================================================
// COLORED GLOWS  –  NATIVE ANDROID API 28+
// ============================================================================

type ColoredShadowSize = 'sm' | 'md' | 'lg' | 'xl';

/**
 * Create a colored shadow (glow effect)
 *
 * CRITICAL FIX (v11): We now use native Android elevation + shadowColor.
 * Requires API 28+. Pre-API-28 devices fall back to a standard gray shadow —
 * infinitely better than the old border hack that broke Flexbox layout geometry.
 */
const createColoredShadow = (color: string, size: ColoredShadowSize): ViewStyle => {
  const configs = {
    sm: { offset: 4, opacity: 0.15, radius: 12, elevation: 4 },
    md: { offset: 8, opacity: 0.2, radius: 24, elevation: 8 },
    lg: { offset: 16, opacity: 0.25, radius: 32, elevation: 16 },
    xl: { offset: 24, opacity: 0.3, radius: 48, elevation: 24 },
  };
  const config = configs[size];

  return createShadowStyle({
    color,
    height: config.offset,
    opacity: config.opacity,
    radius: config.radius,
    elevation: config.elevation,
  });
};

const createColoredShadowScale = (color: string) =>
  ({
    sm: createColoredShadow(color, 'sm'),
    md: createColoredShadow(color, 'md'),
    lg: createColoredShadow(color, 'lg'),
    xl: createColoredShadow(color, 'xl'),
  }) as const;

export const coloredShadows = {
  primary: createColoredShadowScale(coloredShadowColors.primary),
  secondary: createColoredShadowScale(coloredShadowColors.secondary),
  cyan: createColoredShadowScale(coloredShadowColors.cyan),
  rose: createColoredShadowScale(coloredShadowColors.rose),
  amber: createColoredShadowScale(coloredShadowColors.amber),
  emerald: createColoredShadowScale(coloredShadowColors.emerald),
  coral: createColoredShadowScale(coloredShadowColors.coral),
  gold: createColoredShadowScale(coloredShadowColors.gold),
  teal: createColoredShadowScale(coloredShadowColors.teal),
  blue: createColoredShadowScale(coloredShadowColors.blue),
  indigo: createColoredShadowScale(coloredShadowColors.indigo),
  violet: createColoredShadowScale(coloredShadowColors.violet),
  purple: createColoredShadowScale(coloredShadowColors.purple),
  slate: createColoredShadowScale(coloredShadowColors.slate),
  success: createColoredShadowScale(coloredShadowColors.success),
  warning: createColoredShadowScale(coloredShadowColors.warning),
  error: createColoredShadowScale(coloredShadowColors.error),
  info: createColoredShadowScale(coloredShadowColors.info),
} as const;

export const glowShadows = coloredShadows;
export const glowShadowColors = coloredShadowColors;

// ============================================================================
// PREMIUM SHADOWS  –  DRAMATIC / BOLD DEPTH
// ============================================================================

export const premiumShadows = {
  none: shadows.none,

  sm: createShadowStyle({
    color: shadowColors.neutral,
    height: 4,
    opacity: 0.08,
    radius: 16,
    elevation: 6,
  }),

  md: createShadowStyle({
    color: shadowColors.neutral,
    height: 8,
    opacity: 0.12,
    radius: 24,
    elevation: 12,
  }),

  lg: createShadowStyle({
    color: shadowColors.neutral,
    height: 16,
    opacity: 0.16,
    radius: 40,
    elevation: 16,
  }),

  xl: createShadowStyle({
    color: shadowColors.neutral,
    height: 24,
    opacity: 0.2,
    radius: 56,
    elevation: 24,
  }),
} as const;

export const boldSemanticShadows = {
  card: premiumShadows.md,
  cardHover: premiumShadows.lg,
  cardElevated: premiumShadows.lg,
  cardGlow: coloredShadows.primary.md,
  header: premiumShadows.sm,
  navbar: premiumShadows.sm,
  modal: premiumShadows.xl,
  bottomSheet: premiumShadows.xl,
  actionSheet: premiumShadows.xl,
  dropdown: premiumShadows.lg,
  popover: premiumShadows.lg,
  tooltip: premiumShadows.md,
  fab: coloredShadows.primary.lg,
  floating: premiumShadows.xl,
  button: coloredShadows.primary.sm,
  buttonHover: coloredShadows.primary.md,
  buttonPressed: premiumShadows.sm,
  inputFocus: coloredShadows.primary.sm,
} as const;

// ============================================================================
// INNER SHADOWS  –  NEUMORPHIC EXTRUSION
// ============================================================================

export const innerShadowStyles = {
  /** Subtle inset for pressed buttons */
  pressed: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderTopColor: alpha(rgbChannels.black, 0.08),
    borderLeftColor: alpha(rgbChannels.black, 0.04),
    borderBottomWidth: 0,
    borderRightWidth: 0,
  } as ViewStyle,

  /** Input field inner shadow */
  input: {
    borderWidth: 1,
    borderColor: alpha(rgbChannels.black, 0.06),
    backgroundColor: alpha(rgbChannels.black, 0.02),
  } as ViewStyle,

  /** Subtle well / inset effect */
  well: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderTopColor: alpha(rgbChannels.black, 0.08),
    borderLeftColor: alpha(rgbChannels.black, 0.04),
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderBottomColor: alpha(rgbChannels.white, 0.5),
    borderRightColor: alpha(rgbChannels.white, 0.5),
  } as ViewStyle,
} as const;

// ============================================================================
// UTILITIES
// ============================================================================

export const getShadowForMode = (size: keyof typeof shadows, isDark: boolean): ViewStyle =>
  (isDark ? darkShadows[size] : shadows[size]) ?? shadows.none;

export const createGlow = (color: string, size: ColoredShadowSize = 'md'): ViewStyle =>
  createColoredShadow(color, size);

export const getGlassShadow = (
  elevation: 'card' | 'elevated' | 'floating' | 'sheet' = 'card'
): ViewStyle => glassShadows[elevation] ?? glassShadows.card;

const getAndroidElevation = (shadow: ViewStyle): number => {
  const { elevation } = shadow;
  return typeof elevation === 'number' ? elevation : 0;
};

export const combineShadows = (shadow1: ViewStyle, shadow2: ViewStyle): ViewStyle => {
  return {
    ...shadow1,
    elevation: Math.max(getAndroidElevation(shadow1), getAndroidElevation(shadow2)),
  };
};

// ============================================================================
// TYPE EXPORTS  –  BACKWARD COMPATIBLE
// ============================================================================

export type ColoredShadowColor = keyof typeof coloredShadowColors;
export type GlowColor = ColoredShadowColor;
export type ShadowSize = keyof typeof shadows;
export type SemanticShadow = keyof typeof semanticShadows;
export type PremiumShadowSize = keyof typeof premiumShadows;
export type GlassShadow = keyof typeof glassShadows;
export type { ColoredShadowSize };

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  shadowColorPalette,
  shadows,
  darkShadows,
  semanticShadows,
  glassShadows,
  premiumShadows,
  boldSemanticShadows,
  coloredShadows,
  glowShadows,
  coloredShadowColors,
  glowShadowColors,
  innerShadowStyles,
  getShadowForMode,
  createGlow,
  combineShadows,
  getGlassShadow,
};
