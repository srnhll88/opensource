// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
/**
 * @fileoverview Pulse Animation Effect Component
 * @module animations/effects/Pulse
 *
 * Provides pulse animation with scale and opacity variation.
 * Uses React Native Reanimated.
 *
 * @example
 * ```tsx
 * <Pulse infinite={true} duration={1000}>
 *   <Icon name="heart" />
 * </Pulse>
 * ```
 */

import React, { useEffect, ReactNode } from 'react';
import { View, ViewStyle, StyleProp, StyleSheet } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  cancelAnimation,
  interpolate,
} from 'react-native-reanimated';

// Types
interface PulseProps {
  children: ReactNode;
  duration?: number;
  minScale?: number;
  maxScale?: number;
  infinite?: boolean;
  delay?: number;
  useOpacity?: boolean;
  minOpacity?: number;
  maxOpacity?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface PulseIndicatorProps {
  color?: string;
  size?: number;
  duration?: number;
  pulseMaxSize?: number;
  numPulses?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Pulse Component
 * Basic pulse animation for any element
 */
export const Pulse: React.FC<PulseProps> = ({
  children,
  duration = 1000,
  minScale = 1,
  maxScale = 1.1,
  infinite = true,
  delay = 0,
  useOpacity = false,
  minOpacity = 0.7,
  maxOpacity = 1,
  style,
  testID,
}) => {
  const scale = useSharedValue(minScale);
  const opacity = useSharedValue(maxOpacity);

  useEffect(() => {
    const scaleAnim = withSequence(
      withTiming(maxScale, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
      withTiming(minScale, { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
    );

    const opacityAnim = withSequence(
      withTiming(minOpacity, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
      withTiming(maxOpacity, { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
    );

    const finalScaleAnim = infinite ? withRepeat(scaleAnim, -1, false) : scaleAnim;
    const finalOpacityAnim = infinite ? withRepeat(opacityAnim, -1, false) : opacityAnim;

    scale.value = withDelay(delay, finalScaleAnim);
    if (useOpacity) {
      opacity.value = withDelay(delay, finalOpacityAnim);
    }

    return () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [duration, minScale, maxScale, infinite, delay, useOpacity, minOpacity, maxOpacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: useOpacity ? opacity.value : 1,
  }));

  return (
    <Reanimated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Reanimated.View>
  );
};

/**
 * Single Pulse Circle for Indicator
 */
const PulseCircle: React.FC<{
  size: number;
  color: string;
  duration: number;
  delay: number;
  maxScale: number;
}> = ({ size, color, duration, delay, maxScale }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.ease) }), -1, false)
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, maxScale]) }],
    opacity: interpolate(progress.value, [0, 1], [1, 0]),
  }));

  return (
    <Reanimated.View
      style={[
        styles.pulseCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
};

/**
 * PulseIndicator Component
 * Creates multiple expanding circles for loading/radar effect
 */
export const PulseIndicator: React.FC<PulseIndicatorProps> = ({
  color = '#007AFF',
  size = 100,
  duration = 2000,
  pulseMaxSize = 2,
  numPulses = 3,
  delay = 0,
  style,
}) => {
  const pulses = Array.from({ length: numPulses }).map((_, i) => i);

  return (
    <View style={[styles.pulseIndicatorContainer, { width: size, height: size }, style]}>
      {pulses.map((index) => (
        <PulseCircle
          key={index}
          size={size}
          color={color}
          duration={duration}
          maxScale={pulseMaxSize}
          delay={delay + (duration / numPulses) * index}
        />
      ))}
    </View>
  );
};

/**
 * Heartbeat Component
 */
export const Heartbeat: React.FC<{
  children: ReactNode;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ children, duration = 1000, style }) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: duration * 0.15, easing: Easing.ease }),
        withTiming(1, { duration: duration * 0.1, easing: Easing.ease }),
        withTiming(1.15, { duration: duration * 0.15, easing: Easing.ease }),
        withTiming(1, { duration: duration * 0.6, easing: Easing.ease })
      ),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>;
};

/**
 * BreathingEffect Component
 */
export const BreathingEffect: React.FC<PulseProps> = ({
  children,
  duration = 3000,
  minScale = 0.95,
  maxScale = 1.05,
  minOpacity = 0.5,
  maxOpacity = 1,
  style,
}) => {
  const scale = useSharedValue(minScale);
  const opacity = useSharedValue(maxOpacity);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(maxScale, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(minScale, { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true // reverse
    );

    opacity.value = withRepeat(
      withSequence(
        withTiming(minOpacity, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(maxOpacity, { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true // reverse
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>;
};

/**
 * AttentionSeeker Component
 */
export const AttentionSeeker: React.FC<{
  children: ReactNode;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ children, duration = 800, style }) => {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: duration * 0.5 }),
        withTiming(1, { duration: duration * 0.5 })
      ),
      -1,
      false
    );
    rotate.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: duration * 0.25 }),
        withTiming(5, { duration: duration * 0.25 }),
        withTiming(0, { duration: duration * 0.5 })
      ),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>;
};

const styles = StyleSheet.create({
  pulseIndicatorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseCircle: {
    position: 'absolute',
  },
});

export default {
  Pulse,
  PulseIndicator,
  Heartbeat,
  BreathingEffect,
  AttentionSeeker,
};
