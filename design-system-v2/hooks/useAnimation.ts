/**
 * useAnimation - Animation Utilities Hook (Legacy)
 * @deprecated Use 'react-native-reanimated' hooks (useSharedValue, useAnimatedStyle) for new animations.
 *
 * Provides a comprehensive set of animation utilities with support for
 * spring physics, interpolation, sequences, and reduced motion preferences.
 * Built on React Native's legacy Animated API.
 *
 * @example
 * ```tsx
 * const AnimatedCard = () => {
 *   const { createValue, timing } = useAnimation();
 *   const fadeAnim = createValue(0);
 *
 *   useEffect(() => {
 *     timing(fadeAnim, 1).start();
 *   }, []);
 *   // ...
 * };
 * ```
 */

import { useRef, useCallback, useMemo } from 'react';
import {
  Animated,
  Easing,
  Platform,
  LayoutAnimation as RNLayoutAnimation,
  UIManager,
  type LayoutAnimationConfig as NativeLayoutAnimationConfig,
} from 'react-native';
import { useReducedMotion } from './useReducedMotion';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Type definitions
export type AnimationValue = Animated.Value | Animated.ValueXY;

export interface SpringConfig {
  tension?: number;
  friction?: number;
  speed?: number;
  bounciness?: number;
  stiffness?: number;
  damping?: number;
  mass?: number;
  velocity?: number | { x: number; y: number };
  useNativeDriver?: boolean;
}

export interface TimingConfig {
  duration?: number;
  easing?: (value: number) => number;
  delay?: number;
  useNativeDriver?: boolean;
}

export interface DecayConfig {
  velocity: number | { x: number; y: number };
  deceleration?: number;
  useNativeDriver?: boolean;
}

export interface AnimationPreset {
  in: (value: AnimationValue, config?: TimingConfig) => Animated.CompositeAnimation;
  out: (value: AnimationValue, config?: TimingConfig) => Animated.CompositeAnimation;
}

export interface InterpolationConfig {
  inputRange: number[];
  outputRange: number[] | string[];
  extrapolate?: 'extend' | 'clamp' | 'identity';
  extrapolateLeft?: 'extend' | 'clamp' | 'identity';
  extrapolateRight?: 'extend' | 'clamp' | 'identity';
}

export interface LayoutAnimationConfig {
  type: 'spring' | 'linear' | 'easeInEaseOut' | 'easeIn' | 'easeOut';
  property?: 'opacity' | 'scaleX' | 'scaleY' | 'scaleXY';
  duration?: number;
  delay?: number;
  springDamping?: number;
  initialVelocity?: number;
}

type NativeLayoutAnimationStep = NonNullable<NativeLayoutAnimationConfig['create']>;

// Default animation configurations
const DEFAULT_SPRING: SpringConfig = {
  tension: 40,
  friction: 7,
  useNativeDriver: true,
};

const DEFAULT_TIMING: TimingConfig = {
  duration: 300,
  easing: Easing.inOut(Easing.ease),
  useNativeDriver: true,
};

// Easing presets
export const EASING_PRESETS = {
  linear: Easing.linear,
  easeIn: Easing.in(Easing.ease),
  easeOut: Easing.out(Easing.ease),
  easeInOut: Easing.inOut(Easing.ease),
  easeInQuad: Easing.in(Easing.quad),
  easeOutQuad: Easing.out(Easing.quad),
  easeInOutQuad: Easing.inOut(Easing.quad),
  easeInCubic: Easing.in(Easing.cubic),
  easeOutCubic: Easing.out(Easing.cubic),
  easeInOutCubic: Easing.inOut(Easing.cubic),
  easeInQuart: Easing.in(Easing.poly(4)),
  easeOutQuart: Easing.out(Easing.poly(4)),
  easeInOutQuart: Easing.inOut(Easing.poly(4)),
  easeInQuint: Easing.in(Easing.poly(5)),
  easeOutQuint: Easing.out(Easing.poly(5)),
  easeInOutQuint: Easing.inOut(Easing.poly(5)),
  easeInSine: Easing.in(Easing.sin),
  easeOutSine: Easing.out(Easing.sin),
  easeInOutSine: Easing.inOut(Easing.sin),
  easeInExpo: Easing.in(Easing.exp),
  easeOutExpo: Easing.out(Easing.exp),
  easeInOutExpo: Easing.inOut(Easing.exp),
  easeInCirc: Easing.in(Easing.circle),
  easeOutCirc: Easing.out(Easing.circle),
  easeInOutCirc: Easing.inOut(Easing.circle),
  easeInBack: Easing.in(Easing.back(1.7)),
  easeOutBack: Easing.out(Easing.back(1.7)),
  easeInOutBack: Easing.inOut(Easing.back(1.7)),
  easeInElastic: Easing.in(Easing.elastic(1)),
  easeOutElastic: Easing.out(Easing.elastic(1)),
  easeInOutElastic: Easing.inOut(Easing.elastic(1)),
  easeInBounce: Easing.in(Easing.bounce),
  easeOutBounce: Easing.out(Easing.bounce),
  easeInOutBounce: Easing.inOut(Easing.bounce),
};

