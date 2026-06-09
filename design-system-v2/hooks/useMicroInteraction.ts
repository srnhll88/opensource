/**
 * Design System V2 - Micro-Interaction Hooks
 *
 * Pre-built animation hooks for common micro-interactions.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import { useCallback } from 'react';
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { durations, maxStaggerDelay, springConfigs } from '../tokens/animations';
import { useReducedMotion } from './useReducedMotion';

/** Shake animation for error feedback */
export function useShakeOnError(options?: {
  intensity?: number;
  count?: number;
  duration?: number;
}) {
  const reduceMotion = useReducedMotion();
  const { intensity = 10, count = 3, duration = durations.instant } = options || {};
  const translateX = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const trigger = useCallback(() => {
    if (reduceMotion) {
      translateX.value = 0;
      return;
    }

    const shakes = Array.from({ length: count * 2 }, (_, i) =>
      withTiming(i % 2 === 0 ? intensity : -intensity, { duration })
    );
    translateX.value = withSequence(...shakes, withTiming(0, { duration }));
  }, [count, duration, intensity, reduceMotion, translateX]);

  return { style, trigger };
}

/** Pulse animation for drawing attention */
export function usePulseAttention(options?: {
  minScale?: number;
  maxScale?: number;
  duration?: number;
}) {
  const reduceMotion = useReducedMotion();
  const { minScale = 0.97, maxScale = 1.03, duration = durations.pulse } = options || {};
  const scale = useSharedValue(1);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const start = useCallback(() => {
    if (reduceMotion) {
      scale.value = 1;
      return;
    }

    scale.value = withRepeat(
      withSequence(
        withTiming(maxScale, { duration: duration / 2 }),
        withTiming(minScale, { duration: duration / 2 })
      ),
      -1,
      true
    );
  }, [duration, maxScale, minScale, reduceMotion, scale]);

  const stop = useCallback(() => {
    scale.value = reduceMotion ? 1 : withSpring(1, springConfigs.gentle);
  }, [reduceMotion, scale]);

  return { style, start, stop };
}

/** Checkmark animation (scale + rotate) */
export function useCheckAnimation() {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(0);
  const rotate = useSharedValue(-45);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
    opacity: scale.value,
  }));

  const trigger = useCallback(() => {
    if (reduceMotion) {
      scale.value = 1;
      rotate.value = 0;
      return;
    }

    scale.value = withSpring(1, springConfigs.checkbox);
    rotate.value = withSpring(0, springConfigs.gentle);
  }, [reduceMotion, rotate, scale]);

  return { style, trigger };
}

/** Animated number counter */
export function useCountUp(options?: { duration?: number }) {
  const reduceMotion = useReducedMotion();
  const { duration = durations.extended } = options || {};
  const value = useSharedValue(0);

  const trigger = useCallback(
    (target: number) => {
      if (reduceMotion) {
        value.value = target;
        return;
      }

      value.value = withTiming(target, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    },
    [duration, reduceMotion, value]
  );

  return { value, trigger };
}

/** Bounce-in entrance animation */
export function useBounceIn() {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const trigger = useCallback(() => {
    if (reduceMotion) {
      scale.value = 1;
      opacity.value = 1;
      return;
    }

    scale.value = withSpring(1, springConfigs.heroPop);
    opacity.value = withTiming(1, { duration: durations.fast });
  }, [opacity, reduceMotion, scale]);

  return { style, trigger };
}

/** Continuous spin animation for loaders */
export function useSpinAnimation() {
  const reduceMotion = useReducedMotion();
  const rotation = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const start = useCallback(() => {
    if (reduceMotion) {
      rotation.value = 0;
      return;
    }

    rotation.value = withRepeat(
      withTiming(360, { duration: durations.extended, easing: Easing.linear }),
      -1,
      false
    );
  }, [reduceMotion, rotation]);

  const stop = useCallback(() => {
    rotation.value = withTiming(0, { duration: durations.normal });
  }, [rotation]);

  return { style, start, stop };
}

/** Staggered entrance for list items */
export function useStaggeredEntrance(
  index: number,
  options?: { delay?: number; duration?: number }
) {
  const reduceMotion = useReducedMotion();
  const { delay = durations.fastest / 2, duration = durations.normal } = options || {};
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const trigger = useCallback(() => {
    if (reduceMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }

    const staggerDelay = Math.min(index * delay, maxStaggerDelay);
    opacity.value = withDelay(staggerDelay, withTiming(1, { duration }));
    translateY.value = withDelay(staggerDelay, withSpring(0, springConfigs.listItem));
  }, [delay, duration, index, opacity, reduceMotion, translateY]);

  return { style, trigger };
}
