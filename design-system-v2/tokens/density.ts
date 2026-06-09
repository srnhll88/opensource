/**
 * Design System V2 - Density Tokens
 *
 * Density profiles compose the canonical token primitives instead of defining
 * a second independent spacing and sizing system.
 *
 * @version 2.0.0
 * @updated 2026-03-07
 */

import { iconRoleSize, iconSize } from './iconography';
import { borderRadius } from './radii';
import { avatarSizes, controlSizes, navigationSizes, touchTargets } from './sizes';
import { spacing } from './space';
import { fontSizeScale, typography } from './typography';

export const densityModes = ['compact', 'comfortable', 'spacious'] as const;
export type DensityMode = (typeof densityModes)[number];

export const densityScaleFactors: Record<DensityMode, number> = {
  compact: 0.75,
  comfortable: 1,
  spacious: 1.25,
} as const;

export interface DensitySpacing {
  inlinePadding: number;
  blockPadding: number;
  itemGap: number;
  sectionGap: number;
  screenPadding: number;
  cardPadding: number;
  listItemPadding: number;
  iconGap: number;
}

export interface DensitySizing {
  touchTarget: number;
  inputHeight: number;
  buttonHeight: number;
  buttonHeightSm: number;
  buttonHeightLg: number;
  listItemHeight: number;
  iconSize: number;
  iconSizeSm: number;
  avatarSize: number;
  chipHeight: number;
  headerHeight: number;
  tabBarHeight: number;
  fabSize: number;
}

export interface DensityTypography {
  bodySize: number;
  captionSize: number;
  labelSize: number;
  sectionHeaderSize: number;
  lineHeightMultiplier: number;
}

export interface DensityBorders {
  radius: number;
  radiusSm: number;
  radiusLg: number;
  radiusFull: number;
}

export interface DensityTokens {
  scale: number;
  spacing: DensitySpacing;
  sizing: DensitySizing;
  typography: DensityTypography;
  borders: DensityBorders;
}

export const densitySpacing: Record<DensityMode, DensitySpacing> = {
  compact: {
    inlinePadding: spacing[2],
    blockPadding: spacing[1],
    itemGap: spacing[1.5],
    sectionGap: spacing[3],
    screenPadding: spacing[3],
    cardPadding: spacing[2.5],
    listItemPadding: spacing[2],
    iconGap: spacing[1.5],
  },
  comfortable: {
    inlinePadding: spacing[3],
    blockPadding: spacing[2],
    itemGap: spacing[2.5],
    sectionGap: spacing[5],
    screenPadding: spacing[4],
    cardPadding: spacing[4],
    listItemPadding: spacing[3],
    iconGap: spacing[2],
  },
  spacious: {
    inlinePadding: spacing[4],
    blockPadding: spacing[3],
    itemGap: spacing[3.5],
    sectionGap: spacing[7],
    screenPadding: spacing[5],
    cardPadding: spacing[5],
    listItemPadding: spacing[4],
    iconGap: spacing[3],
  },
} as const;

export const densitySizing: Record<DensityMode, DensitySizing> = {
  compact: {
    touchTarget: touchTargets.compact,
    inputHeight: controlSizes.inputHeight.sm,
    buttonHeight: controlSizes.buttonHeight.sm,
    buttonHeightSm: controlSizes.buttonHeight.xs,
    buttonHeightLg: controlSizes.buttonHeight.md,
    listItemHeight: touchTargets.minimum,
    iconSize: iconSize?.md ?? 16,
    iconSizeSm: iconSize?.sm ?? 14,
    avatarSize: avatarSizes.sm.size,
    chipHeight: controlSizes.chip.heightSm,
    headerHeight: navigationSizes.headerHeightCompact,
    tabBarHeight: navigationSizes.tabBarHeightCompact,
    fabSize: controlSizes.fab.sizeMini,
  },
  comfortable: {
    touchTarget: touchTargets.minimum,
    inputHeight: controlSizes.inputHeight.md,
    buttonHeight: controlSizes.buttonHeight.md,
    buttonHeightSm: controlSizes.buttonHeight.sm,
    buttonHeightLg: controlSizes.buttonHeight.lg,
    listItemHeight: controlSizes.buttonHeight.lg,
    iconSize: iconRoleSize?.button ?? iconSize?.lg ?? 20,
    iconSizeSm: iconSize?.md ?? 16,
    avatarSize: avatarSizes.md.size,
    chipHeight: controlSizes.chip.height,
    headerHeight: navigationSizes.headerHeight,
    tabBarHeight: navigationSizes.tabBarHeight,
    fabSize: controlSizes.fab.size,
  },
  spacious: {
    touchTarget: touchTargets.spacious,
    inputHeight: controlSizes.inputHeight.lg,
    buttonHeight: controlSizes.buttonHeight.lg,
    buttonHeightSm: controlSizes.buttonHeight.md,
    buttonHeightLg: controlSizes.buttonHeight.xl,
    listItemHeight: touchTargets.immersive,
    iconSize: iconSize?.['2xl'] ?? 28,
    iconSizeSm: iconSize?.lg ?? 20,
    avatarSize: avatarSizes.lg.size,
    chipHeight: controlSizes.chip.heightLg,
    headerHeight: navigationSizes.headerHeightLarge,
    tabBarHeight: navigationSizes.bottomNavHeight,
    fabSize: controlSizes.fab.sizeLarge,
  },
} as const;

