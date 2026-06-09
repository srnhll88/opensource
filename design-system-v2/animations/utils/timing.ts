/**
 * @fileoverview Animation Timing Utilities
 * @module animations/utils/timing
 *
 * Provides timing functions, easing curves, and duration helpers
 * for consistent animations across the design system.
 *
 * @example
 * ```tsx
 * import { easings, durations, delays } from './timing';
 *
 * Animated.timing(value, {
 *   toValue: 1,
 *   duration: durations.normal,
 *   easing: easings.easeInOut,
 * });
 * ```
 */

import { Easing } from 'react-native-reanimated';

/**
 * Standard duration presets (in milliseconds)
 */
export const durations = {
  instant: 0,
  fast: 200,
  normal: 300,
  slow: 500,
  verySlow: 800,
  extraSlow: 1000,

  // Specific use cases
  fadeIn: 250,
  fadeOut: 200,
  slideIn: 350,
  slideOut: 300,
  scale: 200,
  rotate: 400,
  bounce: 600,

  // Micro-interactions
  ripple: 600,
  press: 150,
  hover: 200,

  // Page transitions
  pageEnter: 400,
  pageExit: 350,
  modalOpen: 300,
  modalClose: 250,
} as const;

/**
 * Standard delay presets (in milliseconds)
 */
export const delays = {
  none: 0,
  short: 100,
  medium: 200,
  long: 400,
  veryLong: 600,

  // Stagger delays for lists
  stagger: (index: number, baseDelay: number = 50) => index * baseDelay,
  staggerReverse: (index: number, total: number, baseDelay: number = 50) =>
    (total - index) * baseDelay,
} as const;

/**
 * Easing functions using Reanimated's Easing
 */
export const easings = {
  // Basic easings
  linear: Easing.linear,
  ease: Easing.ease,

  // Ease in variants
  easeIn: Easing.in(Easing.ease),
  easeInQuad: Easing.in(Easing.quad),
  easeInCubic: Easing.in(Easing.cubic),
  easeInQuart: Easing.in(Easing.poly(4)),
  easeInQuint: Easing.in(Easing.poly(5)),
  easeInSine: Easing.in(Easing.sin),
  easeInExpo: Easing.in(Easing.exp),
  easeInCirc: Easing.in(Easing.circle),
  easeInBack: Easing.in(Easing.back(1.7)),

  // Ease out variants
  easeOut: Easing.out(Easing.ease),
  easeOutQuad: Easing.out(Easing.quad),
  easeOutCubic: Easing.out(Easing.cubic),
  easeOutQuart: Easing.out(Easing.poly(4)),
  easeOutQuint: Easing.out(Easing.poly(5)),
  easeOutSine: Easing.out(Easing.sin),
  easeOutExpo: Easing.out(Easing.exp),
  easeOutCirc: Easing.out(Easing.circle),
  easeOutBack: Easing.out(Easing.back(1.7)),

  // Ease in-out variants
  easeInOut: Easing.inOut(Easing.ease),
  easeInOutQuad: Easing.inOut(Easing.quad),
  easeInOutCubic: Easing.inOut(Easing.cubic),
  easeInOutQuart: Easing.inOut(Easing.poly(4)),
  easeInOutQuint: Easing.inOut(Easing.poly(5)),
  easeInOutSine: Easing.inOut(Easing.sin),
  easeInOutExpo: Easing.inOut(Easing.exp),
  easeInOutCirc: Easing.inOut(Easing.circle),
  easeInOutBack: Easing.inOut(Easing.back(1.7)),

  // Special easings
  bounce: Easing.bounce,
  elastic: Easing.elastic(1),

  // Custom bezier curves
  materialStandard: Easing.bezier(0.4, 0.0, 0.2, 1),
  materialDecelerate: Easing.bezier(0.0, 0.0, 0.2, 1),
  materialAccelerate: Easing.bezier(0.4, 0.0, 1.0, 1),
  ios: Easing.bezier(0.42, 0, 0.58, 1),
  smooth: Easing.bezier(0.25, 0.1, 0.25, 1),
} as const;

/**
 * Custom timing curves for specific animations
 */
export const customCurves = {
  spring: {
    gentle: Easing.bezier(0.175, 0.885, 0.32, 1.275),
    bouncy: Easing.bezier(0.68, -0.55, 0.265, 1.55),
    elastic: Easing.bezier(0.175, 0.885, 0.32, 1.75),
  },
  entrance: {
    energetic: Easing.bezier(0.68, -0.55, 0.265, 1.55),
    smooth: Easing.bezier(0.25, 0.46, 0.45, 0.94),
    sharp: Easing.bezier(0.4, 0, 0.6, 1),
  },
  exit: {
    accelerate: Easing.bezier(0.4, 0, 1, 1),
    smooth: Easing.bezier(0.25, 0.46, 0.45, 0.94),
    sharp: Easing.bezier(0.4, 0, 0.6, 1),
  },
} as const;

/**
 * Calculate staggered delays for list animations
 */
export const calculateStagger = (
  index: number,
  total: number,
  options: {
    baseDelay?: number;
    maxDelay?: number;
    reverse?: boolean;
    easing?: (t: number) => number;
  } = {}
): number => {
  const { baseDelay = 50, maxDelay = 1000, reverse = false, easing = (t) => t } = options;

  const position = reverse ? total - index - 1 : index;
  const progress = total > 1 ? position / (total - 1) : 0;
  const easedProgress = easing(progress);
  const delay = easedProgress * Math.min(baseDelay * total, maxDelay);

  return Math.round(delay);
};

/**
 * Duration calculator based on distance
 */
export const calculateDuration = (
  distance: number,
  speed: number = 1,
  min: number = 200,
  max: number = 1000
): number => {
  const baseDuration = distance / speed;
  return Math.min(Math.max(baseDuration, min), max);
};

/**
 * Frame-based timing helpers
 */
export const frames = {
  toMs: (frames: number, fps: number = 60) => (frames / fps) * 1000,
  fromMs: (ms: number, fps: number = 60) => (ms / 1000) * fps,
};

/**
 * Sequence timing helper
 */
export const sequence = (animations: Array<{ duration: number; delay?: number }>): number => {
  return animations.reduce((total, anim) => {
    return total + anim.duration + (anim.delay || 0);
  }, 0);
};

/**
 * Parallel timing helper
 */
export const parallel = (animations: Array<{ duration: number; delay?: number }>): number => {
  return Math.max(...animations.map((anim) => anim.duration + (anim.delay || 0)));
};

/**
 * Loop duration calculator
 */
export const loop = (duration: number, iterations: number, delay: number = 0): number => {
  return (duration + delay) * iterations;
};

/**
 * Export all utilities
 */
export default {
  durations,
  delays,
  easings,
  customCurves,
  calculateStagger,
  calculateDuration,
  frames,
  sequence,
  parallel,
  loop,
};
