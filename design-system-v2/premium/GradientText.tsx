/**
 * Design System V2 - Gradient Text Component
 *
 * Animated gradient text with shimmer and flow effects.
 *
 * Features:
 * - Animated gradient flow
 * - Shimmer highlight
 * - Multiple gradient presets
 * - Custom gradients support
 * - Typography integration
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Text, View, StyleSheet, TextStyle, LayoutChangeEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { typography } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type GradientPreset =
  | 'rainbow'
  | 'sunset'
  | 'ocean'
  | 'aurora'
  | 'fire'
  | 'cosmic'
  | 'neon'
  | 'gold'
  | 'silver'
  | 'rose'
  | 'mint'
  | 'primary';

export type GradientDirection = 'horizontal' | 'vertical' | 'diagonal' | 'reverseDiagonal';

export type TextVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'body' | 'caption' | 'overline';

export interface GradientTextProps {
  children: string;
  /** Gradient preset */
  preset?: GradientPreset;
  /** Custom gradient colors (overrides preset) */
  colors?: string[];
  /** Gradient direction */
  direction?: GradientDirection;
  /** Enable animated flow */
  animated?: boolean;
  /** Animation duration (ms) */
  animationDuration?: number;
  /** Enable shimmer effect */
  shimmer?: boolean;
  /** Typography variant */
  variant?: TextVariant;
  /** Custom font size */
  fontSize?: number;
  /** Custom font weight */
  fontWeight?: TextStyle['fontWeight'];
  /** Custom font family */
  fontFamily?: string;
  /** Text alignment */
  textAlign?: TextStyle['textAlign'];
  /** Custom text style */
  style?: TextStyle;
  /** Number of lines */
  numberOfLines?: number;
}

// ============================================================================
// GRADIENT PRESETS
// ============================================================================

const getGradientPreset = (preset: GradientPreset, theme: any): string[] => {
  const presets: Record<GradientPreset, string[]> = {
    rainbow: ['#FF0080', '#FF8C00', '#FFD700', '#00FF00', '#00CED1', '#8A2BE2', '#FF0080'],
    sunset: ['#FF512F', '#F09819', '#FF512F'],
    ocean: ['#2193b0', '#6dd5ed', '#2193b0'],
    aurora: ['#00c6ff', '#0072ff', '#7303c0', '#ec38bc', '#00c6ff'],
    fire: ['#f12711', '#f5af19', '#f12711'],
    cosmic: ['#8E2DE2', '#4A00E0', '#8E2DE2'],
    neon: [theme.colors.accent.cyan, theme.colors.accent.rose, theme.colors.accent.cyan],
    gold: ['#BF953F', '#FCF6BA', '#B38728', '#FBF5B7', '#AA771C'],
    silver: ['#C9C9C9', '#FFFFFF', '#9C9C9C', '#FFFFFF', '#C9C9C9'],
    rose: [theme.colors.accent.rose, '#FFB6C1', theme.colors.accent.rose],
    mint: ['#00B09B', '#96C93D', '#00B09B'],
    primary: [theme.colors.primary.main, theme.colors.accent.cyan, theme.colors.primary.main],
  };

  return presets[preset];
};

// ============================================================================
// TYPOGRAPHY VARIANTS
// ============================================================================

const getTypographyStyle = (variant: TextVariant): TextStyle => {
  const styles: Record<TextVariant, TextStyle> = {
    h1: {
      fontSize: typography.fontSize['4xl'],
      fontFamily: typography.fontFamily.semiBold,
      lineHeight: typography.fontSize['4xl'] * 1.2,
    },
    h2: {
      fontSize: typography.fontSize['3xl'],
      fontFamily: typography.fontFamily.semiBold,
      lineHeight: typography.fontSize['3xl'] * 1.2,
    },
    h3: {
      fontSize: typography.fontSize['2xl'],
      fontFamily: typography.fontFamily.semiBold,
      lineHeight: typography.fontSize['2xl'] * 1.3,
    },
    h4: {
      fontSize: typography.fontSize.xl,
      fontFamily: typography.fontFamily.semiBold,
      lineHeight: typography.fontSize.xl * 1.3,
    },
    h5: {
      fontSize: typography.fontSize.lg,
      fontFamily: typography.fontFamily.medium,
      lineHeight: typography.fontSize.lg * 1.4,
    },
    body: {
      fontSize: typography.fontSize.md,
      fontFamily: typography.fontFamily.regular,
      lineHeight: typography.fontSize.md * 1.5,
    },
    caption: {
      fontSize: typography.fontSize.sm,
      fontFamily: typography.fontFamily.regular,
      lineHeight: typography.fontSize.sm * 1.4,
    },
    overline: {
      fontSize: typography.fontSize.xs,
      fontFamily: typography.fontFamily.semiBold,
      letterSpacing: typography.letterSpacing.wider,
      textTransform: 'uppercase',
    },
  };

  return styles[variant];
};

// ============================================================================
// GRADIENT DIRECTION
// ============================================================================

const getGradientPoints = (direction: GradientDirection) => {
  switch (direction) {
    case 'horizontal':
      return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
    case 'vertical':
      return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
    case 'diagonal':
      return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
    case 'reverseDiagonal':
      return { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } };
    default:
      return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
  }
};

// ============================================================================
// GRADIENT TEXT COMPONENT
// ============================================================================

