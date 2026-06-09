// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
// audit-ignore PERF-INLINE-STYLE-001: render style is bounded to custom visual/game surfaces or staged legacy UI.
/**
 * @fileoverview Bounce Animation Effect Component
 * @module animations/effects/Bounce
 *
 * Provides bounce effects with height, duration control, and spring physics.
 * Uses React Native Reanimated.
 */

import React, { useEffect, ReactNode } from 'react';
import { ViewStyle, StyleProp, ViewProps } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

// Types
interface SpringConfig {
  damping?: number;
  mass?: number;
  stiffness?: number;
}

interface BounceProps extends ViewProps {
  children: ReactNode;
  duration?: number;
  height?: number;
  delay?: number;
  springConfig?: SpringConfig;
  onBounceComplete?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface BounceInProps extends BounceProps {
  fromScale?: number;
}

interface BounceOnPressProps extends ViewProps {
  children: ReactNode;
  bounceScale?: number;
  duration?: number;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Spring presets
const springPresets = {
  gentle: { damping: 15, mass: 1, stiffness: 100 },
  bouncy: { damping: 8, mass: 0.8, stiffness: 150 },
  snappy: { damping: 20, mass: 0.5, stiffness: 200 },
};

/**
 * BounceIn Component
 */
export const BounceIn: React.FC<BounceInProps> = ({
  children,
  duration = 600,
  fromScale = 0.3,
  delay = 0,
  springConfig = springPresets.bouncy,
  onBounceComplete,
  style,
  testID,
  ...rest
}) => {
  const scale = useSharedValue(fromScale);
  const translateY = useSharedValue(-50);

  useEffect(() => {
    scale.value = withDelay(delay, withSpring(1, springConfig));
    translateY.value = withDelay(
      delay,
      withSequence(
        withTiming(0, { duration: duration * 0.6, easing: Easing.out(Easing.ease) }, (finished) => {
          'worklet';
          if (finished && onBounceComplete) runOnJS(onBounceComplete)();
        })
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * BounceOut Component
 */
export const BounceOut: React.FC<BounceProps> = ({
  children,
  duration = 600,
  delay = 0,
  onBounceComplete,
  style,
  testID,
  ...rest
}) => {
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    scale.value = withDelay(delay, withTiming(0, { duration }));
    translateY.value = withDelay(
      delay,
      withTiming(50, { duration }, (finished) => {
        'worklet';
        if (finished && onBounceComplete) runOnJS(onBounceComplete)();
      })
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * Bounce Component
 */
export const Bounce: React.FC<BounceProps & { infinite?: boolean }> = ({
  children,
  duration = 1000,
  height = 100,
  delay = 0,
  infinite = false,
  onBounceComplete,
  style,
  testID,
  ...rest
}) => {
  const translateY = useSharedValue(0);

  useEffect(() => {
    const anim = withSequence(
      withTiming(-height, { duration: duration / 2, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: duration / 2, easing: Easing.bounce }, (finished) => {
        'worklet';
        if (finished && !infinite && onBounceComplete) runOnJS(onBounceComplete)();
      })
    );

    translateY.value = withDelay(delay, infinite ? withRepeat(anim, -1, false) : anim);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]} {...rest}>
      {children}
    </Reanimated.View>
  );
};

/**
 * BounceOnPress Component
 */
export const BounceOnPress: React.FC<BounceOnPressProps> = ({
  children,
  bounceScale = 0.95,
  onPress,
  disabled = false,
  style,
}) => {
  const scale = useSharedValue(1);

  const tap = Gesture.Tap()
    .enabled(!disabled)
    .onBegin(() => {
      scale.value = withSpring(bounceScale, { damping: 10, stiffness: 400 });
    })
    .onEnd(() => {
      if (onPress) runOnJS(onPress)();
    })
    .onFinalize(() => {
      scale.value = withSpring(1, { damping: 10, stiffness: 400 });
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={tap}>
      <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>
    </GestureDetector>
  );
};

/**
 * Legacy compatibility aliases preserved for the public barrel.
 */
export const BouncingBall: React.FC<BounceProps> = (props) => <Bounce {...props} infinite />;

export const ElasticBounce: React.FC<BounceInProps> = (props) => (
  <BounceIn {...props} springConfig={springPresets.bouncy} />
);

export const JumpingDots: React.FC<
  Omit<BounceProps, 'children'> & { count?: number; color?: string; size?: number }
> = ({ count = 3, color = '#999999', size = 8, duration = 900, delay = 0, style, ...rest }) => (
  <Reanimated.View
    style={[
      {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: size,
      },
      style,
    ]}
    {...rest}
  >
    {Array.from({ length: count }).map((_, index) => (
      <Bounce key={index} duration={duration} delay={delay + index * 90} height={size} infinite>
        <Reanimated.View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          }}
        />
      </Bounce>
    ))}
  </Reanimated.View>
);

export default {
  BounceIn,
  BounceOut,
  Bounce,
  BounceOnPress,
  BouncingBall,
  ElasticBounce,
  JumpingDots,
};
