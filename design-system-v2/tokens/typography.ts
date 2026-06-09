/**
 * Design System V2 - Typography Tokens
 *
 * Optical typography primitives, semantic presets, and compatibility aliases.
 *
 * @version 10.0.0
 * @updated 2026-03-07
 */

import type { TextStyle } from 'react-native';

const DESIGN_WIDTH = 375;
const MIN_SCALE_FACTOR = 0.85;
const MAX_SCALE_FACTOR = 1.15;

function resolveScreenWidth(screenWidth?: number): number {
  if (typeof screenWidth === 'number' && Number.isFinite(screenWidth) && screenWidth > 0) {
    return screenWidth;
  }

  return DESIGN_WIDTH;
}

export const fontFamilies = {
  sans: 'System',
  display: 'System',
  mono: 'monospace',
} as const;

export const fontWeights = {
  thin: '100' as const,
  light: '300' as const,
  regular: '400' as const,
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  semiBold: '600' as const,
  bold: '700' as const,
  black: '900' as const,
} as const;

export type FontWeightKey = keyof typeof fontWeights;
type FontWeightValue = Extract<TextStyle['fontWeight'], string>;

export interface OpticalStyles {
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  fontWeight: FontWeightValue;
}

interface TypographyStylePreset extends OpticalStyles {
  fontFamily: string;
  textTransform?: TextStyle['textTransform'];
}

export function getTypographyScaleFactor(screenWidth?: number): number {
  const width = resolveScreenWidth(screenWidth);
  return Math.min(Math.max(width / DESIGN_WIDTH, MIN_SCALE_FACTOR), MAX_SCALE_FACTOR);
}

export function scaleFontSize(baseFontSize: number, screenWidth?: number): number {
  return Math.round(baseFontSize * getTypographyScaleFactor(screenWidth) * 100) / 100;
}

function getOpticalLineHeight(fontSize: number): number {
  const ratio = 1.6 - (Math.min(fontSize, 60) - 10) * (0.5 / 50);
  return Math.round(fontSize * ratio);
}

function getOpticalLetterSpacing(fontSize: number): number {
  return 0;
}

function getAdjustedFontWeight(fontSize: number, baseWeight: FontWeightKey): FontWeightValue {
  if (fontSize <= 11 && baseWeight === 'regular') return fontWeights.medium;
  if (fontSize >= 48 && baseWeight === 'bold') return fontWeights.semibold;
  return fontWeights[baseWeight];
}

export function getOpticalStyle(
  baseFontSize: number,
  baseWeight: FontWeightKey = 'regular',
  screenWidth?: number
): OpticalStyles {
  const fontSize = scaleFontSize(baseFontSize, screenWidth);

  return {
    fontSize,
    lineHeight: getOpticalLineHeight(fontSize),
    letterSpacing: getOpticalLetterSpacing(fontSize),
    fontWeight: getAdjustedFontWeight(fontSize, baseWeight),
  };
}

function createTypographyPreset(
  baseFontSize: number,
  baseWeight: FontWeightKey,
  fontFamily: string,
  screenWidth?: number
): TypographyStylePreset {
  return {
    ...getOpticalStyle(baseFontSize, baseWeight, screenWidth),
    fontFamily,
  };
}

const microText = getOpticalStyle(10, 'medium');

const typographyCore = {
  hero: createTypographyPreset(64, 'thin', fontFamilies.display),
  h1: createTypographyPreset(40, 'bold', fontFamilies.display),
  h2: createTypographyPreset(32, 'bold', fontFamilies.display),
  h3: createTypographyPreset(24, 'semibold', fontFamilies.display),
  bodyLarge: createTypographyPreset(18, 'regular', fontFamilies.sans),
  bodyMedium: createTypographyPreset(16, 'regular', fontFamilies.sans),
  bodySmall: createTypographyPreset(14, 'regular', fontFamilies.sans),
  label: createTypographyPreset(14, 'medium', fontFamilies.sans),
  caption: createTypographyPreset(12, 'regular', fontFamilies.sans),
  overline: {
    ...createTypographyPreset(10, 'bold', fontFamilies.sans),
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase' as const,
  },
  button: createTypographyPreset(16, 'semibold', fontFamilies.sans),
  input: createTypographyPreset(16, 'regular', fontFamilies.sans),
  tab: createTypographyPreset(11, 'medium', fontFamilies.sans),
} as const;

export type TypographyPreset = keyof typeof typographyCore | 'body' | 'bodyBold';

const fontSizeTokenBase = {
  '2xs': 10,
  xs: 12,
  sm: 14,
  base: 16,
  md: 18,
  lg: 24,
  xl: 32,
  '2xl': 40,
  '3xl': 64,
  '4xl': 72,
} as const;

type FontSizeTokenBase = keyof typeof fontSizeTokenBase;

export function getFontSizeToken(token: FontSizeTokenBase, screenWidth?: number): number {
  return scaleFontSize(fontSizeTokenBase[token], screenWidth);
}