export const GradientText: React.FC<GradientTextProps> = ({
  children,
  preset = 'primary',
  colors,
  direction = 'horizontal',
  animated = false,
  animationDuration = 3000,
  shimmer = false,
  variant = 'body',
  fontSize,
  fontWeight,
  fontFamily,
  textAlign,
  style,
  numberOfLines,
}) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const animationProgress = useSharedValue(0);
  const shimmerProgress = useSharedValue(0);
  const shouldAnimate = animated && !reduceMotion && !screenReader;
  const shouldShimmer = shimmer && !reduceMotion && !screenReader;

  // Get gradient colors
  const gradientColors = useMemo(() => {
    if (colors) return colors;
    return getGradientPreset(preset, theme);
  }, [colors, preset, theme]);

  // Get typography style
  const typographyStyle = useMemo(() => getTypographyStyle(variant), [variant]);

  // Get gradient points
  const gradientPoints = useMemo(() => getGradientPoints(direction), [direction]);

  // Animate gradient flow
  useEffect(() => {
    if (shouldAnimate) {
      animationProgress.value = withRepeat(
        withTiming(1, { duration: animationDuration, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      cancelAnimation(animationProgress);
      animationProgress.value = 0;
    }

    return () => cancelAnimation(animationProgress);
  }, [animationDuration, animationProgress, shouldAnimate]);

  // Shimmer animation
  useEffect(() => {
    if (shouldShimmer) {
      shimmerProgress.value = withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        -1,
        false
      );
    } else {
      cancelAnimation(shimmerProgress);
      shimmerProgress.value = 0;
    }

    return () => cancelAnimation(shimmerProgress);
  }, [shimmerProgress, shouldShimmer]);

  // Track container width for pixel-based animations
  const [containerWidth, setContainerWidth] = useState(300);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0) setContainerWidth(width);
  };

  // Animated gradient style (use pixel values, not percentages)
  const animatedGradientStyle = useAnimatedStyle(() => {
    'worklet';
    if (!shouldAnimate) return {};

    // Shift by container width (100% = containerWidth pixels)
    const translateX = interpolate(animationProgress.value, [0, 1], [0, -containerWidth]);

    return {
      transform: [{ translateX }],
    };
  });

  // Shimmer overlay style (use pixel values, not percentages)
  const shimmerStyle = useAnimatedStyle(() => {
    'worklet';
    if (!shouldShimmer) return { opacity: 0 };

    // Shimmer moves from -100% to +200% of container width
    const translateX = interpolate(
      shimmerProgress.value,
      [0, 1],
      [-containerWidth, containerWidth * 2]
    );

    return {
      transform: [{ translateX }],
      opacity: 0.3,
    };
  });

  // Combined text style
  const textStyle: TextStyle = {
    ...typographyStyle,
    ...(fontSize && { fontSize }),
    ...(fontWeight && { fontWeight }),
    ...(fontFamily && { fontFamily }),
    ...(textAlign && { textAlign }),
    ...style,
  };

  // Extended colors for seamless animation
  const extendedColors = shouldAnimate ? [...gradientColors, ...gradientColors] : gradientColors;

  return (
    <MaskedView
      maskElement={
        <Text style={textStyle} numberOfLines={numberOfLines}>
          {children}
        </Text>
      }
    >
      <View style={styles.gradientContainer} onLayout={handleLayout}>
        <Animated.View
          style={[
            styles.gradientWrapper,
            shouldAnimate && { width: '200%' },
            animatedGradientStyle,
          ]}
        >
          <LinearGradient
            colors={extendedColors as [string, string, ...string[]]}
            start={gradientPoints.start}
            end={gradientPoints.end}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        {/* Shimmer overlay */}
        {shouldShimmer && (
          <Animated.View style={[styles.shimmerOverlay, shimmerStyle]}>
            <LinearGradient
              colors={['transparent', withOpacity('#FFFFFF', 0.8), 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}

        {/* Invisible text for sizing */}
        <Text style={[textStyle, { opacity: 0 }]} numberOfLines={numberOfLines}>
          {children}
        </Text>
      </View>
    </MaskedView>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const RainbowText: React.FC<Omit<GradientTextProps, 'preset' | 'animated'>> = (props) => (
  <GradientText {...props} preset="rainbow" animated />
);

export const SunsetText: React.FC<Omit<GradientTextProps, 'preset'>> = (props) => (
  <GradientText {...props} preset="sunset" />
);

export const OceanText: React.FC<Omit<GradientTextProps, 'preset'>> = (props) => (
  <GradientText {...props} preset="ocean" />
);

export const AuroraText: React.FC<Omit<GradientTextProps, 'preset' | 'animated'>> = (props) => (
  <GradientText {...props} preset="aurora" animated />
);

export const GoldText: React.FC<Omit<GradientTextProps, 'preset' | 'shimmer'>> = (props) => (
  <GradientText {...props} preset="gold" shimmer />
);

export const NeonText: React.FC<Omit<GradientTextProps, 'preset' | 'animated'>> = (props) => (
  <GradientText {...props} preset="neon" animated />
);

export const ShimmerText: React.FC<Omit<GradientTextProps, 'shimmer'>> = (props) => (
  <GradientText {...props} shimmer />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  gradientContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  gradientWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  shimmerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '50%',
  },
});

export default GradientText;
