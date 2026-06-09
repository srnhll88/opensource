// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
/**
 * Design System V2 - Shimmer Animation Component
 *
 * Premium shimmer/skeleton loading effect with customizable direction and colors.
 *
 * Features:
 * - 4 wave directions (left, right, up, down)
 * - Customizable shimmer colors
 * - Configurable speed and intensity
 * - Multiple shimmer variants
 * - Theme-aware colors
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect } from 'react';
import { View, ViewStyle, StyleProp, ViewProps, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { spacing, borderRadius } from '../tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================================
// TYPES
// ============================================================================

export type ShimmerDirection = 'left' | 'right' | 'up' | 'down';
export type ShimmerVariant = 'default' | 'subtle' | 'intense' | 'rainbow';
type GradientColorTuple = [string, string, ...string[]];

export interface ShimmerProps extends ViewProps {
  /** Children to wrap with shimmer */
  children?: React.ReactNode;
  /** Shimmer direction */
  direction?: ShimmerDirection;
  /** Animation duration in ms */
  duration?: number;
  /** Delay between loops */
  delay?: number;
  /** Shimmer intensity (0-1) */
  intensity?: number;
  /** Custom shimmer colors */
  colors?: string[];
  /** Shimmer variant */
  variant?: ShimmerVariant;
  /** Width of shimmer element */
  width?: number | string;
  /** Height of shimmer element */
  height?: number;
  /** Border radius */
  radius?: number | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** Pause animation */
  paused?: boolean;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export interface ShimmerPlaceholderProps extends ShimmerProps {
  /** Placeholder type */
  type?: 'text' | 'title' | 'avatar' | 'thumbnail' | 'card' | 'button';
  /** Number of lines for text type */
  lines?: number;
}

// ============================================================================
// SHIMMER BASE COMPONENT
// ============================================================================

export const Shimmer: React.FC<ShimmerProps> = ({
  children,
  direction = 'right',
  duration = 1500,
  delay = 0,
  intensity = 0.5,
  colors,
  variant = 'default',
  width = '100%',
  height = 20,
  radius = 'md',
  paused = false,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const translateValue = useSharedValue(-1);

  // Get border radius value
  const getBorderRadius = (): number => {
    if (typeof radius === 'number') return radius;
    const radiusMap = {
      sm: borderRadius.sm,
      md: borderRadius.md,
      lg: borderRadius.lg,
      xl: borderRadius.xl,
      full: borderRadius.full,
    };
    return radiusMap[radius] || borderRadius.md;
  };

  // Get shimmer colors based on variant
  const getShimmerColors = (): GradientColorTuple => {
    if (colors && colors.length >= 2) {
      return [colors[0]!, colors[1]!, ...colors.slice(2)];
    }

    const baseColor = theme.colors.surface.tertiary;
    const highlightColor = theme.colors.surface.secondary;

    switch (variant) {
      case 'subtle':
        return [baseColor, highlightColor, baseColor];
      case 'intense':
        return [baseColor, theme.colors.surface.primary, baseColor];
      case 'rainbow':
        return [baseColor, '#6366F1', '#8B5CF6', '#EC4899', baseColor];
      default:
        return [baseColor, highlightColor, baseColor];
    }
  };

  // Animation
  useEffect(() => {
    if (paused) return;

    translateValue.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );
  }, [paused, duration, delay]);

  // Animated style based on direction
  const animatedStyle = useAnimatedStyle(() => {
    const isHorizontal = direction === 'left' || direction === 'right';
    const isReverse = direction === 'left' || direction === 'up';
    const translateRange: [number, number] = isHorizontal
      ? [-SCREEN_WIDTH, SCREEN_WIDTH]
      : [-200, 200];
    const outputRange: [number, number] = isReverse
      ? [translateRange[1], translateRange[0]]
      : translateRange;

    const translate = interpolate(translateValue.value, [-1, 1], outputRange);

    return {
      transform: isHorizontal ? [{ translateX: translate }] : [{ translateY: translate }],
    };
  });

  const shimmerColors = getShimmerColors();
  const gradientStart =
    direction === 'right' || direction === 'down' ? { x: 0, y: 0 } : { x: 1, y: 1 };
  const gradientEnd =
    direction === 'right' || direction === 'down' ? { x: 1, y: 0 } : { x: 0, y: 0 };

  if (direction === 'up' || direction === 'down') {
    gradientStart.x = 0;
    gradientStart.y = direction === 'down' ? 0 : 1;
    gradientEnd.x = 0;
    gradientEnd.y = direction === 'down' ? 1 : 0;
  }

  return (
    <View
      style={[
        {
          width: typeof width === 'number' ? width : undefined,
          height,
          borderRadius: getBorderRadius(),
          backgroundColor: theme.colors.surface.tertiary,
          overflow: 'hidden',
        },
        typeof width === 'string' && { width: width as any },
        style,
      ]}
      {...rest}
    >
      {children}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: intensity,
          },
          animatedStyle,
        ]}
      >
        <LinearGradient
          colors={shimmerColors}
          start={gradientStart}
          end={gradientEnd}
          style={{ flex: 1, width: SCREEN_WIDTH * 2 }}
        />
      </Animated.View>
    </View>
  );
};

