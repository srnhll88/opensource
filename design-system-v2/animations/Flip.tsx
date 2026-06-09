/**
 * @fileoverview 3D Flip Animation Components
 * @module animations/Flip
 *
 * Provides 3D flip animations with horizontal/vertical flip and perspective control.
 * Creates realistic card flip effects with customizable perspective.
 * Uses React Native Reanimated for high-performance animations.
 *
 * @example
 * ```tsx
 * <FlipCard
 *   isFlipped={showBack}
 *   direction="horizontal"
 *   perspective={1000}
 *   front={<CardFront />}
 *   back={<CardBack />}
 * />
 *
 * <FlipIn direction="vertical" duration={600}>
 *   <View>{content}</View>
 * </FlipIn>
 * ```
 */

import React, { useEffect, ReactNode } from 'react';
import { ViewStyle, StyleProp, ViewProps, View, StyleSheet } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolate,
  Extrapolate,
  runOnJS,
} from 'react-native-reanimated';

// Types
type FlipDirection = 'horizontal' | 'vertical';
type EasingFunction = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

interface SpringConfig {
  damping?: number;
  mass?: number;
  stiffness?: number;
  overshootClamping?: boolean;
  restDisplacementThreshold?: number;
  restSpeedThreshold?: number;
}

interface BaseFlipProps extends ViewProps {
  children: ReactNode;
  direction?: FlipDirection;
  duration?: number;
  delay?: number;
  perspective?: number;
  easing?: EasingFunction;
  springConfig?: SpringConfig;
  useSpring?: boolean;
  useNativeDriver?: boolean;
  reducedMotionFallback?: boolean;
  onAnimationComplete?: () => void;
  onAnimationStart?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface FlipCardProps extends Omit<BaseFlipProps, 'children'> {
  front: ReactNode;
  back: ReactNode;
  isFlipped: boolean;
  flipOnTouch?: boolean;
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
      return Easing.inOut(Easing.ease);
  }
};

// Default spring configurations
const springPresets = {
  gentle: { damping: 20, stiffness: 100 },
  bouncy: { damping: 10, stiffness: 150 },
  snappy: { damping: 25, stiffness: 200 },
  stiff: { damping: 30, stiffness: 300 },
};

/**
 * FlipIn Component
 * Flips element in with 3D effect
 */