export const densityTypography: Record<DensityMode, DensityTypography> = {
  compact: {
    bodySize: fontSizeScale.sm,
    captionSize: fontSizeScale['2xs'],
    labelSize: fontSizeScale.xs,
    sectionHeaderSize: fontSizeScale.base,
    lineHeightMultiplier: 1.4,
  },
  comfortable: {
    bodySize: fontSizeScale.base,
    captionSize: fontSizeScale.xs,
    labelSize: fontSizeScale.sm,
    sectionHeaderSize: fontSizeScale.md,
    lineHeightMultiplier: typography.lineHeights.normal,
  },
  spacious: {
    bodySize: fontSizeScale.md,
    captionSize: fontSizeScale.sm,
    labelSize: fontSizeScale.base,
    sectionHeaderSize: fontSizeScale.lg,
    lineHeightMultiplier: 1.6,
  },
} as const;

export const densityBorders: Record<DensityMode, DensityBorders> = {
  compact: {
    radius: borderRadius.buttonSm,
    radiusSm: borderRadius.sm,
    radiusLg: borderRadius.lg,
    radiusFull: borderRadius.full,
  },
  comfortable: {
    radius: borderRadius.button,
    radiusSm: borderRadius.chip,
    radiusLg: borderRadius.card,
    radiusFull: borderRadius.full,
  },
  spacious: {
    radius: borderRadius.lg,
    radiusSm: borderRadius.md,
    radiusLg: borderRadius.cardLg,
    radiusFull: borderRadius.full,
  },
} as const;

export const densityProfiles: Record<DensityMode, DensityTokens> = {
  compact: {
    scale: densityScaleFactors.compact,
    spacing: densitySpacing.compact,
    sizing: densitySizing.compact,
    typography: densityTypography.compact,
    borders: densityBorders.compact,
  },
  comfortable: {
    scale: densityScaleFactors.comfortable,
    spacing: densitySpacing.comfortable,
    sizing: densitySizing.comfortable,
    typography: densityTypography.comfortable,
    borders: densityBorders.comfortable,
  },
  spacious: {
    scale: densityScaleFactors.spacious,
    spacing: densitySpacing.spacious,
    sizing: densitySizing.spacious,
    typography: densityTypography.spacious,
    borders: densityBorders.spacious,
  },
} as const;

export function getDensityTokens(mode: DensityMode = 'comfortable'): DensityTokens {
  return densityProfiles[mode] ?? densityProfiles.comfortable;
}

export function scaleDensity(value: number, mode: DensityMode = 'comfortable'): number {
  return Math.round(value * densityScaleFactors[mode]);
}

export function selectByDensity<T>(mode: DensityMode, values: Record<DensityMode, T>): T {
  return values[mode] ?? values.comfortable;
}

export default {
  densityModes,
  densityScaleFactors,
  densitySpacing,
  densitySizing,
  densityTypography,
  densityBorders,
  densityProfiles,
  modes: densityModes,
  scaleFactors: densityScaleFactors,
  spacing: densitySpacing,
  sizing: densitySizing,
  typography: densityTypography,
  borders: densityBorders,
  profiles: densityProfiles,
  getDensityTokens,
  scaleDensity,
  selectByDensity,
};
