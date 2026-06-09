/**
 * Shared color math primitives for design-system utils.
 *
 * This file is intentionally low-level so color-related utilities can reuse
 * the same parsing, normalization, luminance, and mixing logic without
 * drifting apart.
 */

import { baseColors } from '../tokens/palette';

export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface HSLColor {
  h: number;
  s: number;
  l: number;
}

export type ReadableTextColor = typeof baseColors.white | typeof baseColors.black;

const HEX_3 = /^#?([A-F\d]{3})$/i;
const HEX_6 = /^#?([A-F\d]{6})$/i;
const HEX_8 = /^#?([A-F\d]{8})$/i;

export const clampNumber = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function normalizeHexColor(color: string): string | null {
  const input = color.trim();

  if (!input) {
    return null;
  }

  const hex3 = input.match(HEX_3);
  if (hex3?.[1]) {
    return `#${hex3[1]
      .split('')
      .map((part) => `${part}${part}`)
      .join('')
      .toUpperCase()}`;
  }

  const hex6 = input.match(HEX_6);
  if (hex6?.[1]) {
    return `#${hex6[1].toUpperCase()}`;
  }

  const hex8 = input.match(HEX_8);
  if (hex8?.[1]) {
    return `#${hex8[1].slice(0, 6).toUpperCase()}`;
  }

  return null;
}

export function toSafeHexColor(color: string, fallback = baseColors.black): string {
  return normalizeHexColor(color) || fallback;
}

export function hexToRgb(color: string): RGBColor {
  const normalized = toSafeHexColor(color);
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RGBColor): string {
  const toHex = (channel: number) =>
    clampNumber(Math.round(channel), 0, 255).toString(16).padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function hexToHsl(color: string): HSLColor {
  const { r, g, b } = hexToRgb(color);
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const lightness = (max + min) / 2;
  const delta = max - min;

  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

    switch (max) {
      case rNorm:
        hue = ((gNorm - bNorm) / delta + (gNorm < bNorm ? 6 : 0)) / 6;
        break;
      case gNorm:
        hue = ((bNorm - rNorm) / delta + 2) / 6;
        break;
      case bNorm:
        hue = ((rNorm - gNorm) / delta + 4) / 6;
        break;
    }
  }

  return {
    h: Math.round(hue * 360),
    s: Math.round(saturation * 100),
    l: Math.round(lightness * 100),
  };
}

export function hslToHex(hsl: HSLColor): string {
  const hue = ((hsl.h % 360) + 360) % 360;
  const saturation = clampNumber(hsl.s, 0, 100) / 100;
  const lightness = clampNumber(hsl.l, 0, 100) / 100;

  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const secondary = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match = lightness - chroma / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = chroma;
    g = secondary;
  } else if (hue < 120) {
    r = secondary;
    g = chroma;
  } else if (hue < 180) {
    g = chroma;
    b = secondary;
  } else if (hue < 240) {
    g = secondary;
    b = chroma;
  } else if (hue < 300) {
    r = secondary;
    b = chroma;
  } else {
    r = chroma;
    b = secondary;
  }

  return rgbToHex({
    r: (r + match) * 255,
    g: (g + match) * 255,
    b: (b + match) * 255,
  });
}

function toLinearChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(color: string): number {
  const { r, g, b } = hexToRgb(color);

  return 0.2126 * toLinearChannel(r) + 0.7152 * toLinearChannel(g) + 0.0722 * toLinearChannel(b);
}

export function getReadableTextColor(
  backgroundColor: string,
  lightColor: string = baseColors.white,
  darkColor: string = baseColors.black
): string {
  const backgroundLuminance = getRelativeLuminance(backgroundColor);
  const darkContrast =
    (Math.max(backgroundLuminance, getRelativeLuminance(darkColor)) + 0.05) /
    (Math.min(backgroundLuminance, getRelativeLuminance(darkColor)) + 0.05);
  const lightContrast =
    (Math.max(backgroundLuminance, getRelativeLuminance(lightColor)) + 0.05) /
    (Math.min(backgroundLuminance, getRelativeLuminance(lightColor)) + 0.05);

  return lightContrast >= darkContrast ? lightColor : darkColor;
}

export function mixHexColors(colorA: string, colorB: string, factor: number): string {
  const from = hexToRgb(colorA);
  const to = hexToRgb(colorB);
  const amount = clampNumber(factor, 0, 1);

  return rgbToHex({
    r: from.r + (to.r - from.r) * amount,
    g: from.g + (to.g - from.g) * amount,
    b: from.b + (to.b - from.b) * amount,
  });
}