export const FlipIn: React.FC<BaseFlipProps> = ({
  children,
  direction = 'horizontal',
  duration = 600,
  delay = 0,
  perspective = 1000,
  easing = 'ease-out',
  springConfig = springPresets.snappy,
  useSpring = false,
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

    const animConfig = useSpring ? { ...springConfig } : { duration, easing: getEasing(easing) };

    const animFn = useSpring ? withSpring : withTiming;

    progress.value = withDelay(
      delay,
      animFn(1, animConfig as any, (finished) => {
        if (finished && onAnimationComplete) runOnJS(onAnimationComplete)();
      })
    );

    opacity.value = withDelay(delay, withTiming(1, { duration: duration * 0.6 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const rotateValue = interpolate(progress.value, [0, 1], [90, 0]);

    const transform = [];
    if (perspective) transform.push({ perspective });

    if (direction === 'horizontal') {
      transform.push({ rotateY: `${rotateValue}deg` });
    } else {
      transform.push({ rotateX: `${rotateValue}deg` });
    }

    return {
      transform,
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
 * FlipOut Component
 * Flips element out with 3D effect
 */
export const FlipOut: React.FC<BaseFlipProps> = ({
  children,
  direction = 'horizontal',
  duration = 600,
  delay = 0,
  perspective = 1000,
  easing = 'ease-in',
  springConfig = springPresets.gentle,
  useSpring = false,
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

    const animConfig = useSpring ? { ...springConfig } : { duration, easing: getEasing(easing) };

    const animFn = useSpring ? withSpring : withTiming;

    progress.value = withDelay(
      delay,
      animFn(1, animConfig as any, (finished) => {
        if (finished && onAnimationComplete) runOnJS(onAnimationComplete)();
      })
    );

    opacity.value = withDelay(delay + duration * 0.2, withTiming(0, { duration: duration * 0.8 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const rotateValue = interpolate(progress.value, [0, 1], [0, -90]);

    const transform = [];
    if (perspective) transform.push({ perspective });

    if (direction === 'horizontal') {
      transform.push({ rotateY: `${rotateValue}deg` });
    } else {
      transform.push({ rotateX: `${rotateValue}deg` });
    }

    return {
      transform,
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
 * FlipCard Component
 * Interactive card with front and back faces
 */
export const FlipCard: React.FC<FlipCardProps> = ({
  front,
  back,
  isFlipped,
  flipOnTouch = false,
  direction = 'horizontal',
  duration = 800,
  delay = 0,
  perspective = 1000,
  easing = 'ease-in-out',
  springConfig = springPresets.snappy,
  useSpring = false,
  onAnimationComplete,
  onAnimationStart,
  style,
  testID,
  ...rest
}) => {
  const flipProgress = useSharedValue(isFlipped ? 1 : 0);
  const [internalFlipped, setInternalFlipped] = React.useState(isFlipped);

  useEffect(() => {
    if (isFlipped !== internalFlipped) {
      setInternalFlipped(isFlipped);
      animate(isFlipped);
    }
  }, [isFlipped]);

  const animate = (toFlipped: boolean) => {
    if (onAnimationStart) onAnimationStart();

    const animConfig = useSpring ? { ...springConfig } : { duration, easing: getEasing(easing) };

    const animFn = useSpring ? withSpring : withTiming;

    flipProgress.value = withDelay(
      delay,
      animFn(toFlipped ? 1 : 0, animConfig as any, (finished) => {
        if (finished && onAnimationComplete) runOnJS(onAnimationComplete)();
      })
    );
  };

  const handlePress = () => {
    if (flipOnTouch) {
      const newFlipped = !internalFlipped;
      setInternalFlipped(newFlipped);
      animate(newFlipped);
    }
  };

  const frontStyle = useAnimatedStyle(() => {
    const rotateValue = interpolate(flipProgress.value, [0, 1], [0, 180]);
    const opacityValue = interpolate(flipProgress.value, [0, 0.5, 0.5, 1], [1, 1, 0, 0]);

    const transform = [];
    if (perspective) transform.push({ perspective });

    if (direction === 'horizontal') {
      transform.push({ rotateY: `${rotateValue}deg` });
    } else {
      transform.push({ rotateX: `${rotateValue}deg` });
    }

    return {
      transform,
      opacity: opacityValue,
      zIndex: flipProgress.value < 0.5 ? 1 : 0,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateValue = interpolate(flipProgress.value, [0, 1], [180, 360]);
    const opacityValue = interpolate(flipProgress.value, [0, 0.5, 0.5, 1], [0, 0, 1, 1]);

    const transform = [];
    if (perspective) transform.push({ perspective });

    if (direction === 'horizontal') {
      transform.push({ rotateY: `${rotateValue}deg` });
    } else {
      transform.push({ rotateX: `${rotateValue}deg` });
    }

    return {
      transform,
      opacity: opacityValue,
      zIndex: flipProgress.value >= 0.5 ? 1 : 0,
    };
  });

  return (
    <View
      testID={testID}
      style={style}
      onTouchEnd={flipOnTouch ? handlePress : undefined}
      {...rest}
    >
      <Reanimated.View
        style={[StyleSheet.absoluteFillObject, { backfaceVisibility: 'hidden' }, frontStyle]}
      >
        {front}
      </Reanimated.View>
      <Reanimated.View
        style={[StyleSheet.absoluteFillObject, { backfaceVisibility: 'hidden' }, backStyle]}
      >
        {back}
      </Reanimated.View>
    </View>
  );
};

/**
 * Flip3D Component
 * Wrapper for simple 3D flips
 */
export const Flip3D: React.FC<BaseFlipProps & { isFlipped: boolean }> = ({
  children,
  isFlipped,
  direction = 'horizontal',
  duration = 800,
  perspective = 1000,
  style,
  testID,
  ...rest
}) => {
  const rotation = useSharedValue(isFlipped ? 180 : 0);

  useEffect(() => {
    rotation.value = withTiming(isFlipped ? 180 : 0, {
      duration,
      easing: Easing.inOut(Easing.ease),
    });
  }, [isFlipped]);

  const animatedStyle = useAnimatedStyle(() => {
    const rotateValue = interpolate(rotation.value, [0, 180], [0, 180], Extrapolate.CLAMP);

    const transform = [];
    if (perspective) transform.push({ perspective });

    if (direction === 'horizontal') {
      transform.push({ rotateY: `${rotateValue}deg` });
    } else {
      transform.push({ rotateX: `${rotateValue}deg` });
    }

    return { transform };
  });

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

// Export all components
export default {
  FlipIn,
  FlipOut,
  FlipCard,
  Flip3D,
  springPresets,
};
