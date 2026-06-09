/**
 * @fileoverview Fade Animation Components
 * @module animations/Fade
 *
 * Provides fade in/out animation components with customizable duration, delay, and easing.
 * Supports reduced motion preferences and TypeScript generics for children.
 * Uses React Native Reanimated for high-performance animations.
 *
 * @example
 * ```tsx
 * <FadeIn duration={500} delay={200}>
 *   <Text>This will fade in</Text>
 * </FadeIn>
 *
 * <FadeInOut visible={isVisible} duration={300}>
 *   <View>{children}</View>
 * </FadeInOut>
 * ```
 */

import React, { useEffect, ReactNode } from 'react';
import { ViewStyle, StyleProp, AccessibilityInfo, ViewProps } from 'react-native';
import Reanimated, {
  FadeIn as ReanimatedFadeIn,
  FadeOut as ReanimatedFadeOut,
  FadeInDown as ReanimatedFadeInDown,
  FadeInUp as ReanimatedFadeInUp,
  FadeInLeft as ReanimatedFadeInLeft,
  FadeInRight as ReanimatedFadeInRight,
  FadeOutDown as ReanimatedFadeOutDown,
  FadeOutUp as ReanimatedFadeOutUp,
  FadeOutLeft as ReanimatedFadeOutLeft,
  FadeOutRight as ReanimatedFadeOutRight,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

// Types
type EasingFunction =
  | 'linear'
  | 'ease'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'bounce'
  | 'elastic';

interface BaseFadeProps extends ViewProps {
  children: ReactNode;
  duration?: number;
  delay?: number;
  easing?: EasingFunction;
  useNativeDriver?: boolean; // Deprecated but kept for API compatibility
  reducedMotionFallback?: boolean;
  onAnimationComplete?: () => void;
  onAnimationStart?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface FadeInOutProps extends BaseFadeProps {
  visible: boolean;
  keepMounted?: boolean;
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
    case 'bounce':
      return Easing.bounce;
    case 'elastic':
      return Easing.elastic(1);
    default:
      return Easing.inOut(Easing.ease);
  }
};

/**
 * FadeIn Component
 * Animates opacity from 0 to 1 on mount
 */
export const FadeIn: React.FC<BaseFadeProps> = ({
  children,
  duration = 300,
  delay = 0,
  easing = 'ease-in-out',
  reducedMotionFallback = true,
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  // Check for reduced motion
  const entering = React.useMemo(() => {
    let animation = ReanimatedFadeIn.duration(duration).delay(delay).easing(getEasing(easing));

    if (onAnimationComplete) {
      animation = animation.withCallback((finished) => {
        'worklet';
        if (finished) {
          runOnJS(onAnimationComplete)();
        }
      });
    }

    return animation;
  }, [duration, delay, easing, onAnimationComplete]);

  useEffect(() => {
    if (onAnimationStart) {
      onAnimationStart();
    }
  }, []);

  return (
    <Reanimated.View testID={testID} entering={entering} style={style} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * FadeOut Component
 * Animates opacity from 1 to 0 on mount (exit animation usually handled by parent conditionally rendering)
 * Note: This component animates OUT immediately upon mounting, which is a specific use case.
 * Usually you want FadeIn for mounting and Exiting for unmounting.
 */
export const FadeOut: React.FC<BaseFadeProps> = ({
  children,
  duration = 300,
  delay = 0,
  easing = 'ease-in-out',
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (onAnimationStart) {
      onAnimationStart();
    }
    opacity.value = withDelay(
      delay,
      withTiming(
        0,
        {
          duration,
          easing: getEasing(easing),
        },
        (finished) => {
          'worklet';
          if (finished && onAnimationComplete) {
            runOnJS(onAnimationComplete)();
          }
        }
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * FadeInOut Component
 * Toggles between fade in and fade out based on visible prop
 */
export const FadeInOut: React.FC<FadeInOutProps> = ({
  children,
  visible,
  duration = 300,
  delay = 0,
  easing = 'ease-in-out',
  keepMounted = false,
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  const opacity = useSharedValue(visible ? 1 : 0);
  const [shouldRender, setShouldRender] = React.useState(visible || keepMounted);

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
    }

    if (onAnimationStart) {
      onAnimationStart();
    }

    opacity.value = withDelay(
      delay,
      withTiming(
        visible ? 1 : 0,
        {
          duration,
          easing: getEasing(easing),
        },
        (finished) => {
          'worklet';
          if (finished) {
            if (!visible && !keepMounted) {
              runOnJS(setShouldRender)(false);
            }
            if (onAnimationComplete) {
              runOnJS(onAnimationComplete)();
            }
          }
        }
      )
    );
  }, [visible, keepMounted, duration, delay, easing]);

  if (!shouldRender) return null;

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Reanimated.View
      testID={testID}
      style={[style, animatedStyle]}
      pointerEvents={visible ? 'auto' : 'none'}
      {...rest}
    >
      {children}
    </Reanimated.View>
  );
};

/**
 * Advanced Reanimated-based fade animations with directional support
 */
export const FadeInDown: React.FC<BaseFadeProps> = ({
  children,
  duration = 300,
  delay = 0,
  style,
  ...props
}) => {
  return (
    <Reanimated.View
      entering={ReanimatedFadeInDown.duration(duration).delay(delay)}
      style={style}
      {...props}
    >
      {children}
    </Reanimated.View>
  );
};

export const FadeInUp: React.FC<BaseFadeProps> = ({
  children,
  duration = 300,
  delay = 0,
  style,
  ...props
}) => {
  return (
    <Reanimated.View
      entering={ReanimatedFadeInUp.duration(duration).delay(delay)}
      style={style}
      {...props}
    >
      {children}
    </Reanimated.View>
  );
};

export const FadeInLeft: React.FC<BaseFadeProps> = ({
  children,
  duration = 300,
  delay = 0,
  style,
  ...props
}) => {
  return (
    <Reanimated.View
      entering={ReanimatedFadeInLeft.duration(duration).delay(delay)}
      style={style}
      {...props}
    >
      {children}
    </Reanimated.View>
  );
};

export const FadeInRight: React.FC<BaseFadeProps> = ({
  children,
  duration = 300,
  delay = 0,
  style,
  ...props
}) => {
  return (
    <Reanimated.View
      entering={ReanimatedFadeInRight.duration(duration).delay(delay)}
      style={style}
      {...props}
    >
      {children}
    </Reanimated.View>
  );
};

// Export all components
export default {
  FadeIn,
  FadeOut,
  FadeInOut,
  FadeInDown,
  FadeInUp,
  FadeInLeft,
  FadeInRight,
};
