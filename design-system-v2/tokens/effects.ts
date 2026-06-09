/**
 * Design System V2 - Visual Effects Tokens
 *
 * Blur intensities, saturation, brightness, and compositing constants for
 * glassmorphism and effect-heavy surfaces.
 *
 * @version 3.1.0
 * @updated 2026-03-07
 */

import { rgbChannels } from './palette';

type RGBChannels = readonly [number, number, number];

function alpha(channels: RGBChannels, opacity: number): string {
  const [r, g, b] = channels;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const blurIntensity = {
  none: 0,
  xs: 4,
  sm: 10,
  md: 20,
  lg: 40,
  xl: 60,
  '2xl': 80,
} as const;

export type BlurIntensityKey = keyof typeof blurIntensity;

export const semanticBlur = {
  glassLight: blurIntensity.md,
  glassDark: blurIntensity.lg,
  sheetBackdrop: blurIntensity.xl,
  popover: blurIntensity.md,
  navBar: blurIntensity.lg,
  imageOverlay: blurIntensity.sm,
} as const;

export const saturation = {
  desaturated: 0,
  muted: 0.5,
  normal: 1,
  vivid: 1.2,
  vibrant: 1.4,
} as const;

export type SaturationLevel = keyof typeof saturation;

export const brightness = {
  darkest: 0.6,
  darker: 0.8,
  normal: 1,
  lighter: 1.1,
  lightest: 1.2,
} as const;

export type BrightnessLevel = keyof typeof brightness;

export const glassTints = {
  light: alpha(rgbChannels.white, 0.72),
  dark: alpha(rgbChannels.ocean950, 0.72),
  neutral: alpha(rgbChannels.white, 0.5),
  cyan: alpha(rgbChannels.cyan, 0.12),
  coral: alpha(rgbChannels.coral, 0.1),
} as const;

export type GlassTintName = keyof typeof glassTints;

export default {
  blurIntensity,
  semanticBlur,
  saturation,
  brightness,
  glassTints,
};
