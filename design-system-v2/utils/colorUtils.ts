/**
 * Design System V2 - Color Utilities
 *
 * Small, high-frequency helpers used by components and tokens.
 */

import {
  clampNumber,
  getReadableTextColor,
  hexToHsl,
  hslToHex,
  normalizeHexColor,
  toSafeHexColor,
  hexToRgb,
  type ReadableTextColor,
} from './colorPrimitives';
import { baseColors } from '../tokens/palette';

/**
 * Convert a solid color into an rgba string with opacity.
 */
export function withOpacity(color: string, opacity: number): string {
  const alpha = clampNumber(opacity, 0, 1);
  const trimmed = color.trim();

  if (trimmed.startsWith('rgba(')) {
    return trimmed.replace(/rgba\(([^)]+),\s*[\d.]+\)$/i, `rgba($1, ${alpha})`);
  }

  if (trimmed.startsWith('rgb(')) {
    return trimmed.replace(/^rgb\(([^)]+)\)$/i, `rgba($1, ${alpha})`);
  }

  const { r, g, b } = hexToRgb(trimmed);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Normalize a hex color into a 6-digit uppercase form.
 */
export function normalizeColor(color: string): string {
  return toSafeHexColor(color);
}

/**
 * Lighten a hex color by a percentage between 0 and 1.
 */
export function lighten(color: string, amount: number): string {
  const hsl = hexToHsl(color);

  return hslToHex({
    ...hsl,
    l: clampNumber(hsl.l + amount * 100, 0, 100),
  });
}

/**
 * Darken a hex color by a percentage between 0 and 1.
 */
export function darken(color: string, amount: number): string {
  const hsl = hexToHsl(color);

  return hslToHex({
    ...hsl,
    l: clampNumber(hsl.l - amount * 100, 0, 100),
  });
}

/**
 * Check if a color is visually light enough for dark text.
 */
export function isLightColor(color: string): boolean {
  return getContrastingTextColor(color) === baseColors.black;
}

/**
 * Get readable black or white text for a background.
 */
export function getContrastingTextColor(backgroundColor: string): ReadableTextColor {
  return getReadableTextColor(
    backgroundColor,
    baseColors.white,
    baseColors.black
  ) as ReadableTextColor;
}

export { normalizeHexColor };

export default {
  withOpacity,
  normalizeColor,
  normalizeHexColor,
  lighten,
  darken,
  isLightColor,
  getContrastingTextColor,
};