// Spring presets
export const SPRING_PRESETS = {
  gentle: { tension: 120, friction: 14 },
  wobbly: { tension: 180, friction: 12 },
  stiff: { tension: 230, friction: 22 },
  slow: { tension: 280, friction: 60 },
  molasses: { tension: 280, friction: 120 },
  quick: { tension: 40, friction: 7 },
  bouncy: { tension: 30, friction: 5 },
  noWobble: { tension: 200, friction: 20 },
};

export interface UseAnimationReturn {
  // Value creators
  createValue: (initialValue: number) => Animated.Value;
  createValueXY: (initialValue: { x: number; y: number }) => Animated.ValueXY;

  // Basic animations
  timing: (
    value: AnimationValue,
    toValue: number | { x: number; y: number },
    config?: TimingConfig
  ) => Animated.CompositeAnimation;
  spring: (
    value: AnimationValue,
    toValue: number | { x: number; y: number },
    config?: SpringConfig
  ) => Animated.CompositeAnimation;
  decay: (value: AnimationValue, config: DecayConfig) => Animated.CompositeAnimation;

  // Composition
  sequence: (animations: Animated.CompositeAnimation[]) => Animated.CompositeAnimation;
  parallel: (
    animations: Animated.CompositeAnimation[],
    config?: { stopTogether?: boolean }
  ) => Animated.CompositeAnimation;
  stagger: (
    delay: number,
    animations: Animated.CompositeAnimation[]
  ) => Animated.CompositeAnimation;
  delay: (time: number) => Animated.CompositeAnimation;
  loop: (
    animation: Animated.CompositeAnimation,
    iterations?: number
  ) => Animated.CompositeAnimation;

  // Interpolation
  interpolate: (
    value: Animated.Value,
    config: InterpolationConfig
  ) => Animated.AnimatedInterpolation<number | string>;

  // Presets
  fade: AnimationPreset;
  scale: AnimationPreset;
  slide: AnimationPreset;
  rotate: AnimationPreset;
  bounce: AnimationPreset;

  // Layout animations
  configureNext: (config: LayoutAnimationConfig) => void;
  configureNextWithCallback: (config: LayoutAnimationConfig, callback: () => void) => void;

  // Utilities
  isReduceMotionEnabled: boolean;
  shouldAnimate: boolean;
  reset: (value: AnimationValue, toValue?: number | { x: number; y: number }) => void;
  extractOffset: (value: AnimationValue) => void;
  flattenOffset: (value: AnimationValue) => void;
  addListener: (
    value: AnimationValue,
    callback: (value: { value: number } | { x: number; y: number }) => void
  ) => string;
  removeListener: (value: AnimationValue, id: string) => void;
  removeAllListeners: (value: AnimationValue) => void;

  // Constants
  EASING: typeof EASING_PRESETS;
  SPRINGS: typeof SPRING_PRESETS;
}

/**
 * Hook for managing animations
 */
