/**
 * Design System V2 - Visual Recipes
 *
 * Canonical visual language for component variants/sizes/states.
 */

import type { ViewStyle } from 'react-native';
import { borderWidth } from './borders';
import type { ThemeLike } from './contracts';
import { iconSize } from './iconography';
import { spacing } from './space';
import { borderRadius } from './radii';
import { controlSizes } from './sizes';
import { fontSizeScale } from './typography';
import { gradients } from './gradients';
import type { GradientStops } from './gradients';
import { withOpacity } from '../utils/colorUtils';
import { getStateContentOpacity, type VisualState } from './stateLayers';
import { getElevationRecipe, type ElevationIntent, type ElevationLevel } from './elevationRecipes';

export type VisualVariant = 'solid' | 'soft' | 'outline' | 'ghost' | 'glass' | 'gradient';
export type VisualSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type VisualTone = 'primary' | 'secondary' | 'success' | 'warning' | 'error';

interface VariantPalette {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  gradientColors?: GradientStops;
}

interface ButtonSizeRecipe {
  height: number;
  paddingHorizontal: number;
  paddingVertical: number;
  fontSize: number;
  iconSize: number;
  radius: number;
}

interface CardSizeRecipe {
  padding: number;
  radius: number;
}

interface FabSizeRecipe {
  dimension: number;
  iconSize: number;
  paddingHorizontal: number;
}

export interface ButtonVisualRecipe {
  containerStyle: ViewStyle;
  textColor: string;
  iconColor: string;
  gradientColors?: GradientStops;
  fontSize: number;
  iconSize: number;
  height: number;
  radius: number;
}

export interface CardVisualRecipe {
  containerStyle: ViewStyle;
  gradientColors?: GradientStops;
  padding: number;
  radius: number;
}

export interface FabVisualRecipe {
  containerStyle: ViewStyle;
  gradientColors?: GradientStops;
  iconColor: string;
  dimension: number;
  iconSize: number;
  paddingHorizontal: number;
}

export interface VisualRecipeOptions {
  variant?: VisualVariant;
  size?: VisualSize;
  state?: VisualState;
  tone?: VisualTone;
  elevation?: ElevationLevel;
}

export interface ButtonVisualRecipeOptions extends VisualRecipeOptions {
  fullWidth?: boolean;
  rounded?: boolean;
  pill?: boolean;
}

export interface FabVisualRecipeOptions extends VisualRecipeOptions {
  extended?: boolean;
}

const BUTTON_SIZE_RECIPES: Record<VisualSize, ButtonSizeRecipe> = {
  xs: {
    height: controlSizes.buttonHeight.xs,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    fontSize: fontSizeScale.xs,
    iconSize: iconSize.xs,
    radius: borderRadius.md,
  },
  sm: {
    height: controlSizes.buttonHeight.sm,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    fontSize: fontSizeScale.sm,
    iconSize: iconSize.md,
    radius: borderRadius.md,
  },
  md: {
    height: controlSizes.buttonHeight.md,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    fontSize: fontSizeScale.base,
    iconSize: iconSize.lg,
    radius: borderRadius.lg,
  },
  lg: {
    height: controlSizes.buttonHeight.lg,
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[3],
    fontSize: fontSizeScale.md,
    iconSize: iconSize.xl,
    radius: borderRadius.xl,
  },
  xl: {
    height: controlSizes.buttonHeight.xl,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[4],
    fontSize: fontSizeScale.lg,
    iconSize: iconSize['2xl'],
    radius: borderRadius['2xl'],
  },
};

const CARD_SIZE_RECIPES: Record<VisualSize, CardSizeRecipe> = {
  xs: { padding: spacing[2], radius: borderRadius.md },
  sm: { padding: spacing[3], radius: borderRadius.lg },
  md: { padding: spacing[4], radius: borderRadius.xl },
  lg: { padding: spacing[5], radius: borderRadius['2xl'] },
  xl: { padding: spacing[6], radius: borderRadius['2xl'] },
};

const FAB_SIZE_RECIPES: Record<VisualSize, FabSizeRecipe> = {
  xs: { dimension: 40, iconSize: 14, paddingHorizontal: spacing[3] },
  sm: { dimension: 48, iconSize: 16, paddingHorizontal: spacing[4] },
  md: { dimension: 56, iconSize: 20, paddingHorizontal: spacing[5] },
  lg: { dimension: 64, iconSize: 22, paddingHorizontal: spacing[6] },
  xl: { dimension: 72, iconSize: 26, paddingHorizontal: spacing[7] },
};

