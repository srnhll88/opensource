/**
 * Design System V2 - Space Tokens
 *
 * Primitive spacing scale and spacing utilities. Keep this file focused on
 * space; radii, sizes, and layout metrics live in separate modules.
 */

import { breakpoints } from './breakpoints';

const DESIGN_WIDTH = 375;

const roundToTokenPrecision = (value: number): number => Math.round(value * 100) / 100;

const resolveDeviceScale = (screenWidth: number): number => {
  if (screenWidth < 375) return 0.9;
  if (screenWidth >= 768) return 1.15;
  if (screenWidth >= 428) return 1.05;
  return 1;
};

export const getDeviceScale = (screenWidth: number = DESIGN_WIDTH): number =>
  resolveDeviceScale(screenWidth);

export const deviceScale = getDeviceScale();

export const scale = (size: number, screenWidth: number = DESIGN_WIDTH): number =>
  roundToTokenPrecision(size * resolveDeviceScale(screenWidth));

export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  11: 44,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
  28: 112,
  32: 128,
  36: 144,
  40: 160,
  44: 176,
  48: 192,
  52: 208,
  56: 224,
  60: 240,
  64: 256,
  72: 288,
  80: 320,
  96: 384,
} as const;

export const semanticSpacing = {
  screenPaddingX: spacing[4],
  screenPaddingY: spacing[6],
  screenMargin: spacing[4],
  containerPadding: spacing[4],
  containerPaddingLg: spacing[6],
  cardPadding: spacing[4],
  cardPaddingLg: spacing[5],
  cardPaddingXl: spacing[6],
  cardGap: spacing[3],
  modalPadding: spacing[6],
  sheetPadding: spacing[5],
  sheetHandleGap: spacing[4],
  formGap: spacing[4],
  inputPaddingX: spacing[4],
  inputPaddingY: spacing[3],
  labelGap: spacing[1.5],
  helperGap: spacing[1],
  listItemPadding: spacing[4],
  listItemGap: spacing[3],
  listSectionGap: spacing[8],
  buttonPaddingX: spacing[6],
  buttonPaddingY: spacing[3],
  buttonGap: spacing[2],
  gap: {
    xs: spacing[1],
    sm: spacing[2],
    md: spacing[4],
    lg: spacing[6],
    xl: spacing[8],
    '2xl': spacing[12],
  },
  sectionGap: spacing[8],
  subsectionGap: spacing[6],
  itemGap: spacing[3],
  iconGap: spacing[2],
  iconGapLg: spacing[3],
  inlineGap: spacing[2],
  inlineTight: spacing[1],
  inlineLoose: spacing[3],
  stackGap: spacing[3],
  stackTight: spacing[2],
  stackLoose: spacing[4],
} as const;

export const getResponsiveSpacing = (
  mobile: keyof typeof spacing,
  tablet?: keyof typeof spacing,
  screenWidth: number = DESIGN_WIDTH
): number => {
  if (tablet && screenWidth >= breakpoints.md) {
    return spacing[tablet];
  }

  return spacing[mobile];
};

export const pxToUnit = (px: number): number => px / 4;
export const unitToPx = (unit: number): number => unit * 4;

export type SpacingKey = keyof typeof spacing;

export default {
  getDeviceScale,
  deviceScale,
  scale,
  spacing,
  semanticSpacing,
  getResponsiveSpacing,
  pxToUnit,
  unitToPx,
};
