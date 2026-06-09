/**
 * Design System V2 - Opacity Tokens
 *
 * Standard opacity scale + semantic aliases for all components.
 *
 * @version 3.0.0
 * @updated 2026-03-05
 */

// ============================================================================
// PRIMITIVE SCALE
// ============================================================================

export const opacity = {
  0: 0,
  5: 0.05,
  6: 0.06,
  8: 0.08,
  10: 0.1,
  15: 0.15,
  20: 0.2,
  25: 0.25,
  30: 0.3,
  40: 0.4,
  50: 0.5,
  60: 0.6,
  70: 0.7,
  75: 0.75,
  80: 0.8,
  90: 0.9,
  95: 0.95,
  100: 1,
} as const;

export type OpacityKey = keyof typeof opacity;

// ============================================================================
// SEMANTIC ALIASES (intent-driven)
// ============================================================================

export const semanticOpacity = {
  // Interactive states
  /** Content opacity when a component is pressed/tapped */
  pressed: opacity[80],
  /** Overlay opacity on press (over the component surface) */
  pressOverlay: opacity[8],
  /** Slight dim on hover */
  hover: opacity[10],

  // Component states
  /** Global disabled opacity for any component */
  disabled: opacity[40],
  /** Reduced opacity for inactive/secondary items */
  inactive: opacity[60],

  // Overlays & backdrops
  /** Modal/sheet backdrop (dark overlay behind content) */
  backdrop: opacity[70],
  /** Generic overlay (softer than backdrop) */
  overlay: opacity[50],
  /** Scrim behind floating panels (lighter) */
  scrim: opacity[30],

  // Glassmorphism
  /** Background opacity for glass/frosted components */
  glass: opacity[15],
  /** Border opacity for glass components */
  glassBorder: opacity[25],

  // Focus
  /** Focus ring overlay opacity */
  focusRing: opacity[30],

  // Feedback
  /** Toast/snackbar background */
  toast: {
    background: opacity[95],
  },

  // Skeleton animation
  skeleton: {
    min: opacity[25],
    max: opacity[100],
  },
} as const;

export default {
  opacity,
  semanticOpacity,
};
