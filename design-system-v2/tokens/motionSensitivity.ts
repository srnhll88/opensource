/**
 * Design System V2 — Adaptive Motion Sensitivity Layer
 *
 * The problem most apps ignore:
 * ─────────────────────────────
 * 1. ~35% of people worldwide experience motion sickness from UI animations.
 * 2. Low-end devices stutter on complex springs, breaking the "premium" feel.
 * 3. Context matters: gaming deserves expressive motion; reading deserves stillness.
 *
 * This module provides a single `motionScale` multiplier (0–1.5) that
 * scales ALL durations, spring stiffness, and enables/disables scale
 * transforms system-wide. One setting, consistent everywhere.
 *
 * Architecture:
 * ─────────────
 * - `MotionScale`: enum-style constants (0 = off, 0.5 = reduced, 1 = normal, 1.5 = expressive)
 * - `getScaledDuration(base, motionScale)`: scales a duration value
 * - `getScaledSpring(config, motionScale)`: adjusts spring stiffness/damping
 * - `shouldAnimate(motionScale)`: boolean guard for skip-animation cases
 * - `createAdaptiveAnimation(preset, motionScale)`: produces ready-to-use
 *   withSpring/withTiming config
 *
 * Usage:
 * ─────
 * const scale = useMotionScale(); // from a context/store
 * const duration = getScaledDuration(durations.normal, scale);
 * const spring = getScaledSpring(springConfigs.snappy, scale);
 *
 * @version 1.0.0
 * @updated 2026-03-05
 */

import { maxStaggerDelay, springConfigs, staggerDelays } from './animations';

// ============================================================================
// MOTION SCALE CONSTANTS
// ============================================================================

/**
 * Canonical motion intensity levels.
 * Store/persist this value per user preference.
 */
export const MotionScale = {
  /** All animations disabled — instant state changes only */
  OFF: 0 as const,
  /** Greatly reduced motion — only critical feedback */
  REDUCED: 0.4 as const,
  /** Slightly damped — subtle transitions, no scale/slide */
  MINIMAL: 0.65 as const,
  /** Default — full design-system motion */
  NORMAL: 1 as const,
  /** Slightly boosted — more bounce, longer hold */
  DYNAMIC: 1.2 as const,
  /** Highly expressive — for gaming, onboarding, celebrations */
  EXPRESSIVE: 1.5 as const,
} as const;

export type MotionScaleValue = (typeof MotionScale)[keyof typeof MotionScale];

// ============================================================================
// MOTION PROFILE DESCRIPTIONS
// ============================================================================

export interface MotionProfile {
  scale: MotionScaleValue;
  label: string;
  description: string;
  /** Whether scale transforms (bounce, pop) are allowed */
  allowScale: boolean;
  /** Whether slide/translate transitions are allowed */
  allowSlide: boolean;
  /** Whether shared element transitions are allowed */
  allowShared: boolean;
  /** Maximum stagger delay before clamping */
  maxStaggerMs: number;
}

const motionProfileMap = {
  off: {
    scale: MotionScale.OFF,
    label: 'Off',
    description: 'No animations. Instant state changes.',
    allowScale: false,
    allowSlide: false,
    allowShared: false,
    maxStaggerMs: 0,
  },
  reduced: {
    scale: MotionScale.REDUCED,
    label: 'Reduced',
    description: 'Essential feedback only. No decorative motion.',
    allowScale: false,
    allowSlide: false,
    allowShared: false,
    maxStaggerMs: 0,
  },
  minimal: {
    scale: MotionScale.MINIMAL,
    label: 'Minimal',
    description: 'Simple fades, no bouncing or sliding.',
    allowScale: false,
    allowSlide: true,
    allowShared: false,
    maxStaggerMs: staggerDelays.slow,
  },
  normal: {
    scale: MotionScale.NORMAL,
    label: 'Standard',
    description: 'Full design system motion.',
    allowScale: true,
    allowSlide: true,
    allowShared: true,
    maxStaggerMs: maxStaggerDelay,
  },
  dynamic: {
    scale: MotionScale.DYNAMIC,
    label: 'Dynamic',
    description: 'Slightly more bounce and expressiveness.',
    allowScale: true,
    allowSlide: true,
    allowShared: true,
    maxStaggerMs: maxStaggerDelay + staggerDelays.fast,
  },
  expressive: {
    scale: MotionScale.EXPRESSIVE,
    label: 'Expressive',
    description: 'Full theatrical motion for special moments.',
    allowScale: true,
    allowSlide: true,
    allowShared: true,
    maxStaggerMs: maxStaggerDelay + staggerDelays.slowest * 2,
  },
} as const;

export const motionProfiles: Record<keyof typeof motionProfileMap, MotionProfile> =
  motionProfileMap;

export type MotionProfileName = keyof typeof motionProfileMap;

// ============================================================================
// DURATION SCALING
// ============================================================================

