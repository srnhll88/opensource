/**
 * Design System V2 - Premium Animation System
 *
 * A comprehensive animation system featuring:
 * - Natural motion curves (iOS & Material inspired)
 * - Modern spring configurations (Apple visionOS / iOS 17 style)
 * - Micro-interaction presets
 * - Gesture-linked animations
 * - Staggered & orchestrated animations
 * - Performance-optimized timing
 *
 * @version 7.0.0 - 2026 Oceanic Depths Edition
 * @updated 2026-03-05
 */

import { Easing as RNEasing } from 'react-native';

// ============================================================================
// DURATION TOKENS
// ============================================================================

/**
 * Duration values in milliseconds
 * Based on human perception research for optimal UX
 */
export const durations = {
  // Instant feedback (< 100ms feels instant)
  instant: 50,
  fastest: 100,

  // Quick interactions (100-200ms for micro-interactions)
  quick: 150,
  fast: 200,

  // Standard transitions (200-400ms for most UI)
  normal: 300,
  moderate: 400,

  // Emphasis & complex animations (400-800ms)
  slow: 500,
  slower: 600,
  slowest: 800,

  // Extended animations (for special effects)
  extended: 1000,
  long: 1200,
  extraLong: 1500,

  // Continuous/looping animations
  pulse: 1200,
  glow: 1500,
  breathe: 2000,
  wave: 2500,
  rotation: 60000, // Full rotation (1 minute)
} as const;

// ============================================================================
// EASING CURVES
// ============================================================================

/**
 * Standard easing curves
 */
export const easings = {
  // Linear
  linear: RNEasing.linear,

  // Standard curves
  ease: RNEasing.ease,
  easeIn: RNEasing.in(RNEasing.ease),
  easeOut: RNEasing.out(RNEasing.ease),
  easeInOut: RNEasing.inOut(RNEasing.ease),

  // Cubic curves (smoother)
  easeInCubic: RNEasing.bezier(0.32, 0, 0.67, 0),
  easeOutCubic: RNEasing.bezier(0.33, 1, 0.68, 1),
  easeInOutCubic: RNEasing.bezier(0.65, 0, 0.35, 1),

  // Quart curves (more dramatic)
  easeInQuart: RNEasing.bezier(0.5, 0, 0.75, 0),
  easeOutQuart: RNEasing.bezier(0.25, 1, 0.5, 1),
  easeInOutQuart: RNEasing.bezier(0.76, 0, 0.24, 1),

  // Expo curves (fastest acceleration)
  easeInExpo: RNEasing.bezier(0.7, 0, 0.84, 0),
  easeOutExpo: RNEasing.bezier(0.16, 1, 0.3, 1),
  easeInOutExpo: RNEasing.bezier(0.87, 0, 0.13, 1),

  // Back curves (overshoot)
  easeInBack: RNEasing.bezier(0.36, 0, 0.66, -0.56),
  easeOutBack: RNEasing.bezier(0.34, 1.56, 0.64, 1),
  easeInOutBack: RNEasing.bezier(0.68, -0.6, 0.32, 1.6),

  // Bounce
  bounce: RNEasing.bounce,

  // Special curves
  anticipate: RNEasing.bezier(0.36, 0, 0.66, -0.56), // Pull back before action
  overshoot: RNEasing.bezier(0.34, 1.56, 0.64, 1), // Go past then settle

  // Platform-specific recommended curves
  iosDefault: RNEasing.bezier(0.25, 0.1, 0.25, 1), // iOS default
  materialStandard: RNEasing.bezier(0.4, 0, 0.2, 1), // Material standard
  materialDecelerate: RNEasing.bezier(0, 0, 0.2, 1), // Material decelerate
  materialAccelerate: RNEasing.bezier(0.4, 0, 1, 1), // Material accelerate
} as const;

// ============================================================================
// SPRING CONFIGURATIONS (for react-native-reanimated)
// ============================================================================

