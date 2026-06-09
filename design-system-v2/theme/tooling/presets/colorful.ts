/**
 * @fileoverview Vibrant Colorful Theme Preset
 * @module colorfulPreset
 */

import { Platform } from 'react-native';
import { themePresetPalettes } from '../../../tokens/palette';
import type { ThemePresetSeed } from '../themeTooling';

const colorfulColors = themePresetPalettes.colorful;
const colorfulDarkColors = themePresetPalettes.colorfulDark;

export const colorfulPreset: ThemePresetSeed = {
  ...colorfulColors,

  // Typography (Poppins/Rounded)
  fontFamily:
    Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }) || 'System',
  fontSizeBase: 16,
  fontSizeSmall: 14,
  fontSizeLarge: 18,
  fontSizeXLarge: 24,
  fontSizeXXLarge: 32,
  fontSizeHero: 56,
  fontWeightLight: '300',
  fontWeightRegular: '400',
  fontWeightMedium: '500',
  fontWeightSemibold: '600',
  fontWeightBold: '700',
  fontWeightBlack: '900',
  lineHeightBase: 1.6,
  lineHeightTight: 1.3,
  lineHeightLoose: 1.8,

  // Playful spacing
  spacingXS: 4,
  spacingS: 8,
  spacingM: 16,
  spacingL: 24,
  spacingXL: 36,
  spacingXXL: 48,
  spacingXXXL: 72,

  // Rounded corners
  borderRadiusS: 8,
  borderRadiusM: 16,
  borderRadiusL: 24,
  borderRadiusXL: 32,
  borderRadiusXXL: 40,
  borderRadiusFull: 9999,

  // Soft shadows
  shadowLight: {
    shadowColor: colorfulColors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  shadowMedium: {
    shadowColor: colorfulColors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  shadowHeavy: {
    shadowColor: colorfulColors.secondary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
  },
  shadowColorful: {
    shadowColor: colorfulColors.primary,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
};

export const colorfulDarkPreset: ThemePresetSeed = {
  ...colorfulPreset,
  ...colorfulDarkColors,
};

export default { light: colorfulPreset, dark: colorfulDarkPreset };