/**
 * Scale a base duration by the current motion scale.
 * - MotionScale.OFF → returns 0 (instant)
 * - MotionScale.REDUCED → returns baseDuration × 0.4
 * - MotionScale.NORMAL → returns baseDuration unchanged
 * - MotionScale.EXPRESSIVE → returns baseDuration × 1.5
 *
 * @param baseDuration Duration in ms from durations token
 * @param scale Current MotionScaleValue
 * @param minMs Minimum duration even at OFF (for critical feedback, default 0)
 */
export function getScaledDuration(
  baseDuration: number,
  scale: MotionScaleValue,
  minMs: number = 0
): number {
  if (scale === MotionScale.OFF) return minMs;
  return Math.max(minMs, Math.round(baseDuration * scale));
}

// ============================================================================
// SPRING SCALING
// ============================================================================

export interface SpringConfig {
  damping: number;
  stiffness: number;
  mass?: number;
  velocity?: number;
}

/**
 * Scale a spring config by the current motion scale.
 *
 * At EXPRESSIVE: lower damping (more bounce) + lower stiffness (slower)
 * At REDUCED:    higher damping (no bounce) + higher stiffness (snappier, faster)
 * At OFF:        extreme stiffness = instant snap
 */
export function getScaledSpring(config: SpringConfig, scale: MotionScaleValue): SpringConfig {
  if (scale === MotionScale.OFF) {
    return { damping: 1000, stiffness: 9999, mass: 1 };
  }

  // Below NORMAL: tighten the spring (less bounce, higher stiffness)
  // Above NORMAL: loosen the spring (more bounce, lower stiffness)
  const stiffnessScale =
    scale <= MotionScale.NORMAL
      ? 1 + (MotionScale.NORMAL - scale) * 0.8
      : 1 - (scale - MotionScale.NORMAL) * 0.25;

  const dampingScale =
    scale <= MotionScale.NORMAL
      ? 1 + (MotionScale.NORMAL - scale) * 0.6
      : 1 - (scale - MotionScale.NORMAL) * 0.2;

  return {
    ...config,
    stiffness: Math.round(config.stiffness * stiffnessScale),
    damping: Math.round(config.damping * dampingScale),
  };
}

// ============================================================================
// GUARDS
// ============================================================================

/** Returns true if any motion should be shown */
export function shouldAnimate(scale: MotionScaleValue): boolean {
  return scale > MotionScale.OFF;
}

/** Returns true if scale/bounce transforms should be used */
export function shouldUseScale(scale: MotionScaleValue): boolean {
  return scale >= MotionScale.NORMAL;
}

/** Returns true if slide/translate transitions are appropriate */
export function shouldUseSlide(scale: MotionScaleValue): boolean {
  return scale >= MotionScale.MINIMAL;
}

/** Returns true if complex shared-element transitions are appropriate */
export function shouldUseSharedTransition(scale: MotionScaleValue): boolean {
  return scale >= MotionScale.NORMAL;
}

// ============================================================================
// ADAPTIVE TIMING CONFIGS (ready for withTiming / withSpring)
// ============================================================================

/**
 * Get a timing config adapted to the current motion scale.
 * The `easing` field is omitted — pass your easing separately.
 */
export function getAdaptiveTiming(
  baseDuration: number,
  scale: MotionScaleValue
): { duration: number } {
  return { duration: getScaledDuration(baseDuration, scale) };
}

/**
 * Get a spring config adapted to the current motion scale.
 */
export function getAdaptiveSpring(
  presetKey: keyof typeof springConfigs,
  scale: MotionScaleValue
): SpringConfig {
  const base = springConfigs[presetKey] as SpringConfig;
  return getScaledSpring(base, scale);
}

export function getMotionProfile(profileKey: MotionProfileName = 'normal'): MotionProfile {
  return motionProfiles[profileKey];
}

// ============================================================================
// STAGGER SCALING
// ============================================================================

/**
 * Get a stagger delay scaled by the current motion scale.
 * Also respects the profile's maxStaggerMs cap.
 */
export function getAdaptiveStaggerDelay(
  index: number,
  baseDelayPerItem: number,
  scale: MotionScaleValue,
  profileKey: MotionProfileName = 'normal'
): number {
  if (scale <= MotionScale.OFF) return 0;
  const profile = getMotionProfile(profileKey);
  const scaledDelay = Math.round(baseDelayPerItem * scale * index);
  return Math.min(scaledDelay, profile.maxStaggerMs);
}

export default {
  MotionScale,
  motionProfiles,
  getScaledDuration,
  getScaledSpring,
  getAdaptiveTiming,
  getAdaptiveSpring,
  getMotionProfile,
  getAdaptiveStaggerDelay,
  shouldAnimate,
  shouldUseScale,
  shouldUseSlide,
  shouldUseSharedTransition,
};