export function getTypographyPreset(
  preset: TypographyPreset,
  screenWidth?: number
): TypographyStylePreset {
  switch (preset) {
    case 'hero':
      return createTypographyPreset(64, 'thin', fontFamilies.display, screenWidth);
    case 'h1':
      return createTypographyPreset(40, 'bold', fontFamilies.display, screenWidth);
    case 'h2':
      return createTypographyPreset(32, 'bold', fontFamilies.display, screenWidth);
    case 'h3':
      return createTypographyPreset(24, 'semibold', fontFamilies.display, screenWidth);
    case 'bodyLarge':
      return createTypographyPreset(18, 'regular', fontFamilies.sans, screenWidth);
    case 'bodyMedium':
    case 'body':
      return createTypographyPreset(16, 'regular', fontFamilies.sans, screenWidth);
    case 'bodySmall':
      return createTypographyPreset(14, 'regular', fontFamilies.sans, screenWidth);
    case 'label':
      return createTypographyPreset(14, 'medium', fontFamilies.sans, screenWidth);
    case 'caption':
      return createTypographyPreset(12, 'regular', fontFamilies.sans, screenWidth);
    case 'overline':
      return {
        ...createTypographyPreset(10, 'bold', fontFamilies.sans, screenWidth),
        fontWeight: fontWeights.bold,
        textTransform: 'uppercase',
      };
    case 'button':
      return createTypographyPreset(16, 'semibold', fontFamilies.sans, screenWidth);
    case 'input':
      return createTypographyPreset(16, 'regular', fontFamilies.sans, screenWidth);
    case 'tab':
      return createTypographyPreset(11, 'medium', fontFamilies.sans, screenWidth);
    case 'bodyBold':
      return {
        ...createTypographyPreset(16, 'regular', fontFamilies.sans, screenWidth),
        fontWeight: fontWeights.bold,
      };
    default:
      return createTypographyPreset(16, 'regular', fontFamilies.sans, screenWidth);
  }
}

export const fontSizeScale = {
  '2xs': getFontSizeToken('2xs'),
  xs: getFontSizeToken('xs'),
  sm: getFontSizeToken('sm'),
  base: getFontSizeToken('base'),
  md: getFontSizeToken('md'),
  lg: getFontSizeToken('lg'),
  xl: getFontSizeToken('xl'),
  '2xl': getFontSizeToken('2xl'),
  '3xl': getFontSizeToken('3xl'),
  '4xl': getFontSizeToken('4xl'),
} as const;

const lineHeightScale = {
  '2xs': microText.lineHeight,
  xs: typographyCore.caption.lineHeight,
  sm: typographyCore.bodySmall.lineHeight,
  base: typographyCore.bodyMedium.lineHeight,
  md: typographyCore.bodyLarge.lineHeight,
  lg: typographyCore.h3.lineHeight,
  xl: typographyCore.h2.lineHeight,
} as const;

const lineHeightRatio = {
  tight: 1.25,
  normal: 1.5,
  relaxed: 1.75,
  loose: 1.75,
} as const;

const lineHeights = {
  ...lineHeightScale,
  ...lineHeightRatio,
} as const;

const typographyFontFamilies = {
  regular: fontFamilies.sans,
  medium: fontFamilies.sans,
  semibold: fontFamilies.sans,
  semiBold: fontFamilies.sans,
  bold: fontFamilies.sans,
  display: fontFamilies.display,
  mono: fontFamilies.mono,
} as const;

const letterSpacing = {
  tighter: 0,
  tight: 0,
  normal: 0,
  wide: 0,
  wider: 0,
} as const;

export const typeFeatures = {
  tabularNums: { fontVariant: ['tabular-nums'] as const },
  tight: { letterSpacing: letterSpacing.tight },
  wide: { letterSpacing: letterSpacing.wider },
} as const;

const bodyBoldTypography = {
  ...typographyCore.bodyMedium,
  fontWeight: fontWeights.bold,
} as const;

export const typography = {
  ...typographyCore,
  body: typographyCore.bodyMedium,
  bodyBold: bodyBoldTypography,
  fontSize: fontSizeScale,
  lineHeight: lineHeightRatio,
  lineHeights,
  fontWeight: fontWeights,
  fontWeights,
  fontFamily: typographyFontFamilies,
  fontFamilies: typographyFontFamilies,
  letterSpacing,
} as const;

export type FontFamily = keyof typeof fontFamilies;
export type FontWeight = FontWeightKey;
export type FontSize = keyof typeof fontSizeScale;
export type LineHeight = keyof typeof lineHeights;
export type LetterSpacing = keyof typeof letterSpacing;

export default {
  fontFamilies,
  fontWeights,
  typography,
  getOpticalStyle,
  getTypographyScaleFactor,
  getFontSizeToken,
  getTypographyPreset,
  scaleFontSize,
  typeFeatures,
  fontSizeScale,
};
