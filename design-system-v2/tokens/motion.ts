/**
 * Design System V2 - Motion Tokens
 *
 * Unified motion/transition system defining how elements enter, exit,
 * and transition between states. Built on top of `animations.ts` tokens
 * with semantic intent.
 *
 * Design Philosophy:
 * - Motion should feel natural and purposeful
 * - Entrances are slightly slower than exits (users expect exits to be snappy)
 * - Shared transitions maintain spatial continuity
 * - Respect reduced motion preferences
 *
 * @version 2.0.0 — Imports from animations.ts (single source of truth)
 * @updated 2026-03-07
 */

import { durations, easings, maxStaggerDelay, staggerDelays } from './animations';

// ============================================================================
// FEATURE 5: TEMPORAL CHOREOGRAPHY GRID
// ============================================================================

/**
 * A shared rhythmic grid for all animations.
 * When multiple elements animate, snapping their timings to this grid
 * makes the interface feel "composed" like music.
 *
 * Design Philosophy:
 * - Every duration and stagger is a multiple of the base TEMPO.
 * - Sub-frame precision (12ms @ 60fps, 8ms @ 120fps).
 */
export const choreographyGrid = {
  /** Base rhythmic unit (12ms approx 0.7 frames @ 60Hz) */
  tempo: 12,

  /** Common rhythmic multiples */
  eighth: 12,
  quarter: 24,
  half: 48,
  whole: 96,

  /** Composition helpers */
  stagger: {
    tight: 12, // 1 tempo unit
    normal: 24, // 2 tempo units
    relaxed: 48, // 4 tempo units
  },
} as const;

/**
 * Snap any duration to the nearest choreography grid unit.
 */
export function snapToGrid(ms: number): number {
  return Math.round(ms / choreographyGrid.tempo) * choreographyGrid.tempo;
}

// ============================================================================
// MOTION INTENT
// ============================================================================

export type MotionIntent =
  | 'enter'
  | 'exit'
  | 'move'
  | 'expand'
  | 'collapse'
  | 'fade'
  | 'emphasize'
  | 'dismiss';

// ============================================================================
// ENTER TRANSITIONS
// ============================================================================

