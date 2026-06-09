/**
 * @fileoverview Modern Minimal Theme Preset
 * @module modernPreset
 */

import { Platform } from 'react-native';
import { themePresetPalettes } from '../../../tokens/palette';
import type { ThemePresetSeed } from '../themeTooling';

const modernColors = themePresetPalettes.modern;
const modernDarkColors = themePresetPalettes.modernDark;

export const modernPreset: ThemePresetSeed = {
  ...modernColors,

  // Typography (Inter/System)
  fontFamily:
    Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }) || 'System',
  fontSizeBase: 16,
  fontSizeSmall: 14,
  fontSizeLarge: 18,
  fontSizeXLarge: 24,
  fontSizeXXLarge: 32,
  fontSizeHero: 48,
  fontWeightLight: '300',
  fontWeightRegular: '400',
  fontWeightMedium: '500',
  fontWeightSemibold: '600',
  fontWeightBold: '700',
  fontWeightBlack: '900',
  lineHeightBase: 1.5,
  lineHeightTight: 1.2,
  lineHeightLoose: 1.8,

  // Spacing (8px grid)
  spacingXS: 4,
  spacingS: 8,
  spacingM: 16,
  spacingL: 24,
  spacingXL: 32,
  spacingXXL: 48,
  spacingXXXL: 64,

  // Border Radius
  borderRadiusS: 4,
  borderRadiusM: 8,
  borderRadiusL: 12,
  borderRadiusXL: 16,
  borderRadiusXXL: 24,
  borderRadiusFull: 9999,

  // Shadows (Tailwind inspired)
  shadowLight: {
    shadowColor: modernColors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  shadowMedium: {
    shadowColor: modernColors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  shadowHeavy: {
    shadowColor: modernColors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
  },
  shadowXL: {
    shadowColor: modernColors.shadow,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 25,
  },
};

export const modernDarkPreset: ThemePresetSeed = {
  ...modernPreset,
  ...modernDarkColors,
};

export default { light: modernPreset, dark: modernDarkPreset };