/**
 * Spring physics configurations
 * damping: controls oscillation (lower = more bouncy)
 * stiffness: controls speed (higher = faster)
 * mass: controls momentum (higher = more inertia)
 */
export const springConfigs = {
  // ====== STANDARD SPRINGS  –  2026 iOS 17 / visionOS Style ======
  /** Gentle - Smooth, relaxed movement for decorative elements */
  gentle: { damping: 18, stiffness: 120, mass: 1 },
  /** Default - Balanced spring for general UI transitions */
  default: { damping: 22, stiffness: 250, mass: 1 },
  /** Responsive - Quick, crisp response (most used) */
  responsive: { damping: 28, stiffness: 320, mass: 1 },
  /** Snappy - Fast, decisive. Apple-style button feel */
  snappy: { damping: 32, stiffness: 420, mass: 1 },
  /** Stiff - Instant snap, no perceptible bounce */
  stiff: { damping: 40, stiffness: 550, mass: 1 },

  // ====== EXPRESSIVE SPRINGS ======
  /** Bouncy - Playful, for game UIs and delight moments */
  bouncy: { damping: 12, stiffness: 180, mass: 1 },
  /** Wobbly - Exaggerated, for onboarding illustrations */
  wobbly: { damping: 8, stiffness: 140, mass: 1 },
  /** Elastic - Stretchy overshoot */
  elastic: { damping: 10, stiffness: 240, mass: 1 },

  // ====== COMPONENT-SPECIFIC SPRINGS ======
  /** Button press — tight, instant feedback */
  button: { damping: 20, stiffness: 500, mass: 0.7 },
  /** Button release — quick settle */
  buttonRelease: { damping: 22, stiffness: 420, mass: 1 },
  /** Card interactions */
  card: { damping: 20, stiffness: 360, mass: 1 },
  /** Card flip */
  cardFlip: { damping: 22, stiffness: 300, mass: 1 },
  /** Modal entrance — weighted, premium feel */
  modal: { damping: 26, stiffness: 340, mass: 1 },
  /** Modal exit — faster than entrance */
  modalExit: { damping: 30, stiffness: 440, mass: 1 },
  /** Bottom sheet drag */
  bottomSheet: { damping: 28, stiffness: 380, mass: 1 },
  /** Drawer slide */
  drawer: { damping: 30, stiffness: 300, mass: 1 },
  /** Toast notification */
  toast: { damping: 24, stiffness: 420, mass: 1 },
  /** FAB animation */
  fab: { damping: 18, stiffness: 480, mass: 0.8 },
  /** Chip/tag selection */
  chip: { damping: 22, stiffness: 420, mass: 1 },
  /** Toggle switch — crisp, satisfying */
  switch: { damping: 30, stiffness: 400, mass: 1 },
  /** Checkbox — snappy tick */
  checkbox: { damping: 20, stiffness: 480, mass: 0.8 },
  /** Dropdown open */
  dropdown: { damping: 26, stiffness: 360, mass: 1 },
  /** Accordion expand */
  accordion: { damping: 28, stiffness: 340, mass: 1 },
  /** Tooltip show */
  tooltip: { damping: 26, stiffness: 420, mass: 1 },
  /** Tab indicator — very snappy */
  tab: { damping: 24, stiffness: 480, mass: 1 },
  /** Progress bar */
  progress: { damping: 32, stiffness: 240, mass: 1 },
  /** Page transition */
  pageTransition: { damping: 28, stiffness: 340, mass: 1 },
  /** List item stagger */
  listItem: { damping: 24, stiffness: 420, mass: 1 },
  /** Pull to refresh */
  pullToRefresh: { damping: 26, stiffness: 300, mass: 1 },

  // ====== HERO MOMENTS (for onboarding, feature reveals) ======
  /** Slow reveal — cinematic weight */
  heroReveal: { damping: 14, stiffness: 80, mass: 1.5 },
  /** Scale pop — highlights and achievements */
  heroPop: { damping: 10, stiffness: 160, mass: 0.8 },

  // ====== PLATFORM SPRINGS ======
  /** iOS system spring (matches UISpringTimingParameters defaults) */
  ios: { damping: 18, stiffness: 250, mass: 1, velocity: 0 },
  /** Material Design 3 spring */
  material: { damping: 24, stiffness: 340, mass: 1, velocity: 0 },

  // ====== GESTURE SPRINGS ======
  /** Drag release — responsive settle */
  dragRelease: { damping: 24, stiffness: 340, mass: 1 },
  /** Swipe action */
  swipe: { damping: 26, stiffness: 420, mass: 1 },
  /** Pinch gesture */
  pinch: { damping: 28, stiffness: 360, mass: 1 },
  /** Rotation gesture */
  rotate: { damping: 26, stiffness: 340, mass: 1 },
} as const;

