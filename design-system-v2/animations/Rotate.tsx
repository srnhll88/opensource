/**
 * @fileoverview Rotate Animation Components
 * @module animations/Rotate
 *
 * Provides rotation animations with customizable degrees, direction, and loop options.
 * Supports both continuous rotation and specific angle rotations.
 * Uses React Native Reanimated for high-performance animations.
 *
 * @example
 * ```tsx
 * <Rotate degrees={360} duration={1000} loop={true}>
 *   <Icon name="refresh" />
 * </Rotate>
 *
 * <RotateIn degrees={180} direction="counterclockwise">
 *   <Card />
 * </RotateIn>
 * ```
 */

import React, { useEffect, ReactNode } from 'react';
import { ViewStyle, StyleProp, ViewProps } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withDelay,
  Easing,
  cancelAnimation,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';

// Types
type Direction = 'clockwise' | 'counterclockwise';
type EasingFunction = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

interface BaseRotateProps extends ViewProps {
  children: ReactNode;
  degrees?: number;
  duration?: number;
  delay?: number;
  direction?: Direction;
  loop?: boolean;
  easing?: EasingFunction;
  useNativeDriver?: boolean;
  reducedMotionFallback?: boolean;
  onAnimationComplete?: () => void;
  onAnimationStart?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface RotateToggleProps extends BaseRotateProps {
  rotating: boolean;
}

// Easing functions mapping
const getEasing = (easing: EasingFunction): any => {
  switch (easing) {
    case 'linear':
      return Easing.linear;
    case 'ease':
      return Easing.ease;
    case 'ease-in':
      return Easing.in(Easing.ease);
    case 'ease-out':
      return Easing.out(Easing.ease);
    case 'ease-in-out':
      return Easing.inOut(Easing.ease);
    default:
      return Easing.linear;
  }
};

/**
 * Rotate Component
 * Basic rotation animation with loop support
 */
export const Rotate: React.FC<BaseRotateProps> = ({
  children,
  degrees = 360,
  duration = 1000,
  delay = 0,
  direction = 'clockwise',
  loop = false,
  easing = 'linear',
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (onAnimationStart) onAnimationStart();

    const toValue = direction === 'clockwise' ? degrees : -degrees;

    // Convert degrees to radians or just use degrees string interpolation in style
    // Reanimated works well with plain numbers that we map to strings

    const animation = withTiming(
      toValue,
      {
        duration,
        easing: getEasing(easing),
      },
      (finished) => {
        'worklet';
        'worklet';
        if (finished && !loop && onAnimationComplete) {
          runOnJS(onAnimationComplete)();
        }
      }
    );

    rotation.value = withDelay(delay, loop ? withRepeat(animation, -1, false) : animation);

    return () => {
      cancelAnimation(rotation);
    };
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * RotateIn Component
 * Rotates element in with fade effect
 */
export const RotateIn: React.FC<BaseRotateProps> = ({
  children,
  degrees = 90,
  duration = 400,
  delay = 0,
  direction = 'clockwise',
  easing = 'ease-out',
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (onAnimationStart) onAnimationStart();

    progress.value = withDelay(
      delay,
      withTiming(
        1,
        {
          duration,
          easing: getEasing(easing),
        },
        (finished) => {
          'worklet';
          if (finished && onAnimationComplete) runOnJS(onAnimationComplete)();
        }
      )
    );

    opacity.value = withDelay(delay, withTiming(1, { duration: duration * 0.6 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const startDeg = direction === 'clockwise' ? -degrees : degrees;
    const rotation = interpolate(progress.value, [0, 1], [startDeg, 0]);

    return {
      transform: [{ rotate: `${rotation}deg` }],
      opacity: opacity.value,
    };
  });

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * RotateOut Component
 * Rotates element out with fade effect
 */
export const RotateOut: React.FC<BaseRotateProps> = ({
  children,
  degrees = 90,
  duration = 400,
  delay = 0,
  direction = 'clockwise',
  easing = 'ease-in',
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (onAnimationStart) onAnimationStart();

    progress.value = withDelay(
      delay,
      withTiming(
        1,
        {
          duration,
          easing: getEasing(easing),
        },
        (finished) => {
          'worklet';
          if (finished && onAnimationComplete) runOnJS(onAnimationComplete)();
        }
      )
    );

    opacity.value = withDelay(delay + duration * 0.2, withTiming(0, { duration: duration * 0.8 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const endDeg = direction === 'clockwise' ? degrees : -degrees;
    const rotation = interpolate(progress.value, [0, 1], [0, endDeg]);

    return {
      transform: [{ rotate: `${rotation}deg` }],
      opacity: opacity.value,
    };
  });

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * SpinningLoader Component
 * Continuous spinning animation for loaders
 */
export const SpinningLoader: React.FC<BaseRotateProps> = ({
  children,
  duration = 1000,
  direction = 'clockwise',
  style,
  testID,
  ...rest
}) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    const toValue = direction === 'clockwise' ? 360 : -360;
    rotation.value = withRepeat(
      withTiming(toValue, {
        duration,
        easing: Easing.linear,
      }),
      -1,
      false
    );

    return () => {
      cancelAnimation(rotation);
    };
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${rotation.value}deg`,
      },
    ],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * RotateToggle Component
 * Toggles rotation based on prop
 */
export const RotateToggle: React.FC<RotateToggleProps> = ({
  children,
  rotating,
  degrees = 360,
  duration = 1000,
  direction = 'clockwise',
  easing = 'linear',
  style,
  testID,
  ...rest
}) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (rotating) {
      const toValue = direction === 'clockwise' ? 360 : -360;
      rotation.value = withRepeat(
        withTiming(toValue, {
          duration,
          easing: getEasing(easing),
        }),
        -1,
        false
      );
    } else {
      cancelAnimation(rotation);
      // Smoothly return to 0 (or closest 0 mod 360)
      const currentRotation = rotation.value;
      const rotations = Math.round(currentRotation / 360);
      const target = rotations * 360;

      rotation.value = withTiming(target, { duration: 300 });
    }
  }, [rotating]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${rotation.value}deg`,
      },
    ],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

// Export all components
export default {
  Rotate,
  RotateIn,
  RotateOut,
  SpinningLoader,
  RotateToggle,
};