function getToneColor(theme: ThemeLike, tone: VisualTone): string {
  switch (tone) {
    case 'secondary':
      return theme.colors.interactive.secondary;
    case 'success':
      return theme.colors.semantic.success;
    case 'warning':
      return theme.colors.semantic.warning;
    case 'error':
      return theme.colors.semantic.error;
    case 'primary':
    default:
      return theme.colors.interactive.primary;
  }
}

function getGradientForTone(tone: VisualTone): GradientStops {
  switch (tone) {
    case 'secondary':
      return gradients.coral || gradients.primary;
    case 'success':
      return gradients.emerald || gradients.primary;
    case 'warning':
      return gradients.amber || gradients.primary;
    case 'error':
      return gradients.rose || gradients.primary;
    case 'primary':
    default:
      return gradients.primary;
  }
}

function getShadowIntentForVariant(variant: VisualVariant): ElevationIntent {
  if (variant === 'glass') return 'glass';
  if (variant === 'gradient' || variant === 'solid') return 'interactive';
  return 'surface';
}

function getPalette(theme: ThemeLike, variant: VisualVariant, tone: VisualTone): VariantPalette {
  const toneColor = getToneColor(theme, tone);
  const gradientColors = getGradientForTone(tone);

  if (variant === 'gradient') {
    return {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      textColor: theme.colors.text.onSecondary,
      gradientColors,
    };
  }

  if (variant === 'solid') {
    return {
      backgroundColor: toneColor,
      borderColor: 'transparent',
      textColor: tone === 'warning' ? theme.colors.text.primary : theme.colors.text.onSecondary,
    };
  }

  if (variant === 'soft') {
    return {
      backgroundColor: withOpacity(toneColor, 0.14),
      borderColor: withOpacity(toneColor, 0.22),
      textColor: toneColor,
    };
  }

  if (variant === 'outline') {
    return {
      backgroundColor: 'transparent',
      borderColor: withOpacity(toneColor, 0.7),
      textColor: toneColor,
    };
  }

  if (variant === 'glass') {
    return {
      backgroundColor: theme.colors.glass.background,
      borderColor: withOpacity(theme.colors.glass.border, 0.9),
      textColor: theme.colors.text.primary,
    };
  }

  return {
    backgroundColor: withOpacity(theme.colors.text.primary, 0.06),
    borderColor: 'transparent',
    textColor: theme.colors.text.primary,
  };
}

function getBorderWidthForVariant(variant: VisualVariant): number {
  if (variant === 'outline') return borderWidth.medium;
  if (variant === 'glass') return borderWidth.regular;
  if (variant === 'soft') return borderWidth.thin;
  return 0;
}

export function mapButtonVariantToVisualVariant(variant: string): VisualVariant {
  if (variant === 'outline') return 'outline';
  if (variant === 'ghost' || variant === 'link') return 'ghost';
  if (variant === 'soft' || variant === 'secondary') return 'soft';
  if (variant === 'glass') return 'glass';
  if (variant === 'gradient') return 'gradient';
  if (variant === 'primary') return 'solid';
  return 'solid';
}

export function mapCardVariantToVisualVariant(variant: string): VisualVariant {
  if (variant === 'outlined') return 'outline';
  if (variant === 'flat') return 'ghost';
  if (variant === 'glass') return 'glass';
  if (variant === 'gradient' || variant === 'neon') return 'gradient';
  if (variant === 'surface') return 'soft';
  return 'solid';
}

export function mapFabVariantToVisualVariant(variant: string): VisualVariant {
  if (variant === 'outlined') return 'outline';
  if (variant === 'minimal') return 'soft';
  if (variant === 'glass') return 'glass';
  if (variant === 'default') return 'ghost';
  if (variant === 'gradient') return 'gradient';
  if (variant === 'filled' || variant === 'glow' || variant === 'neon') return 'solid';
  return 'solid';
}

export function getToneFromLegacyVariant(variant: string): VisualTone {
  if (variant === 'danger' || variant === 'error') return 'error';
  if (variant === 'success') return 'success';
  if (variant === 'warning') return 'warning';
  if (variant === 'secondary') return 'secondary';
  return 'primary';
}