// ============================================================================
// FEATURE 4: GESTURE-VELOCITY–LINKED SPRING PHYSICS
// ============================================================================

/**
 * A spring config with an initial velocity derived from a gesture.
 * Feed directly into Reanimated 3's `withSpring(targetValue, velocitySpring)`.
 */
export interface VelocitySpringConfig {
  damping: number;
  stiffness: number;
  mass: number;
  /** Translates gesture px/s into Reanimated's unitless velocity */
  initialVelocity: number;
}

/**
 * Create a spring config pre-seeded with gesture velocity.
 *
 * The magic: when a user swipes fast and releases, the resulting spring
 * carries that kinetic energy — so fast throws settle faster and feel
 * more physically accurate. Slow drags settle gently.
 *
 * @param gestureVelocityPxPerSec  Raw gesture velocity from PanGesture (px/s)
 * @param baseConfig               Base spring config to start from
 * @param velocityTransferRatio    0–1: how much gesture velocity to inject (default 0.3)
 * @param clampVelocity            Max injected velocity (prevent extreme overshoot)
 *
 * @example
 * // In a gesture handler:
 * const spring = createVelocitySpring(
 *   event.velocityY,
 *   springConfigs.bottomSheet,
 * );
 * translateY.value = withSpring(0, spring);
 */
export function createVelocitySpring(
  gestureVelocityPxPerSec: number,
  baseConfig: { damping: number; stiffness: number; mass?: number },
  velocityTransferRatio: number = 0.3,
  clampVelocity: number = 2000
): VelocitySpringConfig {
  const rawVelocity = gestureVelocityPxPerSec * velocityTransferRatio;
  const clampedVelocity = Math.max(-clampVelocity, Math.min(clampVelocity, rawVelocity));
  return {
    damping: baseConfig.damping,
    stiffness: baseConfig.stiffness,
    mass: baseConfig.mass ?? 1,
    initialVelocity: clampedVelocity,
  };
}

/**
 * Velocity presets for common gesture types.
 * Pass the actual gesture velocity and these configure the rest.
 */
export const velocitySpringPresets = {
  /** Sheet dragged up from bottom nav — strong but precise */
  sheetLaunch: (velocityY: number) =>
    createVelocitySpring(velocityY, springConfigs.bottomSheet, 0.25, 1800),

  /** Card thrown across screen — fluid, reads the throw */
  cardThrow: (velocityX: number) => createVelocitySpring(velocityX, springConfigs.card, 0.35, 2500),

  /** Swipe dismiss snapping to edge */
  swipeDismiss: (velocity: number) =>
    createVelocitySpring(velocity, springConfigs.swipe, 0.4, 3000),

  /** FAB launched from bottom */
  fabLaunch: (velocity: number) => createVelocitySpring(velocity, springConfigs.fab, 0.2, 1200),

  /** Pull-to-refresh rubber-band feel */
  rubberBand: (velocity: number) =>
    createVelocitySpring(velocity, springConfigs.pullToRefresh, 0.15, 800),
} as const;

// ============================================================================
// TIMING CONFIGURATIONS (for withTiming)
// ============================================================================

/**
 * Pre-defined timing configurations
 */
