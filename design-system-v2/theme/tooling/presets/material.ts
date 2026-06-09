/**
 * @fileoverview Material Design 3 Theme Preset
 * @module materialPreset
 */

import { Platform } from 'react-native';
import { themePresetPalettes } from '../../../tokens/palette';
import type { ThemePresetSeed } from '../themeTooling';

const materialColors = themePresetPalettes.material;
const materialDarkColors = themePresetPalettes.materialDark;

export const materialPreset: ThemePresetSeed = {
  ...materialColors,

  // Typography
  fontFamily: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }) || 'System',
  fontSizeBase: 16,
  fontSizeSmall: 14,
  fontSizeLarge: 18,
  fontSizeXLarge: 24,
  fontWeightLight: '300',
  fontWeightRegular: '400',
  fontWeightMedium: '500',
  fontWeightBold: '700',
  lineHeightBase: 1.5,
  lineHeightTight: 1.25,
  lineHeightLoose: 1.75,

  // Spacing (Material Design 8dp grid)
  spacingXS: 4,
  spacingS: 8,
  spacingM: 16,
  spacingL: 24,
  spacingXL: 32,
  spacingXXL: 48,

  // Border Radius
  borderRadiusS: 4,
  borderRadiusM: 12,
  borderRadiusL: 16,
  borderRadiusXL: 28,

  // Shadows (Material elevation)
  shadowLight: {
    shadowColor: materialColors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 1,
    elevation: 1,
  },
  shadowMedium: {
    shadowColor: materialColors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 3,
  },
  shadowHeavy: {
    shadowColor: materialColors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
};

export const materialDarkPreset: ThemePresetSeed = {
  ...materialPreset,
  ...materialDarkColors,
};

export default { light: materialPreset, dark: materialDarkPreset };
