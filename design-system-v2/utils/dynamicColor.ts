/**
 * Dynamic Color Utility
 *
 * Material-inspired palette generation from a single seed color.
 */

import {
  getReadableTextColor,
  hexToHsl as parseHexToHsl,
  hslToHex as convertHslToHex,
  type HSLColor,
  type ReadableTextColor,
} from './colorPrimitives';
import { baseColors, neutralPalette } from '../tokens/palette';

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface DynamicPalette {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  outline: string;
}

const toHsl = (color: HSLColor): HSL => ({
  h: color.h,
  s: color.s,
  l: color.l,
});

const toHex = (hsl: HSL): string =>
  convertHslToHex({
    h: hsl.h,
    s: hsl.s,
    l: hsl.l,
  });

export function hexToHSL(hex: string): HSL {
  return toHsl(parseHexToHsl(hex));
}

export function hslToHex(hsl: HSL): string {
  return toHex(hsl);
}

export function generateDynamicPalette(seedColor: string, isDark = false): DynamicPalette {
  const seed = hexToHSL(seedColor);
  const secondaryHue = (seed.h + 60) % 360;
  const tertiaryHue = (seed.h + 120) % 360;

  const palette = isDark
    ? {
        primary: toHex({ h: seed.h, s: Math.min(seed.s, 80), l: 75 }),
        primaryContainer: toHex({ h: seed.h, s: Math.min(seed.s, 70), l: 25 }),
        secondary: toHex({ h: secondaryHue, s: Math.min(seed.s * 0.6, 60), l: 75 }),
        secondaryContainer: toHex({ h: secondaryHue, s: Math.min(seed.s * 0.5, 50), l: 25 }),
        tertiary: toHex({ h: tertiaryHue, s: Math.min(seed.s * 0.7, 65), l: 75 }),
        tertiaryContainer: toHex({ h: tertiaryHue, s: Math.min(seed.s * 0.5, 50), l: 25 }),
        surface: toHex({ h: seed.h, s: 8, l: 10 }),
        surfaceVariant: toHex({ h: seed.h, s: 10, l: 18 }),
        outline: toHex({ h: seed.h, s: 8, l: 45 }),
      }
    : {
        primary: toHex({ h: seed.h, s: Math.min(seed.s, 85), l: 42 }),
        primaryContainer: toHex({ h: seed.h, s: Math.min(seed.s, 90), l: 90 }),
        secondary: toHex({ h: secondaryHue, s: Math.min(seed.s * 0.6, 55), l: 42 }),
        secondaryContainer: toHex({ h: secondaryHue, s: Math.min(seed.s * 0.5, 50), l: 90 }),
        tertiary: toHex({ h: tertiaryHue, s: Math.min(seed.s * 0.7, 60), l: 42 }),
        tertiaryContainer: toHex({ h: tertiaryHue, s: Math.min(seed.s * 0.5, 50), l: 90 }),
        surface: toHex({ h: seed.h, s: 8, l: 98 }),
        surfaceVariant: toHex({ h: seed.h, s: 10, l: 92 }),
        outline: toHex({ h: seed.h, s: 8, l: 55 }),
      };

  return {
    ...palette,
    onPrimary: getReadableTextColor(palette.primary),
    onPrimaryContainer: getReadableTextColor(
      palette.primaryContainer,
      baseColors.white,
      neutralPalette.lightText
    ),
    onSecondary: getReadableTextColor(palette.secondary),
    onTertiary: getReadableTextColor(palette.tertiary),
    onSurface: getReadableTextColor(palette.surface, baseColors.white, neutralPalette.lightText),
  };
}

export function generateTonalPalette(seedColor: string): Record<string, string> {
  const seed = hexToHSL(seedColor);

  return {
    '50': toHex({ h: seed.h, s: Math.min(seed.s, 95), l: 97 }),
    '100': toHex({ h: seed.h, s: Math.min(seed.s, 90), l: 93 }),
    '200': toHex({ h: seed.h, s: Math.min(seed.s, 85), l: 85 }),
    '300': toHex({ h: seed.h, s: Math.min(seed.s, 80), l: 72 }),
    '400': toHex({ h: seed.h, s: Math.min(seed.s, 78), l: 58 }),
    '500': toHex({ h: seed.h, s: Math.min(seed.s, 75), l: 48 }),
    '600': toHex({ h: seed.h, s: Math.min(seed.s, 78), l: 40 }),
    '700': toHex({ h: seed.h, s: Math.min(seed.s, 80), l: 32 }),
    '800': toHex({ h: seed.h, s: Math.min(seed.s, 82), l: 24 }),
    '900': toHex({ h: seed.h, s: Math.min(seed.s, 85), l: 16 }),
    '950': toHex({ h: seed.h, s: Math.min(seed.s, 90), l: 8 }),
  };
}

export function getContrastColor(backgroundColor: string): ReadableTextColor {
  return getReadableTextColor(
    backgroundColor,
    baseColors.white,
    baseColors.black
  ) as ReadableTextColor;
}

export default {
  hexToHSL,
  hslToHex,
  generateDynamicPalette,
  generateTonalPalette,
  getContrastColor,
};
