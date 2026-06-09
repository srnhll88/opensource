import { Platform } from 'react-native';
import type { Theme } from '../themes';
import { themeToolingPalette } from '../../tokens/palette';

export interface ThemeShadowToken {
  shadowColor?: string;
  shadowOffset?: {
    width: number;
    height: number;
  };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
}

export interface ThemeEditorTokens {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  error: string;
  warning: string;
  success: string;
  info: string;
  disabled: string;
  fontFamily: string;
  fontSizeBase: number;
  fontSizeSmall: number;
  fontSizeLarge: number;
  fontSizeXLarge: number;
  fontWeightLight: string;
  fontWeightRegular: string;
  fontWeightMedium: string;
  fontWeightBold: string;
  lineHeightBase: number;
  lineHeightTight: number;
  lineHeightLoose: number;
  spacingXS: number;
  spacingS: number;
  spacingM: number;
  spacingL: number;
  spacingXL: number;
  spacingXXL: number;
  borderRadiusS: number;
  borderRadiusM: number;
  borderRadiusL: number;
  borderRadiusXL: number;
  shadowLight: ThemeShadowToken;
  shadowMedium: ThemeShadowToken;
  shadowHeavy: ThemeShadowToken;
}

export type ThemeToolingToken = ThemeEditorTokens;
export type ThemePresetSeed = Partial<ThemeEditorTokens> & Record<string, unknown>;
export type ThemeToolingSource = Theme | ThemePresetSeed | Record<string, unknown>;

const DEFAULT_THEME_EDITOR_TOKENS: ThemeEditorTokens = {
  primary: themeToolingPalette.defaults.primary,
  secondary: themeToolingPalette.defaults.secondary,
  accent: themeToolingPalette.defaults.accent,
  background: themeToolingPalette.defaults.background,
  surface: themeToolingPalette.defaults.surface,
  text: themeToolingPalette.defaults.text,
  textSecondary: themeToolingPalette.defaults.textSecondary,
  border: themeToolingPalette.defaults.border,
  error: themeToolingPalette.defaults.error,
  warning: themeToolingPalette.defaults.warning,
  success: themeToolingPalette.defaults.success,
  info: themeToolingPalette.defaults.info,
  disabled: themeToolingPalette.defaults.disabled,
  fontFamily: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }) || 'System',
  fontSizeBase: 15,
  fontSizeSmall: 14,
  fontSizeLarge: 20,
  fontSizeXLarge: 24,
  fontWeightLight: '300',
  fontWeightRegular: '400',
  fontWeightMedium: '500',
  fontWeightBold: '700',
  lineHeightBase: 1.5,
  lineHeightTight: 1.2,
  lineHeightLoose: 1.75,
  spacingXS: 4,
  spacingS: 8,
  spacingM: 16,
  spacingL: 24,
  spacingXL: 32,
  spacingXXL: 48,
  borderRadiusS: 4,
  borderRadiusM: 8,
  borderRadiusL: 12,
  borderRadiusXL: 16,
  shadowLight: {},
  shadowMedium: {},
  shadowHeavy: {},
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  isRecord(value) ? value : undefined;

const pickString = (...values: unknown[]): string | undefined =>
  values.find((value): value is string => typeof value === 'string');

const pickNumber = (...values: unknown[]): number | undefined =>
  values.find((value): value is number => typeof value === 'number' && Number.isFinite(value));

const toShadowToken = (value: unknown, fallback: ThemeShadowToken): ThemeShadowToken => {
  const source = asRecord(value);

  if (!source) {
    return fallback;
  }

  const shadowOffset = asRecord(source.shadowOffset);
  const normalized: ThemeShadowToken = {
    shadowColor: pickString(source.shadowColor, fallback.shadowColor),
    shadowOpacity: pickNumber(source.shadowOpacity, fallback.shadowOpacity),
    shadowRadius: pickNumber(source.shadowRadius, fallback.shadowRadius),
    elevation: pickNumber(source.elevation, fallback.elevation),
  };

  if (
    shadowOffset &&
    typeof shadowOffset.width === 'number' &&
    typeof shadowOffset.height === 'number'
  ) {
    normalized.shadowOffset = {
      width: shadowOffset.width,
      height: shadowOffset.height,
    };
  } else if (fallback.shadowOffset) {
    normalized.shadowOffset = fallback.shadowOffset;
  }

  return normalized;
};