export const enterTransitions = {
  /** Fade in - simplest entrance */
  fadeIn: {
    from: { opacity: 0 },
    to: { opacity: 1 },
    duration: snapToGrid(250),
    easing: easings.easeOutCubic,
  },
  /** Slide up from bottom - sheets, modals */
  slideUp: {
    from: { opacity: 0, translateY: 24 },
    to: { opacity: 1, translateY: 0 },
    duration: snapToGrid(350),
    easing: easings.easeOutCubic,
  },
  /** Slide down from top - notifications, banners */
  slideDown: {
    from: { opacity: 0, translateY: -24 },
    to: { opacity: 1, translateY: 0 },
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  /** Slide in from right - navigation push */
  slideRight: {
    from: { opacity: 0, translateX: 40 },
    to: { opacity: 1, translateX: 0 },
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  /** Slide in from left - navigation back */
  slideLeft: {
    from: { opacity: 0, translateX: -40 },
    to: { opacity: 1, translateX: 0 },
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  /** Scale up - FAB, tooltips, popovers */
  scaleUp: {
    from: { opacity: 0, scale: 0.85 },
    to: { opacity: 1, scale: 1 },
    duration: durations.fast,
    easing: easings.easeOutBack,
  },
  /** Scale down - dropdown menus */
  scaleDown: {
    from: { opacity: 0, scale: 1.05 },
    to: { opacity: 1, scale: 1 },
    duration: durations.fast,
    easing: easings.easeOutCubic,
  },
  /** Expand - accordions, collapsibles */
  expand: {
    // Components must measure layout themselves; the token only defines a
    // RN-safe perceptual transition.
    from: { opacity: 0, scale: 0.98, translateY: -4 },
    to: { opacity: 1, scale: 1, translateY: 0 },
    duration: durations.normal,
    easing: easings.easeInOutCubic,
  },
  /** Pop in - badges, notifications */
  pop: {
    from: { opacity: 0, scale: 0.5 },
    to: { opacity: 1, scale: 1 },
    duration: snapToGrid(250),
    easing: easings.easeOutBack,
  },
} as const;

// ============================================================================
// EXIT TRANSITIONS
// ============================================================================

export const exitTransitions = {
  /** Fade out */
  fadeOut: {
    from: { opacity: 1 },
    to: { opacity: 0 },
    duration: durations.fast,
    easing: easings.easeInCubic,
  },
  /** Slide down and out - sheets, modals */
  slideDown: {
    from: { opacity: 1, translateY: 0 },
    to: { opacity: 0, translateY: 24 },
    duration: snapToGrid(250),
    easing: easings.easeInCubic,
  },
  /** Slide up and out - notifications */
  slideUp: {
    from: { opacity: 1, translateY: 0 },
    to: { opacity: 0, translateY: -24 },
    duration: snapToGrid(250),
    easing: easings.easeInCubic,
  },
  /** Slide out right - navigation push (old screen) */
  slideRight: {
    from: { opacity: 1, translateX: 0 },
    to: { opacity: 0, translateX: 40 },
    duration: snapToGrid(250),
    easing: easings.easeInCubic,
  },
  /** Slide out left - navigation back (old screen) */
  slideLeft: {
    from: { opacity: 1, translateX: 0 },
    to: { opacity: 0, translateX: -40 },
    duration: snapToGrid(250),
    easing: easings.easeInCubic,
  },
  /** Scale down and out - popovers, tooltips */
  scaleDown: {
    from: { opacity: 1, scale: 1 },
    to: { opacity: 0, scale: 0.85 },
    duration: durations.quick,
    easing: easings.easeInCubic,
  },
  /** Collapse - accordions, collapsibles */
  collapse: {
    from: { opacity: 1, scale: 1, translateY: 0 },
    to: { opacity: 0, scale: 0.98, translateY: -4 },
    duration: snapToGrid(250),
    easing: easings.easeInOutCubic,
  },
  /** Shrink out - dismissing items */
  shrink: {
    from: { opacity: 1, scale: 1 },
    to: { opacity: 0, scale: 0.5 },
    duration: durations.fast,
    easing: easings.easeInCubic,
  },
} as const;

// ============================================================================
// STATE TRANSITIONS
// ============================================================================

export const stateTransitions = {
  /** Hover/press state */
  press: {
    duration: durations.fastest,
    easing: easings.easeOutCubic,
    scale: 0.97,
  },
  /** Active/selected state */
  activate: {
    duration: durations.quick,
    easing: easings.easeOutCubic,
  },
  /** Focus ring appearance */
  focus: {
    duration: durations.quick,
    easing: easings.easeOutCubic,
  },
  /** Disabled state */
  disable: {
    duration: durations.fast,
    easing: easings.easeOutCubic,
    opacity: 0.5,
  },
  /** Color change (theme switch, status change) */
  colorChange: {
    duration: durations.normal,
    easing: easings.easeInOutCubic,
  },
  /** Layout shift (reorder, resize) */
  layoutShift: {
    duration: snapToGrid(350),
    easing: easings.easeInOutCubic,
  },
} as const;

// ============================================================================
// SHARED ELEMENT TRANSITIONS
// ============================================================================

export const sharedTransitions = {
  /** Card to detail page */
  cardToDetail: {
    duration: durations.moderate,
    easing: easings.easeInOutCubic,
  },
  /** List item to detail */
  listToDetail: {
    duration: snapToGrid(350),
    easing: easings.easeInOutCubic,
  },
  /** Thumbnail to full image */
  thumbnailToFull: {
    duration: snapToGrid(450),
    easing: easings.easeInOutCubic,
  },
  /** Icon morph (e.g., play -> pause) */
  iconMorph: {
    duration: durations.fast,
    easing: easings.easeOutCubic,
  },
} as const;

// ============================================================================
// MICRO-INTERACTION MOTIONS
// ============================================================================

export const microMotions = {
  /** Toggle switch */
  toggle: {
    duration: durations.fast,
    easing: easings.easeOutCubic,
  },
  /** Checkbox check mark */
  check: {
    duration: snapToGrid(250),
    easing: easings.easeOutBack,
  },
  /** Ripple effect */
  ripple: {
    duration: durations.moderate,
    easing: easings.easeOutCubic,
  },
  /** Swipe dismiss */
  swipeDismiss: {
    duration: durations.fast,
    easing: easings.easeInCubic,
  },
  /** Pull to refresh - overscroll bounce */
  pullBounce: {
    duration: durations.normal,
    easing: easings.easeOutBack,
  },
  /** Counter increment/decrement */
  counterTick: {
    duration: durations.quick,
    easing: easings.easeOutCubic,
  },
  /** Skeleton shimmer cycle */
  shimmerCycle: {
    duration: durations.glow,
    easing: easings.easeInOut,
  },
  /** Tooltip appear */
  tooltipAppear: {
    duration: durations.quick,
    easing: easings.easeOutCubic,
    delay: durations.slow,
  },
} as const;

// ============================================================================
// REDUCED MOTION ALTERNATIVES
// ============================================================================

export const reducedMotionAlternatives = {
  /** Replace all slides/scales with simple fade */
  enter: {
    from: { opacity: 0 },
    to: { opacity: 1 },
    duration: durations.fast,
    easing: easings.easeOutCubic,
  },
  exit: {
    from: { opacity: 1 },
    to: { opacity: 0 },
    duration: durations.quick,
    easing: easings.easeInCubic,
  },
  /** Instant state changes */
  stateChange: {
    duration: 0,
  },
} as const;

// ============================================================================
// STAGGER PATTERNS
// ============================================================================

export const staggerPatterns = {
  /** List items appearing one by one */
  list: {
    delayPerItem: staggerDelays.fast,
    maxDelay: maxStaggerDelay,
    staggerFrom: 'first' as const,
  },
  /** Grid items appearing */
  grid: {
    delayPerItem: staggerDelays.fastest,
    maxDelay: snapToGrid(400),
    staggerFrom: 'first' as const,
  },
  /** Dashboard cards */
  dashboard: {
    delayPerItem: staggerDelays.slow,
    maxDelay: snapToGrid(600),
    staggerFrom: 'first' as const,
  },
  /** Reverse stagger (last first) */
  reverse: {
    delayPerItem: staggerDelays.fast,
    maxDelay: maxStaggerDelay,
    staggerFrom: 'last' as const,
  },
} as const;

// ============================================================================
// UTILITY: GET STAGGER DELAY
// ============================================================================

/**
 * Calculate stagger delay for an item at a given index
 */
export function getStaggerDelay(
  index: number,
  totalItems: number,
  pattern: keyof typeof staggerPatterns = 'list'
): number {
  const config = staggerPatterns[pattern];
  const effectiveIndex = config.staggerFrom === 'last' ? totalItems - 1 - index : index;
  return Math.min(effectiveIndex * config.delayPerItem, config.maxDelay);
}

export type EnterTransitionName = keyof typeof enterTransitions;
export type ExitTransitionName = keyof typeof exitTransitions;
export type StateTransitionName = keyof typeof stateTransitions;
export type SharedTransitionName = keyof typeof sharedTransitions;
export type MicroMotionName = keyof typeof microMotions;
export type ReducedMotionAlternativeName = keyof typeof reducedMotionAlternatives;
export type StaggerPatternName = keyof typeof staggerPatterns;

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  enterTransitions,
  exitTransitions,
  stateTransitions,
  sharedTransitions,
  microMotions,
  reducedMotionAlternatives,
  staggerPatterns,
  getStaggerDelay,
};