export const timingConfigs = {
  instant: { duration: durations.instant },
  fastest: { duration: durations.fastest },
  quick: { duration: durations.quick },
  fast: { duration: durations.fast },
  normal: { duration: durations.normal },
  moderate: { duration: durations.moderate },
  slow: { duration: durations.slow },
  slower: { duration: durations.slower },
  slowest: { duration: durations.slowest },
} as const;

// ============================================================================
// ANIMATION PRESETS
// ============================================================================

/**
 * Complete animation presets combining duration and easing
 */
export const animationPresets = {
  // ====== FADE ANIMATIONS ======
  fadeIn: {
    duration: durations.normal,
    easing: easings.easeOut,
  },
  fadeInFast: {
    duration: durations.fast,
    easing: easings.easeOut,
  },
  fadeInSlow: {
    duration: durations.slow,
    easing: easings.easeOut,
  },
  fadeOut: {
    duration: durations.fast,
    easing: easings.easeIn,
  },
  fadeOutSlow: {
    duration: durations.normal,
    easing: easings.easeIn,
  },

  // ====== SCALE ANIMATIONS ======
  scaleUp: {
    duration: durations.fast,
    easing: easings.easeOutCubic,
  },
  scaleDown: {
    duration: durations.fastest,
    easing: easings.easeInCubic,
  },
  scaleIn: {
    duration: durations.normal,
    easing: easings.easeOutBack,
    scale: { from: 0.8, to: 1 },
  },
  scaleOut: {
    duration: durations.fast,
    easing: easings.easeInBack,
    scale: { from: 1, to: 0.8 },
  },
  pop: {
    duration: durations.fast,
    easing: easings.easeOutBack,
    scale: { from: 0.9, to: 1.05, settle: 1 },
  },

  // ====== SLIDE ANIMATIONS ======
  slideInUp: {
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  slideInDown: {
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  slideInLeft: {
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  slideInRight: {
    duration: durations.normal,
    easing: easings.easeOutCubic,
  },
  slideOutUp: {
    duration: durations.fast,
    easing: easings.easeInCubic,
  },
  slideOutDown: {
    duration: durations.fast,
    easing: easings.easeInCubic,
  },

  // ====== CONTINUOUS ANIMATIONS ======
  pulse: {
    duration: durations.pulse,
    easing: easings.easeInOut,
    scale: { min: 1, max: 1.03 },
  },
  pulseStrong: {
    duration: durations.pulse,
    easing: easings.easeInOut,
    scale: { min: 0.95, max: 1.05 },
  },
  breathe: {
    duration: durations.breathe,
    easing: easings.easeInOut,
    opacity: { min: 0.6, max: 1 },
  },
  glow: {
    duration: durations.glow,
    easing: easings.easeInOut,
    opacity: { min: 0.3, max: 0.7 },
  },
  shimmer: {
    duration: durations.extended,
    easing: easings.linear,
    translate: { start: -100, end: 100 },
  },
  bounce: {
    duration: durations.slow,
    easing: easings.bounce,
    scale: { from: 0.3, to: 1 },
  },
  shake: {
    duration: durations.fast,
    easing: easings.easeInOut,
    rotate: { angle: 5 },
  },
  wiggle: {
    duration: durations.normal,
    easing: easings.easeInOut,
    rotate: { angle: 3, cycles: 3 },
  },

  // ====== STATUS ANIMATIONS ======
  dotPulse: {
    duration: durations.slowest,
    easing: easings.easeInOut,
    opacity: { min: 0.3, max: 1 },
  },
  loadingDot: {
    duration: durations.slow,
    easing: easings.easeInOut,
    scale: { min: 0.8, max: 1.2 },
  },
  spinner: {
    duration: durations.extended,
    easing: easings.linear,
    rotate: 360,
  },
  progressFill: {
    duration: durations.moderate,
    easing: easings.easeOutCubic,
  },

  // ====== MICRO-INTERACTIONS ======
  buttonPress: {
    duration: durations.fastest,
    easing: easings.easeOut,
    scale: 0.96,
  },
  buttonRelease: {
    duration: durations.fast,
    easing: easings.easeOutBack,
    scale: 1,
  },
  tapFeedback: {
    duration: durations.instant,
    easing: easings.easeOut,
    opacity: 0.7,
  },
  listItemPress: {
    duration: durations.fastest,
    easing: easings.easeOut,
    opacity: 0.8,
  },
  iconRotate: {
    duration: durations.fast,
    easing: easings.easeInOut,
    rotate: 180,
  },
  checkmark: {
    duration: durations.normal,
    easing: easings.easeOutBack,
    scale: { from: 0, to: 1 },
  },
} as const;

// ============================================================================
// SCALE VALUES FOR PRESS ANIMATIONS
// ============================================================================

/**
 * Scale values for press feedback
 */
export const pressScales = {
  /** Barely noticeable */
  subtle: 0.98,
  /** Light press */
  light: 0.97,
  /** Standard press */
  normal: 0.96,
  /** Pronounced press */
  prominent: 0.94,
  /** Strong press */
  strong: 0.92,
  /** Bouncy press */
  bouncy: 0.9,
} as const;

// ============================================================================
// STAGGER CONFIGURATIONS
// ============================================================================

/**
 * Stagger delay values for list animations
 */
export const staggerDelays = {
  /** Very fast stagger */
  fastest: 30,
  /** Fast stagger */
  fast: 50,
  /** Normal stagger */
  normal: 75,
  /** Slow stagger */
  slow: 100,
  /** Slowest stagger */
  slowest: 150,
} as const;

/**
 * Maximum stagger delay to prevent excessively long animations
 */
export const maxStaggerDelay = 500;

// ============================================================================
// GESTURE THRESHOLDS
// ============================================================================

/**
 * Velocity thresholds for gesture recognition
 */
export const gestureVelocity = {
  /** Minimum velocity to trigger action */
  min: 300,
  /** Moderate swipe */
  moderate: 500,
  /** Fast swipe */
  fast: 800,
  /** Very fast swipe */
  veryFast: 1200,
} as const;

/**
 * Distance thresholds for gestures
 */
export const gestureDistance = {
  /** Tap threshold */
  tap: 10,
  /** Short swipe */
  short: 50,
  /** Medium swipe */
  medium: 100,
  /** Long swipe */
  long: 200,
} as const;

// ============================================================================
// LAYOUT ANIMATION CONFIGS
// ============================================================================

/**
 * Configurations for layout animations (entering/exiting)
 */
export const layoutAnimations = {
  fade: {
    entering: { duration: durations.normal, easing: easings.easeOut },
    exiting: { duration: durations.fast, easing: easings.easeIn },
  },
  scale: {
    entering: { duration: durations.normal, easing: easings.easeOutBack },
    exiting: { duration: durations.fast, easing: easings.easeIn },
  },
  slide: {
    entering: { duration: durations.normal, easing: easings.easeOutCubic },
    exiting: { duration: durations.fast, easing: easings.easeInCubic },
  },
  slideFromBottom: {
    entering: { duration: durations.moderate, easing: easings.easeOutCubic },
    exiting: { duration: durations.normal, easing: easings.easeInCubic },
  },
} as const;

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type DurationToken = keyof typeof durations;
export type EasingToken = keyof typeof easings;
export type SpringPresetName = keyof typeof springConfigs;
export type AnimationPresetName = keyof typeof animationPresets;
export type PressScaleName = keyof typeof pressScales;
export type StaggerDelayName = keyof typeof staggerDelays;

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  // Core timing
  durations,
  easings,
  timingConfigs,

  // Spring physics
  springConfigs,

  // Presets
  animationPresets,
  pressScales,

  // Stagger
  staggerDelays,
  maxStaggerDelay,

  // Gesture
  gestureVelocity,
  gestureDistance,

  // Layout
  layoutAnimations,

  // Velocity-linked physics (Feature 4)
  createVelocitySpring,
  velocitySpringPresets,
};