export const createThemeEditorTokens = (
  sourceTheme: ThemeToolingSource,
  overrides?: Partial<ThemeEditorTokens>
): ThemeEditorTokens => {
  const source = asRecord(sourceTheme) || {};
  const colors = asRecord(source.colors);
  const typography = asRecord(source.typography);
  const spacing = asRecord(source.spacing);
  const borderRadius = asRecord(source.borderRadius);
  const shadows = asRecord(source.shadows);

  const primaryColors = asRecord(colors?.primary);
  const secondaryColors = asRecord(colors?.secondary);
  const accentColors = asRecord(colors?.accent);
  const backgroundColors = asRecord(colors?.background);
  const surfaceColors = asRecord(colors?.surface);
  const textColors = asRecord(colors?.text);
  const borderColors = asRecord(colors?.border);
  const semanticToneColors = asRecord(colors?.semantic);

  const fontFamilies = asRecord(typography?.families);
  const typographySizes = asRecord(typography?.sizes);
  const fontWeights = asRecord(typography?.weights);
  const lineHeights = asRecord(typography?.lineHeights);

  const base: ThemeEditorTokens = {
    primary:
      pickString(primaryColors?.main, source.primary, DEFAULT_THEME_EDITOR_TOKENS.primary) ||
      DEFAULT_THEME_EDITOR_TOKENS.primary,
    secondary:
      pickString(secondaryColors?.main, source.secondary, DEFAULT_THEME_EDITOR_TOKENS.secondary) ||
      DEFAULT_THEME_EDITOR_TOKENS.secondary,
    accent:
      pickString(
        accentColors?.violet,
        accentColors?.cyan,
        source.accent,
        DEFAULT_THEME_EDITOR_TOKENS.accent
      ) || DEFAULT_THEME_EDITOR_TOKENS.accent,
    background:
      pickString(
        backgroundColors?.primary,
        source.background,
        DEFAULT_THEME_EDITOR_TOKENS.background
      ) || DEFAULT_THEME_EDITOR_TOKENS.background,
    surface:
      pickString(surfaceColors?.primary, source.surface, DEFAULT_THEME_EDITOR_TOKENS.surface) ||
      DEFAULT_THEME_EDITOR_TOKENS.surface,
    text:
      pickString(textColors?.primary, source.text, DEFAULT_THEME_EDITOR_TOKENS.text) ||
      DEFAULT_THEME_EDITOR_TOKENS.text,
    textSecondary:
      pickString(
        textColors?.secondary,
        source.textSecondary,
        DEFAULT_THEME_EDITOR_TOKENS.textSecondary
      ) || DEFAULT_THEME_EDITOR_TOKENS.textSecondary,
    border:
      pickString(borderColors?.primary, source.border, DEFAULT_THEME_EDITOR_TOKENS.border) ||
      DEFAULT_THEME_EDITOR_TOKENS.border,
    error:
      pickString(semanticToneColors?.error, source.error, DEFAULT_THEME_EDITOR_TOKENS.error) ||
      DEFAULT_THEME_EDITOR_TOKENS.error,
    warning:
      pickString(
        semanticToneColors?.warning,
        source.warning,
        DEFAULT_THEME_EDITOR_TOKENS.warning
      ) || DEFAULT_THEME_EDITOR_TOKENS.warning,
    success:
      pickString(
        semanticToneColors?.success,
        source.success,
        DEFAULT_THEME_EDITOR_TOKENS.success
      ) || DEFAULT_THEME_EDITOR_TOKENS.success,
    info:
      pickString(semanticToneColors?.info, source.info, DEFAULT_THEME_EDITOR_TOKENS.info) ||
      DEFAULT_THEME_EDITOR_TOKENS.info,
    disabled:
      pickString(textColors?.disabled, source.disabled, DEFAULT_THEME_EDITOR_TOKENS.disabled) ||
      DEFAULT_THEME_EDITOR_TOKENS.disabled,
    fontFamily:
      pickString(fontFamilies?.sans, source.fontFamily, DEFAULT_THEME_EDITOR_TOKENS.fontFamily) ||
      DEFAULT_THEME_EDITOR_TOKENS.fontFamily,
    fontSizeBase:
      pickNumber(
        typographySizes?.base,
        source.fontSizeBase,
        DEFAULT_THEME_EDITOR_TOKENS.fontSizeBase
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontSizeBase,
    fontSizeSmall:
      pickNumber(
        typographySizes?.sm,
        source.fontSizeSmall,
        DEFAULT_THEME_EDITOR_TOKENS.fontSizeSmall
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontSizeSmall,
    fontSizeLarge:
      pickNumber(
        typographySizes?.lg,
        source.fontSizeLarge,
        DEFAULT_THEME_EDITOR_TOKENS.fontSizeLarge
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontSizeLarge,
    fontSizeXLarge:
      pickNumber(
        typographySizes?.xl,
        source.fontSizeXLarge,
        DEFAULT_THEME_EDITOR_TOKENS.fontSizeXLarge
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontSizeXLarge,
    fontWeightLight:
      pickString(
        fontWeights?.light,
        source.fontWeightLight,
        DEFAULT_THEME_EDITOR_TOKENS.fontWeightLight
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontWeightLight,
    fontWeightRegular:
      pickString(
        fontWeights?.regular,
        source.fontWeightRegular,
        DEFAULT_THEME_EDITOR_TOKENS.fontWeightRegular
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontWeightRegular,
    fontWeightMedium:
      pickString(
        fontWeights?.medium,
        source.fontWeightMedium,
        DEFAULT_THEME_EDITOR_TOKENS.fontWeightMedium
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontWeightMedium,
    fontWeightBold:
      pickString(
        fontWeights?.bold,
        source.fontWeightBold,
        DEFAULT_THEME_EDITOR_TOKENS.fontWeightBold
      ) || DEFAULT_THEME_EDITOR_TOKENS.fontWeightBold,
    lineHeightBase:
      pickNumber(
        lineHeights?.normal,
        source.lineHeightBase,
        DEFAULT_THEME_EDITOR_TOKENS.lineHeightBase
      ) || DEFAULT_THEME_EDITOR_TOKENS.lineHeightBase,
    lineHeightTight:
      pickNumber(
        lineHeights?.tight,
        source.lineHeightTight,
        DEFAULT_THEME_EDITOR_TOKENS.lineHeightTight
      ) || DEFAULT_THEME_EDITOR_TOKENS.lineHeightTight,
    lineHeightLoose:
      pickNumber(
        lineHeights?.loose,
        source.lineHeightLoose,
        DEFAULT_THEME_EDITOR_TOKENS.lineHeightLoose
      ) || DEFAULT_THEME_EDITOR_TOKENS.lineHeightLoose,
    spacingXS:
      pickNumber(spacing?.['1'], source.spacingXS, DEFAULT_THEME_EDITOR_TOKENS.spacingXS) ||
      DEFAULT_THEME_EDITOR_TOKENS.spacingXS,
    spacingS:
      pickNumber(spacing?.['2'], source.spacingS, DEFAULT_THEME_EDITOR_TOKENS.spacingS) ||
      DEFAULT_THEME_EDITOR_TOKENS.spacingS,
    spacingM:
      pickNumber(spacing?.['4'], source.spacingM, DEFAULT_THEME_EDITOR_TOKENS.spacingM) ||
      DEFAULT_THEME_EDITOR_TOKENS.spacingM,
    spacingL:
      pickNumber(spacing?.['6'], source.spacingL, DEFAULT_THEME_EDITOR_TOKENS.spacingL) ||
      DEFAULT_THEME_EDITOR_TOKENS.spacingL,
    spacingXL:
      pickNumber(spacing?.['8'], source.spacingXL, DEFAULT_THEME_EDITOR_TOKENS.spacingXL) ||
      DEFAULT_THEME_EDITOR_TOKENS.spacingXL,
    spacingXXL:
      pickNumber(spacing?.['12'], source.spacingXXL, DEFAULT_THEME_EDITOR_TOKENS.spacingXXL) ||
      DEFAULT_THEME_EDITOR_TOKENS.spacingXXL,
    borderRadiusS:
      pickNumber(
        borderRadius?.sm,
        source.borderRadiusS,
        DEFAULT_THEME_EDITOR_TOKENS.borderRadiusS
      ) || DEFAULT_THEME_EDITOR_TOKENS.borderRadiusS,
    borderRadiusM:
      pickNumber(
        borderRadius?.md,
        source.borderRadiusM,
        DEFAULT_THEME_EDITOR_TOKENS.borderRadiusM
      ) || DEFAULT_THEME_EDITOR_TOKENS.borderRadiusM,
    borderRadiusL:
      pickNumber(
        borderRadius?.lg,
        source.borderRadiusL,
        DEFAULT_THEME_EDITOR_TOKENS.borderRadiusL
      ) || DEFAULT_THEME_EDITOR_TOKENS.borderRadiusL,
    borderRadiusXL:
      pickNumber(
        borderRadius?.xl,
        source.borderRadiusXL,
        DEFAULT_THEME_EDITOR_TOKENS.borderRadiusXL
      ) || DEFAULT_THEME_EDITOR_TOKENS.borderRadiusXL,
    shadowLight: toShadowToken(
      shadows?.sm ?? source.shadowLight,
      DEFAULT_THEME_EDITOR_TOKENS.shadowLight
    ),
    shadowMedium: toShadowToken(
      shadows?.md ?? source.shadowMedium,
      DEFAULT_THEME_EDITOR_TOKENS.shadowMedium
    ),
    shadowHeavy: toShadowToken(
      shadows?.xl ?? shadows?.lg ?? source.shadowHeavy,
      DEFAULT_THEME_EDITOR_TOKENS.shadowHeavy
    ),
  };

  return {
    ...base,
    ...(overrides || {}),
  };
};

export const toThemeToolingToken = createThemeEditorTokens;
