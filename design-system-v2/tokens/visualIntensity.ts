/**
 * Design System V2 - Visual Intensity Tokens
 *
 * Optional visual-energy profiles for consumers that want to modulate color,
 * depth, blur, and motion without swapping the base theme.
 *
 * @version 2.0.0
 * @updated 2026-03-07
 */

import { MotionScale, type MotionScaleValue } from './motionSensitivity';

export const visualIntensityModes = ['calm', 'standard', 'expressive'] as const;
export type VisualIntensity = (typeof visualIntensityModes)[number];

export interface VisualIntensityProfile {
  label: string;
  description: string;
  chromaMultiplier: number;
  shadowIntensity: number;
  gradientStrength: number;
  blurIntensity: number;
  borderIntensity: number;
  motionScale: MotionScaleValue;
  glowEnabled: boolean;
  depthEnabled: boolean;
  typographyWeightOffset: number;
}

export const visualIntensityProfiles: Record<VisualIntensity, VisualIntensityProfile> = {
  calm: {
    label: 'Calm',
    description: 'Low visual stimulation for reading, focus, and accessibility-first screens.',
    chromaMultiplier: 0.45,
    shadowIntensity: 0.4,
    gradientStrength: 0,
    blurIntensity: 0.3,
    borderIntensity: 1.3,
    motionScale: MotionScale.MINIMAL,
    glowEnabled: false,
    depthEnabled: false,
    typographyWeightOffset: 0,
  },
  standard: {
    label: 'Standard',
    description: 'Balanced default visual energy for everyday product use.',
    chromaMultiplier: 1,
    shadowIntensity: 1,
    gradientStrength: 1,
    blurIntensity: 1,
    borderIntensity: 1,
    motionScale: MotionScale.NORMAL,
    glowEnabled: true,
    depthEnabled: true,
    typographyWeightOffset: 0,
  },
  expressive: {
    label: 'Expressive',
    description: 'High-energy presentation for onboarding, celebration, and game-like flows.',
    chromaMultiplier: 1.45,
    shadowIntensity: 1.6,
    gradientStrength: 1.5,
    blurIntensity: 1.4,
    borderIntensity: 0.7,
    motionScale: MotionScale.EXPRESSIVE,
    glowEnabled: true,
    depthEnabled: true,
    typographyWeightOffset: 0,
  },
};

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

export function scaleShadowOpacity(
  baseShadowOpacity: number,
  profile: VisualIntensityProfile
): number {
  return clampUnit(baseShadowOpacity * profile.shadowIntensity);
}

export function resolveGradient(
  gradientColors: readonly string[],
  flatColor: string,
  profile: VisualIntensityProfile
): readonly string[] | readonly [string] {
  return profile.gradientStrength <= 0 ? [flatColor] : gradientColors;
}

export function scaleBorderOpacity(
  baseBorderOpacity: number,
  profile: VisualIntensityProfile
): number {
  return clampUnit(baseBorderOpacity * profile.borderIntensity);
}

export function scaleBlurIntensity(baseBlur: number, profile: VisualIntensityProfile): number {
  return Math.max(0, Math.round(baseBlur * profile.blurIntensity));
}

export function shouldRenderGlow(profile: VisualIntensityProfile): boolean {
  return profile.glowEnabled;
}

export function shouldRenderDepth(profile: VisualIntensityProfile): boolean {
  return profile.depthEnabled;
}

export function getIntensityProfile(
  intensity: VisualIntensity = 'standard'
): VisualIntensityProfile {
  return visualIntensityProfiles[intensity] ?? visualIntensityProfiles.standard;
}

export const contextIntensityDefaults = {
  default: 'standard',
  reading: 'calm',
  focus: 'calm',
  settings: 'calm',
  game: 'expressive',
  onboarding: 'expressive',
  celebration: 'expressive',
  loading: 'standard',
  error: 'standard',
} as const satisfies Record<string, VisualIntensity>;

export type VisualContextName = keyof typeof contextIntensityDefaults;
export type VisualIntensityProfileName = keyof typeof visualIntensityProfiles;

export function getContextIntensity(context: VisualContextName = 'default'): VisualIntensity {
  return contextIntensityDefaults[context] ?? contextIntensityDefaults.default;
}

export default {
  visualIntensityModes,
  visualIntensityProfiles,
  getIntensityProfile,
  getContextIntensity,
  contextIntensityDefaults,
  scaleShadowOpacity,
  resolveGradient,
  scaleBorderOpacity,
  scaleBlurIntensity,
  shouldRenderGlow,
  shouldRenderDepth,
};
