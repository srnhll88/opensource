/**
 * @fileoverview Shake Animation Effect Component
 * @module animations/effects/Shake
 *
 * Provides shake animation for error states and attention-grabbing.
 * Uses React Native Reanimated.
 */

import React, { useEffect, useRef, ReactNode } from 'react';
import { ViewStyle, StyleProp, ViewProps, Platform, Vibration } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withDelay,
  withSpring,
  withRepeat,
  Easing,
  cancelAnimation,
  runOnJS,
} from 'react-native-reanimated';

// Types
type ShakeDirection = 'horizontal' | 'vertical' | 'both';
type ShakeIntensity = 'light' | 'medium' | 'strong' | number;

interface ShakeProps extends ViewProps {
  children: ReactNode;
  trigger?: boolean;
  intensity?: ShakeIntensity;
  direction?: ShakeDirection;
  duration?: number;
  iterations?: number;
  useHaptic?: boolean;
  onShakeComplete?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface ShakeOnErrorProps extends Omit<ShakeProps, 'trigger'> {
  error?: string | boolean | null;
}

interface ContinuousShakeProps extends Omit<ShakeProps, 'trigger'> {
  shaking: boolean;
}

// Intensity presets
const getIntensityValue = (intensity: ShakeIntensity): number => {
  if (typeof intensity === 'number') return intensity;
  switch (intensity) {
    case 'light':
      return 5;
    case 'medium':
      return 10;
    case 'strong':
      return 20;
    default:
      return 10;
  }
};

/**
 * Shake Component
 */
export const Shake: React.FC<ShakeProps> = ({
  children,
  trigger = false,
  intensity = 'medium',
  direction = 'horizontal',
  duration = 500,
  iterations = 3,
  useHaptic = false,
  onShakeComplete,
  style,
  testID,
  ...rest
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const intensityValue = getIntensityValue(intensity);

  useEffect(() => {
    if (trigger) {
      if (useHaptic && Platform.OS !== 'web') {
        Vibration.vibrate(10);
      }

      const shakeSeq = (val: number) => {
        return withSequence(
          withTiming(val, { duration: duration / (iterations * 4) }),
          withTiming(-val, { duration: duration / (iterations * 2) }),
          withTiming(val / 2, { duration: duration / (iterations * 2) }),
          withTiming(0, { duration: duration / (iterations * 4) }, (finished) => {
            if (finished && onShakeComplete) runOnJS(onShakeComplete)();
          })
        );
      };

      if (direction === 'horizontal' || direction === 'both') {
        translateX.value = shakeSeq(intensityValue);
      }
      if (direction === 'vertical' || direction === 'both') {
        translateY.value = shakeSeq(intensityValue);
      }
    }
  }, [trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * ShakeOnError Component
 */
export const ShakeOnError: React.FC<ShakeOnErrorProps> = ({ children, error, ...shakeProps }) => {
  const [shouldShake, setShouldShake] = React.useState(false);
  const previousError = useRef(error);

  useEffect(() => {
    if (error && !previousError.current) {
      setShouldShake(true);
      setTimeout(() => setShouldShake(false), 100);
    }
    previousError.current = error;
  }, [error]);

  return (
    <Shake trigger={shouldShake} {...shakeProps}>
      {children}
    </Shake>
  );
};

/**
 * ContinuousShake Component
 */
export const ContinuousShake: React.FC<ContinuousShakeProps> = ({
  children,
  shaking = false,
  intensity = 'light',
  direction = 'horizontal',
  duration = 100,
  style,
  testID,
  ...rest
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const intensityValue = getIntensityValue(intensity);

  useEffect(() => {
    if (shaking) {
      const shakeAnim = withRepeat(
        withSequence(
          withTiming(intensityValue, { duration: duration / 2 }),
          withTiming(-intensityValue, { duration }),
          withTiming(0, { duration: duration / 2 })
        ),
        -1,
        true
      );

      if (direction === 'horizontal' || direction === 'both') {
        translateX.value = shakeAnim;
      }
      if (direction === 'vertical' || direction === 'both') {
        translateY.value = shakeAnim;
      }
    } else {
      cancelAnimation(translateX);
      cancelAnimation(translateY);
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
    }
  }, [shaking]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * Wobble Component
 */
export const Wobble: React.FC<{
  children: ReactNode;
  trigger?: boolean;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ children, trigger = false, duration = 1000, style }) => {
  const rotate = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (trigger) {
      rotate.value = withSequence(
        withTiming(-5, { duration: duration * 0.15 }),
        withTiming(3, { duration: duration * 0.15 }),
        withTiming(-3, { duration: duration * 0.15 }),
        withTiming(2, { duration: duration * 0.15 }),
        withTiming(0, { duration: duration * 0.4 })
      );
      translateX.value = withSequence(
        withTiming(-5, { duration: duration * 0.15 }),
        withTiming(5, { duration: duration * 0.15 }),
        withTiming(-3, { duration: duration * 0.15 }),
        withTiming(2, { duration: duration * 0.15 }),
        withTiming(0, { duration: duration * 0.4 })
      );
    }
  }, [trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }, { translateX: translateX.value }],
  }));

  return <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>;
};

/**
 * Jiggle Component
 */
export const Jiggle: React.FC<{
  children: ReactNode;
  trigger?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ children, trigger = false, style }) => {
  const rotate = useSharedValue(0);

  useEffect(() => {
    if (trigger) {
      rotate.value = withSequence(
        withSpring(5),
        withSpring(-5),
        withSpring(3),
        withSpring(-3),
        withSpring(0)
      );
    }
  }, [trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  return <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>;
};

/**
 * ErrorShake Component
 */
export const ErrorShake: React.FC<{
  children: ReactNode;
  hasError: boolean;
  errorColor?: string;
  style?: StyleProp<ViewStyle>;
}> = ({ children, hasError, errorColor = '#FF3B30', style }) => {
  const translateX = useSharedValue(0);
  const borderColor = useSharedValue('transparent');

  useEffect(() => {
    if (hasError) {
      translateX.value = withSequence(
        withTiming(10, { duration: 50 }),
        withTiming(-10, { duration: 50 }),
        withTiming(5, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
      borderColor.value = withSequence(
        withTiming(errorColor, { duration: 100 }),
        withDelay(500, withTiming('transparent', { duration: 200 }))
      );
    }
  }, [hasError]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    borderColor: borderColor.value,
    borderWidth: hasError ? 1 : 0,
  }));

  return <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>;
};

export default {
  Shake,
  ShakeOnError,
  ContinuousShake,
  Wobble,
  Jiggle,
  ErrorShake,
};