export const useAnimation = (): UseAnimationReturn => {
  const isReduceMotionEnabled = useReducedMotion();
  const listenersRef = useRef<Map<string, string>>(new Map());

  const shouldAnimate = !isReduceMotionEnabled;

  /**
   * Create animated value
   */
  const createValue = useCallback((initialValue: number = 0): Animated.Value => {
    return new Animated.Value(initialValue);
  }, []);

  /**
   * Create animated XY value
   */
  const createValueXY = useCallback(
    (initialValue: { x: number; y: number } = { x: 0, y: 0 }): Animated.ValueXY => {
      return new Animated.ValueXY(initialValue);
    },
    []
  );

  /**
   * Timing animation
   */
  const timing = useCallback(
    (
      value: AnimationValue,
      toValue: number | { x: number; y: number },
      config: TimingConfig = {}
    ): Animated.CompositeAnimation => {
      const finalConfig: TimingConfig = {
        duration: shouldAnimate ? (config.duration ?? DEFAULT_TIMING.duration) : 0,
        easing: config.easing ?? DEFAULT_TIMING.easing,
        delay: config.delay,
        useNativeDriver: config.useNativeDriver ?? DEFAULT_TIMING.useNativeDriver ?? true,
      };

      return Animated.timing(value, {
        toValue,
        duration: finalConfig.duration ?? 0,
        easing: finalConfig.easing,
        delay: finalConfig.delay,
        useNativeDriver: finalConfig.useNativeDriver ?? true,
      });
    },
    [shouldAnimate]
  );

  /**
   * Spring animation
   */
  const spring = useCallback(
    (
      value: AnimationValue,
      toValue: number | { x: number; y: number },
      config: SpringConfig = {}
    ): Animated.CompositeAnimation => {
      if (!shouldAnimate) {
        return timing(value, toValue, { duration: 0 });
      }

      const finalConfig: SpringConfig = {
        tension: config.tension ?? DEFAULT_SPRING.tension,
        friction: config.friction ?? DEFAULT_SPRING.friction,
        speed: config.speed,
        bounciness: config.bounciness,
        stiffness: config.stiffness,
        damping: config.damping,
        mass: config.mass,
        velocity: config.velocity,
        useNativeDriver: config.useNativeDriver ?? DEFAULT_SPRING.useNativeDriver ?? true,
      };

      return Animated.spring(value, {
        toValue,
        tension: finalConfig.tension,
        friction: finalConfig.friction,
        speed: finalConfig.speed,
        bounciness: finalConfig.bounciness,
        stiffness: finalConfig.stiffness,
        damping: finalConfig.damping,
        mass: finalConfig.mass,
        velocity: finalConfig.velocity,
        useNativeDriver: finalConfig.useNativeDriver ?? true,
      });
    },
    [shouldAnimate, timing]
  );

  /**
   * Decay animation
   */
  const decay = useCallback(
    (value: AnimationValue, config: DecayConfig): Animated.CompositeAnimation => {
      if (!shouldAnimate) {
        return timing(value, 0, { duration: 0 });
      }

      return Animated.decay(value, {
        velocity: config.velocity,
        deceleration: config.deceleration,
        useNativeDriver: config.useNativeDriver ?? true,
      });
    },
    [shouldAnimate, timing]
  );

  /**
   * Animation composition functions
   */
  const sequence = useCallback(
    (animations: Animated.CompositeAnimation[]): Animated.CompositeAnimation => {
      return Animated.sequence(animations);
    },
    []
  );

  const parallel = useCallback(
    (
      animations: Animated.CompositeAnimation[],
      config?: { stopTogether?: boolean }
    ): Animated.CompositeAnimation => {
      return Animated.parallel(animations, config);
    },
    []
  );

  const stagger = useCallback(
    (delay: number, animations: Animated.CompositeAnimation[]): Animated.CompositeAnimation => {
      return Animated.stagger(shouldAnimate ? delay : 0, animations);
    },
    [shouldAnimate]
  );

  const delay = useCallback(
    (time: number): Animated.CompositeAnimation => {
      return Animated.delay(shouldAnimate ? time : 0);
    },
    [shouldAnimate]
  );

  const loop = useCallback(
    (
      animation: Animated.CompositeAnimation,
      iterations: number = -1
    ): Animated.CompositeAnimation => {
      return Animated.loop(animation, { iterations });
    },
    []
  );

  /**
   * Interpolation
   */
  const interpolate = useCallback(
    (
      value: Animated.Value,
      config: InterpolationConfig
    ): Animated.AnimatedInterpolation<number | string> => {
      return value.interpolate(config);
    },
    []
  );

  /**
   * Animation presets
   */
  const fade = useMemo<AnimationPreset>(
    () => ({
      in: (value, config = {}) => timing(value, 1, { ...config, duration: config.duration ?? 250 }),
      out: (value, config = {}) =>
        timing(value, 0, { ...config, duration: config.duration ?? 250 }),
    }),
    [timing]
  );

  const scale = useMemo<AnimationPreset>(
    () => ({
      in: (value, config = {}) => spring(value, 1, { ...SPRING_PRESETS.quick, ...config }),
      out: (value, config = {}) => spring(value, 0, { ...SPRING_PRESETS.quick, ...config }),
    }),
    [spring]
  );

  const slide = useMemo<AnimationPreset>(
    () => ({
      in: (value, config = {}) => spring(value, 0, { ...SPRING_PRESETS.gentle, ...config }),
      out: (value, config = {}) => spring(value, 100, { ...SPRING_PRESETS.gentle, ...config }),
    }),
    [spring]
  );

  const rotate = useMemo<AnimationPreset>(
    () => ({
      in: (value, config = {}) =>
        timing(value, 360, { ...config, duration: config.duration ?? 500 }),
      out: (value, config = {}) =>
        timing(value, 0, { ...config, duration: config.duration ?? 500 }),
    }),
    [timing]
  );

  const bounce = useMemo<AnimationPreset>(
    () => ({
      in: (value, config = {}) =>
        sequence([
          timing(value, 1.2, { duration: 100 }),
          timing(value, 0.9, { duration: 100 }),
          timing(value, 1.05, { duration: 100 }),
          timing(value, 1, { duration: 100 }),
        ]),
      out: (value, config = {}) =>
        sequence([
          timing(value, 1.05, { duration: 100 }),
          timing(value, 0.9, { duration: 100 }),
          timing(value, 1.1, { duration: 100 }),
          timing(value, 0, { duration: 100 }),
        ]),
    }),
    [timing, sequence]
  );

  /**
   * Layout animation configuration
   */
  const configureNext = useCallback(
    (config: LayoutAnimationConfig) => {
      if (!shouldAnimate) return;

      const type = RNLayoutAnimation.Types[config.type] ?? RNLayoutAnimation.Types.easeInEaseOut;
      const property = config.property
        ? RNLayoutAnimation.Properties[config.property]
        : RNLayoutAnimation.Properties.opacity;
      const create: NativeLayoutAnimationStep = {
        type,
        property,
      };
      const update: NativeLayoutAnimationStep = {
        type,
        property,
      };
      const remove: NativeLayoutAnimationStep = {
        type,
        property,
      };

      const animConfig: NativeLayoutAnimationConfig = {
        duration: config.duration ?? 300,
        create,
        update,
        delete: remove,
      };

      if (config.delay) {
        create.delay = config.delay;
        update.delay = config.delay;
        remove.delay = config.delay;
      }

      if (config.springDamping && config.type === 'spring') {
        create.springDamping = config.springDamping;
        update.springDamping = config.springDamping;
        remove.springDamping = config.springDamping;
      }

      RNLayoutAnimation.configureNext(animConfig);
    },
    [shouldAnimate]
  );

  const configureNextWithCallback = useCallback(
    (config: LayoutAnimationConfig, callback: () => void) => {
      if (!shouldAnimate) {
        callback();
        return;
      }

      const type = RNLayoutAnimation.Types[config.type] ?? RNLayoutAnimation.Types.easeInEaseOut;
      const property = config.property
        ? RNLayoutAnimation.Properties[config.property]
        : RNLayoutAnimation.Properties.opacity;
      const create: NativeLayoutAnimationStep = { type, property };
      const update: NativeLayoutAnimationStep = { type, property };
      const remove: NativeLayoutAnimationStep = { type, property };

      const animConfig: NativeLayoutAnimationConfig = {
        duration: config.duration ?? 300,
        create,
        update,
        delete: remove,
      };

      if (config.delay) {
        create.delay = config.delay;
        update.delay = config.delay;
        remove.delay = config.delay;
      }

      if (config.springDamping && config.type === 'spring') {
        create.springDamping = config.springDamping;
        update.springDamping = config.springDamping;
        remove.springDamping = config.springDamping;
      }

      if (Platform.OS === 'ios') {
        RNLayoutAnimation.configureNext(animConfig, callback);
      } else {
        RNLayoutAnimation.configureNext(animConfig);
        setTimeout(callback, config.duration ?? 300);
      }
    },
    [shouldAnimate]
  );

  /**
   * Utility functions
   */
  const reset = useCallback(
    (value: AnimationValue, toValue: number | { x: number; y: number } = 0) => {
      if (value instanceof Animated.Value) {
        value.setValue(typeof toValue === 'number' ? toValue : 0);
      } else if (value instanceof Animated.ValueXY) {
        value.setValue(typeof toValue === 'object' ? toValue : { x: 0, y: 0 });
      }
    },
    []
  );

  const extractOffset = useCallback((value: AnimationValue) => {
    value.extractOffset();
  }, []);

  const flattenOffset = useCallback((value: AnimationValue) => {
    value.flattenOffset();
  }, []);

  const addListener = useCallback(
    (
      value: AnimationValue,
      callback: (value: { value: number } | { x: number; y: number }) => void
    ): string => {
      const id = value.addListener(callback);
      const key = `${Date.now()}_${Math.random()}`;
      listenersRef.current.set(key, id);
      return key;
    },
    []
  );

  const removeListener = useCallback((value: AnimationValue, id: string) => {
    const listenerId = listenersRef.current.get(id);
    if (listenerId) {
      value.removeListener(listenerId);
      listenersRef.current.delete(id);
    }
  }, []);

  const removeAllListeners = useCallback((value: AnimationValue) => {
    value.removeAllListeners();
    listenersRef.current.clear();
  }, []);

  return {
    // Value creators
    createValue,
    createValueXY,

    // Basic animations
    timing,
    spring,
    decay,

    // Composition
    sequence,
    parallel,
    stagger,
    delay,
    loop,

    // Interpolation
    interpolate,

    // Presets
    fade,
    scale,
    slide,
    rotate,
    bounce,

    // Layout animations
    configureNext,
    configureNextWithCallback,

    // Utilities
    isReduceMotionEnabled,
    shouldAnimate,
    reset,
    extractOffset,
    flattenOffset,
    addListener,
    removeListener,
    removeAllListeners,

    // Constants
    EASING: EASING_PRESETS,
    SPRINGS: SPRING_PRESETS,
  };
};

export default useAnimation;
