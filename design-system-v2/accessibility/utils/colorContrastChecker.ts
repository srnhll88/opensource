/**
 * @fileoverview Accessibility color contrast helpers.
 *
 * This file preserves the accessibility-facing API while delegating the
 * underlying contrast math to the canonical shared utilities in `utils/`.
 */

import {
  checkContrast as baseCheckContrast,
  fixContrast,
  getContrastRatio as baseGetContrastRatio,
} from '../../utils/contrastFixer';
import { hexToRgb, rgbToHex, toSafeHexColor } from '../../utils/colorPrimitives';

export type WCAGLevel = 'AA' | 'AAA';
export type TextSize = 'normal' | 'large';

export interface ContrastResult {
  ratio: number;
  passes: boolean;
  level: WCAGLevel | 'FAIL';
  recommendations: string[];
  suggestedColors?: {
    foreground?: string;
    background?: string;
  };
}

export interface ColorPair {
  foreground: string;
  background: string;
  label?: string;
}

function getTargetRatio(level: WCAGLevel, textSize: TextSize): number {
  if (level === 'AAA') {
    return textSize === 'large' ? 4.5 : 7;
  }

  return textSize === 'large' ? 3 : 4.5;
}

export class ColorContrastChecker {
  static getContrastRatio(foreground: string, background: string): number {
    return baseGetContrastRatio(toSafeHexColor(foreground), toSafeHexColor(background));
  }

  static meetsWCAG(ratio: number, level: WCAGLevel = 'AA', textSize: TextSize = 'normal'): boolean {
    return ratio >= getTargetRatio(level, textSize);
  }

  static getComplianceLevel(ratio: number, textSize: TextSize = 'normal'): WCAGLevel | 'FAIL' {
    if (this.meetsWCAG(ratio, 'AAA', textSize)) {
      return 'AAA';
    }

    if (this.meetsWCAG(ratio, 'AA', textSize)) {
      return 'AA';
    }

    return 'FAIL';
  }

  static checkContrast(
    foreground: string,
    background: string,
    textSize: TextSize = 'normal'
  ): ContrastResult {
    const safeForeground = toSafeHexColor(foreground);
    const safeBackground = toSafeHexColor(background);
    const base = baseCheckContrast(safeForeground, safeBackground);
    const level = this.getComplianceLevel(base.ratio, textSize);
    const passes = level !== 'FAIL';
    const recommendations: string[] = [];
    const suggestedColors: ContrastResult['suggestedColors'] = {};

    if (!passes) {
      const requiredRatio = getTargetRatio('AA', textSize);
      recommendations.push(
        `Contrast ratio of ${base.ratio.toFixed(2)}:1 is below the required ${requiredRatio}:1 for ${textSize} text.`
      );

      const improved = this.findBetterColors(safeForeground, safeBackground, textSize);
      if (improved.foreground) {
        suggestedColors.foreground = improved.foreground;
        recommendations.push(`Suggested foreground: ${improved.foreground}`);
      }
      if (improved.background) {
        suggestedColors.background = improved.background;
        recommendations.push(`Suggested background: ${improved.background}`);
      }
    } else if (level === 'AA') {
      recommendations.push('Consider improving to AAA level for better accessibility.');
    }

    return {
      ratio: base.ratio,
      passes,
      level,
      recommendations,
      suggestedColors: Object.keys(suggestedColors).length > 0 ? suggestedColors : undefined,
    };
  }

  static findBetterColors(
    foreground: string,
    background: string,
    textSize: TextSize = 'normal'
  ): { foreground?: string; background?: string } {
    const fixed = fixContrast(
      toSafeHexColor(foreground),
      toSafeHexColor(background),
      'AA',
      textSize
    );

    if (fixed.wasAdjusted) {
      return {
        foreground: fixed.foreground,
      };
    }

    return {};
  }

  static checkBatch(
    pairs: ColorPair[],
    textSize: TextSize = 'normal'
  ): Map<string, ContrastResult> {
    const results = new Map<string, ContrastResult>();

    pairs.forEach((pair) => {
      const label = pair.label || `${pair.foreground}-${pair.background}`;
      results.set(label, this.checkContrast(pair.foreground, pair.background, textSize));
    });

    return results;
  }

  static generateAccessiblePalette(
    baseColor: string,
    backgroundColor: string,
    count = 5
  ): string[] {
    const palette: string[] = [];
    const baseRgb = hexToRgb(baseColor);
    const safeBackground = toSafeHexColor(backgroundColor);
    const step = 255 / (count + 1);

    for (let i = 1; i <= count; i += 1) {
      const factor = (i * step) / 255;
      const candidate = rgbToHex({
        r: baseRgb.r + (255 - baseRgb.r) * factor,
        g: baseRgb.g + (255 - baseRgb.g) * factor,
        b: baseRgb.b + (255 - baseRgb.b) * factor,
      });

      if (this.getContrastRatio(candidate, safeBackground) >= 4.5) {
        palette.push(candidate);
      }
    }

    return palette;
  }

  static simulateColorBlindness(
    color: string,
    type: 'protanopia' | 'deuteranopia' | 'tritanopia'
  ): string {
    const rgb = hexToRgb(color);
    let { r, g, b } = rgb;

    switch (type) {
      case 'protanopia':
        r = 0.567 * r + 0.433 * g;
        g = 0.558 * r + 0.442 * g;
        b = 0.242 * g + 0.758 * b;
        break;
      case 'deuteranopia':
        r = 0.625 * r + 0.375 * g;
        g = 0.7 * r + 0.3 * g;
        b = 0.3 * g + 0.7 * b;
        break;
      case 'tritanopia':
        r = 0.95 * r + 0.05 * g;
        g = 0.433 * g + 0.567 * b;
        b = 0.475 * g + 0.525 * b;
        break;
    }

    return rgbToHex({
      r: Math.min(255, Math.max(0, r)),
      g: Math.min(255, Math.max(0, g)),
      b: Math.min(255, Math.max(0, b)),
    });
  }
}

export const checkContrast = (foreground: string, background: string, textSize?: TextSize) =>
  ColorContrastChecker.checkContrast(foreground, background, textSize);

export const getContrastRatio = (foreground: string, background: string) =>
  ColorContrastChecker.getContrastRatio(foreground, background);

export const meetsWCAG = (ratio: number, level?: WCAGLevel, textSize?: TextSize) =>
  ColorContrastChecker.meetsWCAG(ratio, level, textSize);

export const findBetterColors = (foreground: string, background: string, textSize?: TextSize) =>
  ColorContrastChecker.findBetterColors(foreground, background, textSize);

export default ColorContrastChecker;
