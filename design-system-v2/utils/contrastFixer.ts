/**
 * Contrast Fixer Utility
 *
 * WCAG-focused helpers for measuring and improving text/background contrast.
 */

import {
  getReadableTextColor,
  getRelativeLuminance,
  hexToHsl,
  hslToHex,
  toSafeHexColor,
  type ReadableTextColor,
} from './colorPrimitives';
import { baseColors } from '../tokens/palette';

export type WCAGLevel = 'AA' | 'AAA';
export type TextSize = 'normal' | 'large';

export interface ContrastResult {
  ratio: number;
  passesAA: boolean;
  passesAAA: boolean;
  passesAALarge: boolean;
  passesAAALarge: boolean;
  rating: 'fail' | 'AA-large' | 'AA' | 'AAA';
}

export interface ContrastFix {
  foreground: string;
  background: string;
  ratio: number;
  wasAdjusted: boolean;
}

function getTargetRatio(level: WCAGLevel, textSize: TextSize): number {
  if (level === 'AAA') {
    return textSize === 'large' ? 4.5 : 7;
  }

  return textSize === 'large' ? 3 : 4.5;
}

export function getContrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = getRelativeLuminance(foreground);
  const backgroundLuminance = getRelativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

export function checkContrast(foreground: string, background: string): ContrastResult {
  const ratio = getContrastRatio(foreground, background);

  let rating: ContrastResult['rating'] = 'fail';
  if (ratio >= 7) {
    rating = 'AAA';
  } else if (ratio >= 4.5) {
    rating = 'AA';
  } else if (ratio >= 3) {
    rating = 'AA-large';
  }

  return {
    ratio: Math.round(ratio * 100) / 100,
    passesAA: ratio >= 4.5,
    passesAAA: ratio >= 7,
    passesAALarge: ratio >= 3,
    passesAAALarge: ratio >= 4.5,
    rating,
  };
}

export function fixContrast(
  foreground: string,
  background: string,
  level: WCAGLevel = 'AA',
  textSize: TextSize = 'normal'
): ContrastFix {
  const safeForeground = toSafeHexColor(foreground);
  const safeBackground = toSafeHexColor(background);
  const targetRatio = getTargetRatio(level, textSize);
  const currentRatio = getContrastRatio(safeForeground, safeBackground);

  if (currentRatio >= targetRatio) {
    return {
      foreground: safeForeground,
      background: safeBackground,
      ratio: currentRatio,
      wasAdjusted: false,
    };
  }

  const seed = hexToHsl(safeForeground);
  const shouldDarken = getRelativeLuminance(safeBackground) > 0.179;
  let low = shouldDarken ? 0 : seed.l;
  let high = shouldDarken ? seed.l : 100;
  let best = shouldDarken ? 0 : 100;

  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    const candidate = hslToHex({ ...seed, l: mid });
    const ratio = getContrastRatio(candidate, safeBackground);

    if (ratio >= targetRatio) {
      best = mid;
      if (shouldDarken) {
        low = mid;
      } else {
        high = mid;
      }
    } else if (shouldDarken) {
      high = mid;
    } else {
      low = mid;
    }
  }

  const adjustedForeground = hslToHex({ ...seed, l: best });

  return {
    foreground: adjustedForeground,
    background: safeBackground,
    ratio: getContrastRatio(adjustedForeground, safeBackground),
    wasAdjusted: adjustedForeground !== safeForeground,
  };
}

export function suggestForeground(background: string): ReadableTextColor {
  return getReadableTextColor(background, baseColors.white, baseColors.black) as ReadableTextColor;
}

export function meetsContrast(
  foreground: string,
  background: string,
  level: WCAGLevel = 'AA',
  textSize: TextSize = 'normal'
): boolean {
  return getContrastRatio(foreground, background) >= getTargetRatio(level, textSize);
}

export default {
  getContrastRatio,
  checkContrast,
  fixContrast,
  suggestForeground,
  meetsContrast,
};
