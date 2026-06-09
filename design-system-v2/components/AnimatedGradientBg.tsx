/**
 * Design System V2 - AnimatedGradientBg Component
 *
 * Slowly animated gradient backgrounds for premium screens.
 *
 * Features:
 * - Smooth color cycling between gradient stops
 * - Multiple animation modes (shift, breathe, aurora)
 * - Configurable speed and direction
 * - Respects reduced motion preference
 * - Token-based gradient presets
 * - Low CPU usage (optimized timing)
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useEffect, useMemo } from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { gradients, GradientName } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type AnimationMode = 'shift' | 'breathe' | 'pulse';

export interface AnimatedGradientBgProps {
  /** Gradient preset name */
  gradient?: GradientName;
  /** Custom gradient colors (overrides preset) */
  colors?: string[];
  /** Second set of colors to animate between */
  toColors?: string[];
  /** Animation mode */
  mode?: AnimationMode;
  /** Animation duration in ms (one full cycle) */
  duration?: number;
  /** Gradient direction */
  direction?: 'horizontal' | 'vertical' | 'diagonal' | 'radial';
  /** Whether animation is running */
  animated?: boolean;
  /** Border radius */
  borderRadius?: number;
  /** Fill absolute container */
  fill?: boolean;
  /** Style override */
  style?: ViewStyle;
  /** Children to render on top */
  children?: React.ReactNode;
}

// ============================================================================
// DIRECTION CONFIGS
// ============================================================================

const directionConfigs = {
  horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  radial: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
};

// ============================================================================
// DEFAULT COLOR SETS
// ============================================================================

const defaultColorSets: Record<AnimationMode, { from: string[]; to: string[] }> = {
  shift: {
    from: ['#6366F1', '#8B5CF6', '#A78BFA'],
    to: ['#8B5CF6', '#A78BFA', '#6366F1'],
  },
  breathe: {
    from: ['#6366F1', '#818CF8'],
    to: ['#4F46E5', '#6366F1'],
  },
  pulse: {
    from: ['#6366F1', '#8B5CF6'],
    to: ['#4338CA', '#6D28D9'],
  },
};

// ============================================================================
// COMPONENT
// ============================================================================

export const AnimatedGradientBg: React.FC<AnimatedGradientBgProps> = ({
  gradient,
  colors: customColors,
  toColors: customToColors,
  mode = 'shift',
  duration = 4000,
  direction = 'diagonal',
  animated = true,
  borderRadius = 0,
  fill = false,
  style,
  children,
}) => {
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const progress = useSharedValue(0);
  const shouldAnimate = animated && !reduceMotion && !screenReader;

  // Resolve colors
  const fromColors = useMemo(() => {
    if (customColors) return customColors;
    if (gradient) return (gradients[gradient] || gradients.primary) as unknown as string[];
    return defaultColorSets[mode].from;
  }, [customColors, gradient, mode]);

  const toColors = useMemo(() => {
    if (customToColors) return customToColors;
    // Create a shifted version of from colors
    if (fromColors.length >= 2) {
      return [...fromColors.slice(1), fromColors[0]];
    }
    return defaultColorSets[mode].to;
  }, [customToColors, fromColors, mode]);

  // Animation
  useEffect(() => {
    if (!shouldAnimate) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }

    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration, easing: Easing.inOut(Easing.ease) })
      ),
      -1, // infinite
      false
    );

    return () => {
      cancelAnimation(progress);
    };
  }, [duration, progress, shouldAnimate]);

  // Reanimated opacity crossfade between base and overlay gradients.
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const dirConfig = directionConfigs[direction];

  const containerStyle = useMemo(
    (): ViewStyle => ({
      borderRadius,
      overflow: 'hidden' as const,
      ...(fill ? StyleSheet.absoluteFillObject : {}),
    }),
    [borderRadius, fill]
  );

  return (
    <Reanimated.View style={[containerStyle, style]}>
      {/* Base gradient */}
      <LinearGradient
        colors={fromColors as any}
        start={dirConfig.start}
        end={dirConfig.end}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* Animated overlay gradient */}
      {shouldAnimate && (
        <Reanimated.View
          style={[StyleSheet.absoluteFill, fadeStyle]}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <LinearGradient
            colors={toColors as any}
            start={dirConfig.start}
            end={dirConfig.end}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </Reanimated.View>
      )}
      {children}
    </Reanimated.View>
  );
};

// ============================================================================
// PRESETS
// ============================================================================

export const AuroraGradient: React.FC<Omit<AnimatedGradientBgProps, 'colors' | 'toColors'>> = (
  props
) => (
  <AnimatedGradientBg
    colors={['#06B6D4', '#8B5CF6', '#EC4899']}
    toColors={['#8B5CF6', '#EC4899', '#06B6D4']}
    duration={6000}
    {...props}
  />
);

export const SunsetGradient: React.FC<Omit<AnimatedGradientBgProps, 'colors' | 'toColors'>> = (
  props
) => (
  <AnimatedGradientBg
    colors={['#F59E0B', '#EF4444', '#EC4899']}
    toColors={['#EF4444', '#EC4899', '#F59E0B']}
    duration={5000}
    {...props}
  />
);

export const OceanGradient: React.FC<Omit<AnimatedGradientBgProps, 'colors' | 'toColors'>> = (
  props
) => (
  <AnimatedGradientBg
    colors={['#0EA5E9', '#06B6D4', '#14B8A6']}
    toColors={['#06B6D4', '#14B8A6', '#0EA5E9']}
    duration={5000}
    {...props}
  />
);

export default AnimatedGradientBg;
