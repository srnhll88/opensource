/**
 * @fileoverview Theme Presets Export
 * @module theme/tooling/presets
 */

import type { ThemePresetSeed } from '../themeTooling';
import { materialPreset, materialDarkPreset } from './material';
import { iosPreset, iosDarkPreset } from './ios';
import { modernPreset, modernDarkPreset } from './modern';
import { colorfulPreset, colorfulDarkPreset } from './colorful';

export { materialPreset, materialDarkPreset } from './material';
export { iosPreset, iosDarkPreset } from './ios';
export { modernPreset, modernDarkPreset } from './modern';
export { colorfulPreset, colorfulDarkPreset } from './colorful';

export interface ThemePresetCatalogEntry {
  id: string;
  name: string;
  description: string;
  light: ThemePresetSeed;
  dark: ThemePresetSeed;
}

export const presetCatalog: Record<string, ThemePresetCatalogEntry> = {
  material: {
    id: 'material',
    name: 'Material Design 3',
    description: 'Google Material Design 3 theme with dynamic colors',
    light: materialPreset,
    dark: materialDarkPreset,
  },
  ios: {
    id: 'ios',
    name: 'iOS Native',
    description: 'Apple Human Interface Guidelines compliant theme',
    light: iosPreset,
    dark: iosDarkPreset,
  },
  modern: {
    id: 'modern',
    name: 'Modern Minimal',
    description: 'Clean and professional minimal design',
    light: modernPreset,
    dark: modernDarkPreset,
  },
  colorful: {
    id: 'colorful',
    name: 'Vibrant',
    description: 'Bold and energetic colorful theme',
    light: colorfulPreset,
    dark: colorfulDarkPreset,
  },
};

export const presets = presetCatalog;

export default presetCatalog;