export function getButtonVisualRecipe(
  theme: ThemeLike,
  options: ButtonVisualRecipeOptions = {}
): ButtonVisualRecipe {
  const {
    variant = 'solid',
    size = 'md',
    state = 'default',
    tone = 'primary',
    elevation = 'raised',
    fullWidth = false,
    rounded = false,
    pill = false,
  } = options;

  const palette = getPalette(theme, variant, tone);
  const sizeRecipe = BUTTON_SIZE_RECIPES[size] || BUTTON_SIZE_RECIPES.md;
  const contentOpacity = getStateContentOpacity(state);
  const radius = pill || rounded ? sizeRecipe.height / 2 : sizeRecipe.radius;
  const shadowIntent = getShadowIntentForVariant(variant);

  return {
    containerStyle: {
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      backgroundColor: palette.backgroundColor,
      borderColor: palette.borderColor,
      borderWidth: getBorderWidthForVariant(variant),
      borderRadius: radius,
      paddingHorizontal: sizeRecipe.paddingHorizontal,
      paddingVertical: sizeRecipe.paddingVertical,
      height: sizeRecipe.height,
      width: fullWidth ? '100%' : undefined,
      overflow: 'hidden',
      opacity: contentOpacity,
      ...getElevationRecipe(elevation, theme.isDark, shadowIntent),
    },
    textColor: palette.textColor,
    iconColor: palette.textColor,
    gradientColors: palette.gradientColors,
    fontSize: sizeRecipe.fontSize,
    iconSize: sizeRecipe.iconSize,
    height: sizeRecipe.height,
    radius,
  };
}

export function getCardVisualRecipe(
  theme: ThemeLike,
  options: VisualRecipeOptions = {}
): CardVisualRecipe {
  const {
    variant = 'soft',
    size = 'md',
    state = 'default',
    tone = 'primary',
    elevation = 'raised',
  } = options;

  const palette = getPalette(theme, variant, tone);
  const sizeRecipe = CARD_SIZE_RECIPES[size] || CARD_SIZE_RECIPES.md;
  const contentOpacity = getStateContentOpacity(state);
  const shadowIntent = getShadowIntentForVariant(variant);

  return {
    containerStyle: {
      backgroundColor: palette.backgroundColor,
      borderColor: palette.borderColor,
      borderWidth: getBorderWidthForVariant(variant),
      borderRadius: sizeRecipe.radius,
      opacity: contentOpacity,
      overflow: 'hidden',
      ...getElevationRecipe(elevation, theme.isDark, shadowIntent),
    },
    gradientColors: palette.gradientColors,
    padding: sizeRecipe.padding,
    radius: sizeRecipe.radius,
  };
}

export function getFabVisualRecipe(
  theme: ThemeLike,
  options: FabVisualRecipeOptions = {}
): FabVisualRecipe {
  const {
    variant = 'solid',
    size = 'md',
    state = 'default',
    tone = 'primary',
    elevation = 'floating',
    extended = false,
  } = options;

  const palette = getPalette(theme, variant, tone);
  const sizeRecipe = FAB_SIZE_RECIPES[size] || FAB_SIZE_RECIPES.md;
  const contentOpacity = getStateContentOpacity(state);
  const shadowIntent = getShadowIntentForVariant(variant);

  return {
    containerStyle: {
      width: extended ? undefined : sizeRecipe.dimension,
      height: sizeRecipe.dimension,
      borderRadius: sizeRecipe.dimension / 2,
      backgroundColor: palette.backgroundColor,
      borderColor: palette.borderColor,
      borderWidth: getBorderWidthForVariant(variant),
      opacity: contentOpacity,
      overflow: 'hidden',
      ...getElevationRecipe(elevation, theme.isDark, shadowIntent),
    },
    gradientColors: palette.gradientColors,
    iconColor: palette.textColor,
    dimension: sizeRecipe.dimension,
    iconSize: sizeRecipe.iconSize,
    paddingHorizontal: sizeRecipe.paddingHorizontal,
  };
}

export default {
  getButtonVisualRecipe,
  getCardVisualRecipe,
  getFabVisualRecipe,
  mapButtonVariantToVisualVariant,
  mapCardVariantToVisualVariant,
  mapFabVariantToVisualVariant,
  getToneFromLegacyVariant,
};