// ============================================================================
// SHIMMER PLACEHOLDER COMPONENT
// ============================================================================

export const ShimmerPlaceholder: React.FC<ShimmerPlaceholderProps> = ({
  type = 'text',
  lines = 3,
  ...props
}) => {
  const { theme } = useTheme();

  switch (type) {
    case 'title':
      return <Shimmer {...props} height={28} width="70%" radius="md" />;

    case 'avatar':
      return <Shimmer {...props} height={48} width={48} radius="full" />;

    case 'thumbnail':
      return <Shimmer {...props} height={120} width="100%" radius="lg" />;

    case 'card':
      return (
        <View style={{ gap: spacing[3] }}>
          <Shimmer {...props} height={160} width="100%" radius="xl" />
          <Shimmer {...props} height={20} width="80%" radius="md" />
          <Shimmer {...props} height={16} width="60%" radius="md" />
        </View>
      );

    case 'button':
      return <Shimmer {...props} height={44} width="100%" radius="lg" />;

    case 'text':
    default:
      return (
        <View style={{ gap: spacing[2] }}>
          {Array.from({ length: lines }).map((_, index) => (
            <Shimmer
              key={index}
              {...props}
              height={16}
              width={index === lines - 1 ? '70%' : '100%'}
              radius="sm"
              delay={index * 100}
            />
          ))}
        </View>
      );
  }
};

// ============================================================================
// SHIMMER GROUP COMPONENT
// ============================================================================

export interface ShimmerGroupProps extends ViewProps {
  children: React.ReactNode;
  stagger?: number;
  direction?: ShimmerDirection;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export const ShimmerGroup: React.FC<ShimmerGroupProps> = ({
  children,
  stagger = 100,
  direction = 'right',
  duration = 1500,
  style,
  ...rest
}) => {
  return (
    <View style={style} {...rest}>
      {React.Children.map(children, (child, index) => {
        if (!React.isValidElement(child)) return child;
        return React.cloneElement(child as React.ReactElement<ShimmerProps>, {
          delay: index * stagger,
          direction,
          duration,
        });
      })}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Subtle shimmer */
export const SubtleShimmer: React.FC<Omit<ShimmerProps, 'variant'>> = (props) => (
  <Shimmer {...props} variant="subtle" intensity={0.3} />
);

/** Intense shimmer */
export const IntenseShimmer: React.FC<Omit<ShimmerProps, 'variant'>> = (props) => (
  <Shimmer {...props} variant="intense" intensity={0.7} />
);

/** Rainbow shimmer */
export const RainbowShimmer: React.FC<Omit<ShimmerProps, 'variant'>> = (props) => (
  <Shimmer {...props} variant="rainbow" intensity={0.6} />
);

/** Fast shimmer */
export const FastShimmer: React.FC<Omit<ShimmerProps, 'duration'>> = (props) => (
  <Shimmer {...props} duration={800} />
);

/** Slow shimmer */
export const SlowShimmer: React.FC<Omit<ShimmerProps, 'duration'>> = (props) => (
  <Shimmer {...props} duration={2500} />
);

export default Shimmer;
