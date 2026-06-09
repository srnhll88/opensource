/**
 * @fileoverview Spring Physics Utilities
 * @module animations/utils/spring
 *
 * Provides spring physics calculations and presets for natural-feeling animations.
 * Based on damped harmonic oscillator physics.
 *
 * @example
 * ```tsx
 * import { springPresets, calculateSpring } from './spring';
 *
 * Animated.spring(value, {
 *   toValue: 1,
 *   ...springPresets.bouncy,
 * });
 * ```
 */

/**
 * Spring configuration interface
 */
export interface SpringConfig {
  damping: number;
  mass: number;
  stiffness: number;
  velocity?: number;
  overshootClamping?: boolean;
  restDisplacementThreshold?: number;
  restSpeedThreshold?: number;
}

/**
 * Spring presets for common animation types
 */
export const springPresets = {
  // Gentle spring with minimal bounce
  gentle: {
    damping: 20,
    mass: 1,
    stiffness: 100,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },

  // Bouncy spring with noticeable overshoot
  bouncy: {
    damping: 10,
    mass: 0.8,
    stiffness: 150,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },

  // Snappy spring with quick response
  snappy: {
    damping: 25,
    mass: 0.5,
    stiffness: 200,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },

  // Stiff spring with minimal movement
  stiff: {
    damping: 30,
    mass: 1,
    stiffness: 300,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },

  // No overshoot spring (critically damped)
  noOvershoot: {
    damping: 26,
    mass: 1,
    stiffness: 170,
    velocity: 0,
    overshootClamping: true,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },

  // Slow spring for smooth transitions
  slow: {
    damping: 15,
    mass: 1.5,
    stiffness: 50,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },

  // Wobbly spring with extended oscillation
  wobbly: {
    damping: 8,
    mass: 1,
    stiffness: 80,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  },
} as const;

/**
 * Response-based spring configurations
 */
export const responseSpringPresets = {
  // Quick response for micro-interactions
  quick: {
    damping: 20,
    mass: 0.5,
    stiffness: 250,
  },

  // Medium response for general animations
  medium: {
    damping: 15,
    mass: 1,
    stiffness: 150,
  },

  // Slow response for dramatic effects
  slow: {
    damping: 10,
    mass: 2,
    stiffness: 80,
  },
} as const;

/**
 * Calculate spring parameters from response and damping ratio
 *
 * @param response - Response time in seconds
 * @param dampingRatio - Damping ratio (0 = undamped, 1 = critically damped, >1 = overdamped)
 * @returns Spring configuration
 */
export const calculateSpringFromResponse = (
  response: number,
  dampingRatio: number = 1
): SpringConfig => {
  const mass = 1;
  const stiffness = Math.pow((2 * Math.PI) / response, 2) * mass;
  const damping = dampingRatio * 2 * Math.sqrt(mass * stiffness);

  return {
    mass,
    stiffness,
    damping,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  };
};

/**
 * Calculate damping ratio from spring config
 *
 * @param config - Spring configuration
 * @returns Damping ratio
 */
export const calculateDampingRatio = (config: SpringConfig): number => {
  const { damping, mass, stiffness } = config;
  const criticalDamping = 2 * Math.sqrt(mass * stiffness);
  return damping / criticalDamping;
};

/**
 * Calculate natural frequency from spring config
 *
 * @param config - Spring configuration
 * @returns Natural frequency in Hz
 */
export const calculateNaturalFrequency = (config: SpringConfig): number => {
  const { mass, stiffness } = config;
  return Math.sqrt(stiffness / mass) / (2 * Math.PI);
};

/**
 * Calculate settling time for spring animation
 *
 * @param config - Spring configuration
 * @param tolerance - Settling tolerance (default 0.01)
 * @returns Estimated settling time in seconds
 */
export const calculateSettlingTime = (config: SpringConfig, tolerance: number = 0.01): number => {
  const dampingRatio = calculateDampingRatio(config);
  const naturalFrequency = calculateNaturalFrequency(config);

  if (dampingRatio >= 1) {
    // Overdamped or critically damped
    return -Math.log(tolerance) / (dampingRatio * naturalFrequency * 2 * Math.PI);
  } else {
    // Underdamped
    return (
      -Math.log(tolerance * Math.sqrt(1 - dampingRatio * dampingRatio)) /
      (dampingRatio * naturalFrequency * 2 * Math.PI)
    );
  }
};

/**
 * Create spring config from physical parameters
 *
 * @param frequency - Natural frequency in Hz
 * @param dampingRatio - Damping ratio
 * @param mass - Mass (default 1)
 * @returns Spring configuration
 */
export const createSpring = (
  frequency: number,
  dampingRatio: number,
  mass: number = 1
): SpringConfig => {
  const stiffness = Math.pow(frequency * 2 * Math.PI, 2) * mass;
  const damping = dampingRatio * 2 * Math.sqrt(mass * stiffness);

  return {
    mass,
    stiffness,
    damping,
    velocity: 0,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 2,
  };
};

/**
 * Gravity-based spring presets
 */
export const gravitySpringPresets = {
  // Earth gravity simulation
  earth: {
    damping: 15,
    mass: 1,
    stiffness: 100,
    velocity: 9.8,
  },

  // Moon gravity simulation
  moon: {
    damping: 10,
    mass: 1,
    stiffness: 50,
    velocity: 1.62,
  },

  // Zero gravity simulation
  space: {
    damping: 5,
    mass: 1,
    stiffness: 30,
    velocity: 0,
  },
} as const;

/**
 * Material design spring specifications
 */
export const materialSpringPresets = {
  // Standard material spring
  standard: {
    damping: 22,
    mass: 1,
    stiffness: 180,
  },

  // Emphasized material spring
  emphasized: {
    damping: 25,
    mass: 1,
    stiffness: 200,
  },

  // Decelerated material spring
  decelerated: {
    damping: 18,
    mass: 1.2,
    stiffness: 120,
  },
} as const;

/**
 * iOS-style spring animations
 */
export const iosSpringPresets = {
  // Standard iOS spring
  standard: {
    damping: 16,
    mass: 1,
    stiffness: 120,
  },

  // Keyboard appearance spring
  keyboard: {
    damping: 20,
    mass: 1.2,
    stiffness: 180,
  },

  // Sheet presentation spring
  sheet: {
    damping: 26,
    mass: 1,
    stiffness: 250,
  },
} as const;

/**
 * Combine multiple spring configs
 *
 * @param configs - Array of spring configurations
 * @returns Combined spring configuration
 */
export const combineSpringConfigs = (...configs: Partial<SpringConfig>[]): SpringConfig => {
  return configs.reduce(
    (combined, config) => ({
      ...combined,
      ...config,
    }),
    springPresets.gentle
  ) as SpringConfig;
};

/**
 * Export all utilities
 */
export default {
  springPresets,
  responseSpringPresets,
  gravitySpringPresets,
  materialSpringPresets,
  iosSpringPresets,
  calculateSpringFromResponse,
  calculateDampingRatio,
  calculateNaturalFrequency,
  calculateSettlingTime,
  createSpring,
  combineSpringConfigs,
};
