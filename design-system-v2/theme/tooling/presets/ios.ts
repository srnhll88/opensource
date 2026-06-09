/**
 * @fileoverview iOS Native Theme Preset (Apple HIG Compliant)
 * @module iosPreset
 */

import { Platform } from 'react-native';
import { themePresetPalettes } from '../../../tokens/palette';
import type { ThemePresetSeed } from '../themeTooling';

const iosColors = themePresetPalettes.ios;
const iosDarkColors = themePresetPalettes.iosDark;

export const iosPreset: ThemePresetSeed = {
  ...iosColors,

  // Typography (SF Pro)
  fontFamily:
    Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }) || 'System',
  fontSizeBase: 17,
  fontSizeSmall: 15,
  fontSizeLarge: 20,
  fontSizeXLarge: 28,
  fontSizeTitle1: 34,
  fontSizeTitle2: 28,
  fontSizeTitle3: 20,
  fontWeightLight: '300',
  fontWeightRegular: '400',
  fontWeightMedium: '500',
  fontWeightSemibold: '600',
  fontWeightBold: '700',
  lineHeightBase: 1.42,
  lineHeightTight: 1.25,
  lineHeightLoose: 1.6,

  // Spacing (iOS standard)
  spacingXS: 4,
  spacingS: 8,
  spacingM: 16,
  spacingL: 20,
  spacingXL: 32,
  spacingXXL: 44,

  // Border Radius (iOS standard)
  borderRadiusS: 6,
  borderRadiusM: 10,
  borderRadiusL: 14,
  borderRadiusXL: 20,
  borderRadiusCapsule: 9999,

  // Shadows (iOS standard)
  shadowLight: {
    shadowColor: iosColors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  shadowMedium: {
    shadowColor: iosColors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  shadowHeavy: {
    shadowColor: iosColors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
};

export const iosDarkPreset: ThemePresetSeed = {
  ...iosPreset,
  ...iosDarkColors,
};

export default { light: iosPreset, dark: iosDarkPreset };
