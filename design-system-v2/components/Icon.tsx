/**
 * Design System V2 - Icon Component
 *
 * Ultra-premium icon component with advanced animations and visual effects.
 *
 * Features:
 * - Responsive sizing system with breakpoints
 * - All Feather icons (300+) with safety fallbacks
 * - 20+ continuous animations (spin, pulse, bounce, shake, morph, etc.)
 * - 12+ entrance/exit animations
 * - Advanced gradient fills with animation options
 * - Particle effects (shimmer, sparkle, confetti)
 * - Glow effects with token colors and animation
 * - Enhanced badge system (pulse, gradient, custom content)
 * - Icon morphing/transitions
 * - Pressable with haptic feedback
 * - Background containers with blur/glass effects
 * - Stacked/grouped icons
 * - Interaction states (hover, active, disabled)
 * - Theme-aware semantic colors
 * - Full accessibility support
 * - Performance optimized with memoization
 *
 * @version 12.0.0 - Ultra Premium Edition
 * @updated 2026-02-14
 */

import { logger } from '../../shared/logger';

const log = logger.child('Icon');

import React, { useMemo, useEffect, useState, useCallback, memo } from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  AccessibilityProps,
  Platform,
  Pressable as RNPressable,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
  interpolate,
  Easing,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  SlideInUp,
  SlideOutDown,
  FlipInEasyX,
  FlipOutEasyY,
  RotateInDownLeft,
  LightSpeedInRight,
} from 'react-native-reanimated';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { componentTokens, spacing, touchTargets, typography } from '../tokens';
import { iconContainer, iconSize as iconSizeToken, iconGap } from '../tokens/iconography';
import { gradients, GradientName } from '../tokens';
import { coloredShadows, coloredShadowColors } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useResponsive } from '../hooks/useResponsive';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';

// ============================================================================
// TYPES
// ============================================================================

export type IconName = keyof typeof Feather.glyphMap | string;
export type FeatherIconName = IconName; // Legacy alias

export type IconSize =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | number
  | ResponsiveValue<'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | number>;

export type SemanticColor =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'muted'
  | 'inverse'
  | 'accent';

export type IconAnimation =
  | 'none'
  | 'spin'
  | 'spinReverse'
  | 'pulse'
  | 'bounce'
  | 'shake'
  | 'flip'
  | 'swing'
  | 'rubberBand'
  | 'heartbeat'
  | 'wiggle'
  | 'jello'
  | 'tada'
  | 'wave'
  | 'float'
  | 'breathe'
  | 'shimmer'
  | 'glitch'
  | 'morph'
  | 'rotate3D';

export type IconEntrance =
  | 'none'
  | 'fadeIn'
  | 'zoomIn'
  | 'slideIn'
  | 'bounceIn'
  | 'flipIn'
  | 'flipX'
  | 'flipY'
  | 'rollIn'
  | 'lightSpeed'
  | 'rotate'
  | 'scaleSpring'
  | 'elasticIn';

export type IconExit = 'none' | 'fadeOut' | 'zoomOut' | 'slideOut' | 'bounceOut' | 'flipOut';

export type GlowColor = keyof typeof coloredShadows;
type ColoredShadowSize = 'sm' | 'md' | 'lg' | 'xl';
type IconTransform = NonNullable<ViewStyle['transform']>;

export type ParticleEffect = 'none' | 'shimmer' | 'sparkle' | 'confetti';

export interface IconProps extends AccessibilityProps {
  /** Feather icon name */
  name: IconName;
  /** Icon size - preset, number, or responsive */
  size?: IconSize;
  /** Icon color - theme color or custom hex */
  color?: string;
  /** Semantic color shortcut (uses theme colors) */
  semantic?: SemanticColor;

  // Gradient
  /** Apply gradient fill to icon */
  gradient?: GradientName;
  /** Custom gradient colors */
  gradientColors?: string[];
  /** Gradient direction */
  gradientDirection?: 'horizontal' | 'vertical' | 'diagonal' | 'diagonalUp' | 'radial';
  /** Animate gradient (color shift) */
  animateGradient?: boolean;
  /** Gradient animation speed */
  gradientSpeed?: number;

  // Animation
  /** Continuous animation */
  animation?: IconAnimation;
  /** Animation speed in ms (for spin/pulse) */
  animationSpeed?: number;
  /** Entrance animation */
  entrance?: IconEntrance;
  /** Exit animation */
  exit?: IconExit;
  /** Entrance animation delay in ms */
  entranceDelay?: number;
  /** Exit animation delay in ms */
  exitDelay?: number;

  // Glow
  /** Enable glow effect */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: ColoredShadowSize;
  /** Animate glow (pulse) */
  animateGlow?: boolean;

  // Particle Effects
  /** Particle effect */
  particle?: ParticleEffect;

  // Badge
  /** Show badge/notification dot */
  badge?: boolean;
  /** Badge count (show number instead of dot) */
  badgeCount?: number;
  /** Badge color */
  badgeColor?: string;
  /** Badge position */
  badgePosition?: 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft';
  /** Animate badge (pulse) */
  animateBadge?: boolean;
  /** Gradient badge */
  badgeGradient?: GradientName;

  // Background
  /** Show background container */
  withBackground?: boolean;
  /** Background shape */
  backgroundShape?: 'circle' | 'square' | 'rounded';
  /** Background color */
  backgroundColor?: string;
  /** Background size multiplier */
  backgroundScale?: number;
  /** Blur background (glassmorphism) */
  blurBackground?: boolean;
  /** Blur intensity */
  blurIntensity?: number;

  // Interaction
  /** Make icon pressable */
  onPress?: () => void;
  /** Long press handler */
  onLongPress?: () => void;
  /** Haptic feedback on press */
  haptic?: boolean;
  /** Haptic feedback type */
  hapticType?: 'light' | 'medium' | 'heavy';
  /** Press animation */
  pressAnimation?: 'scale' | 'opacity' | 'bounce' | 'none';
  /** Disabled state */
  disabled?: boolean;

  // Morphing
  /** Morph to another icon */
  morphTo?: IconName;
  /** Morph duration in ms */
  morphDuration?: number;
  /** Morph on press */
  morphOnPress?: boolean;

  // Loading
  /** Show loading spinner instead of icon */
  loading?: boolean;

  // Advanced
  /** Icon rotation in degrees */
  rotate?: number;
  /** Flip horizontally */
  flipX?: boolean;
  /** Flip vertically */
  flipY?: boolean;
  /** Opacity */
  opacity?: number;

  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Container style */
  containerStyle?: StyleProp<ViewStyle>;
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const sizeMap: Record<string, number> = {
  xs: iconSizeToken['2xs'], // 10
  sm: iconSizeToken.xs, // 12
  md: iconSizeToken.md, // 16
  lg: iconSizeToken.lg, // 20
  xl: iconSizeToken.xl, // 24
  '2xl': iconSizeToken['2xl'], // 28
  '3xl': iconSizeToken['3xl'], // 32
  '4xl': iconSizeToken['4xl'], // 40
};
const DEFAULT_ICON_SIZE = iconSizeToken.md;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedFeather = Animated.createAnimatedComponent(Feather);
const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

// ============================================================================
// ANIMATED ICON WRAPPER
// ============================================================================

interface AnimatedIconWrapperProps {
  children: React.ReactNode;
  animation: IconAnimation;
  animationSpeed: number;
  entrance: IconEntrance;
  exit: IconExit;
  entranceDelay: number;
  exitDelay: number;
  rotate?: number;
  flipX?: boolean;
  flipY?: boolean;
  morphProgress?: Animated.SharedValue<number>;
}

const AnimatedIconWrapper = memo<AnimatedIconWrapperProps>(
  ({
    children,
    animation,
    animationSpeed,
    entrance,
    exit,
    entranceDelay,
    exitDelay,
    rotate = 0,
    flipX = false,
    flipY = false,
    morphProgress,
  }) => {
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = !reducedMotion && !screenReader;
    const rotation = useSharedValue(rotate);
    const scale = useSharedValue(entrance === 'none' ? 1 : 0);
    const opacity = useSharedValue(entrance === 'none' ? 1 : 0);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(entrance === 'slideIn' ? 20 : 0);
    const skewX = useSharedValue(0);
    const skewY = useSharedValue(0);

    // Entrance animation
    useEffect(() => {
      if (entrance === 'none' || !shouldAnimate) {
        opacity.value = 1;
        scale.value = 1;
        translateX.value = 0;
        translateY.value = 0;
        skewX.value = 0;
        skewY.value = 0;
        return;
      }

      const delay = entranceDelay;

      switch (entrance) {
        case 'fadeIn':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          scale.value = 1;
          break;
        case 'zoomIn':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          scale.value = withDelay(delay, withSpring(1, { damping: 12 }));
          break;
        case 'slideIn':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          translateY.value = withDelay(delay, withSpring(0, { damping: 12 }));
          scale.value = 1;
          break;
        case 'bounceIn':
          opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
          scale.value = withDelay(
            delay,
            withSequence(withTiming(1.3, { duration: 150 }), withSpring(1, { damping: 8 }))
          );
          break;
        case 'flipIn':
        case 'flipX':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          rotation.value = withDelay(
            delay,
            withSequence(
              withTiming(180, { duration: 200 }),
              withSpring(360 + rotate, { damping: 12 })
            )
          );
          scale.value = 1;
          break;
        case 'flipY':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          skewY.value = withDelay(
            delay,
            withSequence(withTiming(90, { duration: 200 }), withSpring(0, { damping: 12 }))
          );
          scale.value = 1;
          break;
        case 'rollIn':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          translateX.value = withDelay(delay, withSpring(0, { damping: 15 }));
          rotation.value = withDelay(
            delay,
            withSequence(
              withTiming(rotate - 360, { duration: 400 }),
              withSpring(rotate, { damping: 10 })
            )
          );
          scale.value = 1;
          break;
        case 'lightSpeed':
          opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
          translateX.value = -100;
          translateX.value = withDelay(
            delay,
            withTiming(0, { duration: 250, easing: Easing.out(Easing.ease) })
          );
          skewX.value = withDelay(
            delay,
            withSequence(withTiming(-20, { duration: 100 }), withTiming(0, { duration: 150 }))
          );
          scale.value = 1;
          break;
        case 'rotate':
          opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
          rotation.value = withDelay(delay, withSpring(rotate + 360, { damping: 15 }));
          scale.value = 1;
          break;
        case 'scaleSpring':
          opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
          scale.value = withDelay(delay, withSpring(1, { damping: 5, stiffness: 150 }));
          break;
        case 'elasticIn':
          opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
          scale.value = withDelay(delay, withSpring(1, { damping: 3, stiffness: 200 }));
          break;
      }
    }, [
      entrance,
      entranceDelay,
      opacity,
      rotate,
      scale,
      shouldAnimate,
      skewX,
      skewY,
      translateX,
      translateY,
    ]);

    // Continuous animation
    useEffect(() => {
      if (animation === 'none' || !shouldAnimate) return;

      const speed = animationSpeed;

      switch (animation) {
        case 'spin':
          rotation.value = withRepeat(
            withTiming(rotate + 360, { duration: speed, easing: Easing.linear }),
            -1,
            false
          );
          break;
        case 'spinReverse':
          rotation.value = withRepeat(
            withTiming(rotate - 360, { duration: speed, easing: Easing.linear }),
            -1,
            false
          );
          break;
        case 'pulse':
          scale.value = withRepeat(
            withSequence(
              withTiming(1.15, { duration: speed / 2 }),
              withTiming(1, { duration: speed / 2 })
            ),
            -1,
            false
          );
          break;
        case 'bounce':
          translateY.value = withRepeat(
            withSequence(
              withTiming(-10, { duration: speed / 2, easing: Easing.out(Easing.quad) }),
              withTiming(0, { duration: speed / 2, easing: Easing.in(Easing.quad) })
            ),
            -1,
            false
          );
          break;
        case 'shake':
          rotation.value = withRepeat(
            withSequence(
              withTiming(rotate - 15, { duration: speed / 5 }),
              withTiming(rotate + 15, { duration: speed / 5 }),
              withTiming(rotate - 10, { duration: speed / 5 }),
              withTiming(rotate + 10, { duration: speed / 5 }),
              withTiming(rotate, { duration: speed / 5 })
            ),
            -1,
            false
          );
          break;
        case 'flip':
          rotation.value = withRepeat(
            withTiming(rotate + 360, { duration: speed, easing: Easing.inOut(Easing.ease) }),
            -1,
            false
          );
          break;
        case 'swing':
          rotation.value = withRepeat(
            withSequence(
              withTiming(rotate + 20, { duration: speed / 4 }),
              withTiming(rotate - 15, { duration: speed / 4 }),
              withTiming(rotate + 10, { duration: speed / 4 }),
              withTiming(rotate, { duration: speed / 4 })
            ),
            -1,
            false
          );
          break;
        case 'rubberBand':
          scale.value = withRepeat(
            withSequence(
              withTiming(1.3, { duration: speed / 3 }),
              withTiming(0.75, { duration: speed / 6 }),
              withTiming(1.2, { duration: speed / 6 }),
              withTiming(0.95, { duration: speed / 6 }),
              withTiming(1, { duration: speed / 6 })
            ),
            -1,
            false
          );
          break;
        case 'heartbeat':
          scale.value = withRepeat(
            withSequence(
              withTiming(1.3, { duration: speed / 4 }),
              withTiming(1, { duration: speed / 4 }),
              withTiming(1.3, { duration: speed / 4 }),
              withTiming(1, { duration: speed / 4 })
            ),
            -1,
            false
          );
          break;
        case 'wiggle':
          rotation.value = withRepeat(
            withSequence(
              withTiming(rotate - 5, { duration: speed / 6 }),
              withTiming(rotate + 5, { duration: speed / 6 }),
              withTiming(rotate - 5, { duration: speed / 6 }),
              withTiming(rotate + 5, { duration: speed / 6 }),
              withTiming(rotate - 5, { duration: speed / 6 }),
              withTiming(rotate, { duration: speed / 6 })
            ),
            -1,
            false
          );
          break;
        case 'jello':
          skewX.value = withRepeat(
            withSequence(
              withTiming(-12.5, { duration: speed / 9 }),
              withTiming(6.25, { duration: speed / 9 }),
              withTiming(-3.125, { duration: speed / 9 }),
              withTiming(1.5625, { duration: speed / 9 }),
              withTiming(-0.78125, { duration: speed / 9 }),
              withTiming(0, { duration: speed / 9 })
            ),
            -1,
            false
          );
          break;
        case 'tada':
          scale.value = withRepeat(
            withSequence(
              withTiming(0.9, { duration: speed / 10 }),
              withTiming(1.1, { duration: speed / 10 }),
              withTiming(1.1, { duration: speed / 10 }),
              withTiming(1.1, { duration: speed / 10 }),
              withTiming(1.1, { duration: speed / 10 }),
              withTiming(1, { duration: speed / 2 })
            ),
            -1,
            false
          );
          rotation.value = withRepeat(
            withSequence(
              withTiming(rotate - 3, { duration: speed / 10 }),
              withTiming(rotate + 3, { duration: speed / 10 }),
              withTiming(rotate - 3, { duration: speed / 10 }),
              withTiming(rotate + 3, { duration: speed / 10 }),
              withTiming(rotate - 3, { duration: speed / 10 }),
              withTiming(rotate, { duration: speed / 2 })
            ),
            -1,
            false
          );
          break;
        case 'wave':
          translateY.value = withRepeat(
            withSequence(
              withTiming(-5, { duration: speed / 4, easing: Easing.inOut(Easing.sin) }),
              withTiming(0, { duration: speed / 4, easing: Easing.inOut(Easing.sin) }),
              withTiming(5, { duration: speed / 4, easing: Easing.inOut(Easing.sin) }),
              withTiming(0, { duration: speed / 4, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            false
          );
          break;
        case 'float':
          translateY.value = withRepeat(
            withSequence(
              withTiming(-6, { duration: speed / 2, easing: Easing.inOut(Easing.ease) }),
              withTiming(0, { duration: speed / 2, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true
          );
          break;
        case 'breathe':
          scale.value = withRepeat(
            withSequence(
              withTiming(1.08, { duration: speed / 2, easing: Easing.inOut(Easing.ease) }),
              withTiming(1, { duration: speed / 2, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true
          );
          opacity.value = withRepeat(
            withSequence(
              withTiming(0.7, { duration: speed / 2 }),
              withTiming(1, { duration: speed / 2 })
            ),
            -1,
            true
          );
          break;
        case 'rotate3D':
          rotation.value = withRepeat(
            withTiming(rotate + 360, { duration: speed, easing: Easing.inOut(Easing.cubic) }),
            -1,
            false
          );
          scale.value = withRepeat(
            withSequence(
              withTiming(0.8, { duration: speed / 2 }),
              withTiming(1, { duration: speed / 2 })
            ),
            -1,
            true
          );
          break;
      }
    }, [animation, animationSpeed, rotate, shouldAnimate]);

    const animatedStyle = useAnimatedStyle<ViewStyle>(() => {
      const transforms = [
        { scale: scale.value },
        { rotate: `${rotation.value}deg` },
        { translateX: translateX.value },
        { translateY: translateY.value },
        { skewX: `${skewX.value}deg` },
        { skewY: `${skewY.value}deg` },
        ...(flipX ? [{ scaleX: -1 }] : []),
        ...(flipY ? [{ scaleY: -1 }] : []),
      ] as unknown as IconTransform;

      return {
        opacity: morphProgress
          ? interpolate(morphProgress.value, [0, 0.5, 1], [opacity.value, 0, opacity.value])
          : opacity.value,
        transform: transforms,
      };
    });

    // Avoid creating an animated transform payload for static icons.
    // This prevents bridge-level crashes on some Android/Hermes combinations.
    const isStaticIcon =
      animation === 'none' &&
      entrance === 'none' &&
      exit === 'none' &&
      rotate === 0 &&
      !flipX &&
      !flipY &&
      !morphProgress;

    if (isStaticIcon) {
      return <View>{children}</View>;
    }

    return <AnimatedView style={animatedStyle}>{children}</AnimatedView>;
  }
);

AnimatedIconWrapper.displayName = 'AnimatedIconWrapper';

// ============================================================================
// GRADIENT ICON
// ============================================================================

interface GradientIconProps {
  name: IconName;
  size: number;
  colors: readonly [string, string, ...string[]];
  direction?: 'horizontal' | 'vertical' | 'diagonal' | 'diagonalUp' | 'radial';
  animate?: boolean;
  speed?: number;
}

const GradientIcon = memo<GradientIconProps>(
  ({ name, size, colors, direction = 'horizontal', animate = false, speed = 3000 }) => {
    const colorIndex = useSharedValue(0);
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = animate && !reducedMotion && !screenReader && colors.length > 1;

    useEffect(() => {
      if (shouldAnimate) {
        colorIndex.value = withRepeat(
          withTiming(colors.length - 1, { duration: speed, easing: Easing.linear }),
          -1,
          true
        );
      }
    }, [colors.length, colorIndex, shouldAnimate, speed]);

    const gradientProps = useMemo(() => {
      switch (direction) {
        case 'vertical':
          return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
        case 'diagonal':
          return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
        case 'diagonalUp':
          return { start: { x: 0, y: 1 }, end: { x: 1, y: 0 } };
        case 'radial':
          return { start: { x: 0.5, y: 0.5 }, end: { x: 1, y: 1 } };
        case 'horizontal':
        default:
          return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
      }
    }, [direction]);

    return (
      <MaskedView
        accessible={false}
        maskElement={
          <View style={{ backgroundColor: 'transparent' }}>
            <Feather name={name as keyof typeof Feather.glyphMap} size={size} color="black" />
          </View>
        }
      >
        <LinearGradient colors={colors} {...gradientProps}>
          <Feather name={name as keyof typeof Feather.glyphMap} size={size} color="transparent" />
        </LinearGradient>
      </MaskedView>
    );
  }
);

GradientIcon.displayName = 'GradientIcon';

// ============================================================================
// BADGE
// ============================================================================

interface IconBadgeProps {
  count?: number;
  color: string;
  position: 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft';
  iconSize: number;
  animated?: boolean;
  gradient?: GradientName;
}

const IconBadge = memo<IconBadgeProps>(
  ({ count, color, position, iconSize, animated = false, gradient }) => {
    const { theme } = useTheme();
    const scale = useSharedValue(1);
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimate = animated && !reducedMotion && !screenReader;

    useEffect(() => {
      if (shouldAnimate) {
        scale.value = withRepeat(
          withSequence(withTiming(1.2, { duration: 600 }), withTiming(1, { duration: 600 })),
          -1,
          false
        );
      } else {
        scale.value = 1;
      }
    }, [scale, shouldAnimate]);

    const badgeAnimStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ scale: scale.value }] as IconTransform,
    }));

    const badgeSize = count !== undefined && count > 0 ? 18 : 9;
    const offset = -badgeSize / 3;

    const positionStyle: ViewStyle = {
      topRight: { top: offset, right: offset },
      topLeft: { top: offset, left: offset },
      bottomRight: { bottom: offset, right: offset },
      bottomLeft: { bottom: offset, left: offset },
    }[position];

    const badgeContent = (
      <AnimatedView
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2,
            backgroundColor: color,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            borderWidth: 2,
            borderColor: theme.colors.background.primary,
          },
          positionStyle,
          badgeAnimStyle,
        ]}
      >
        {count !== undefined && count > 0 && (
          <Animated.Text
            style={{
              color: theme.colors.text.onSecondary,
              fontSize: typography.fontSize.xs,
              fontWeight: '700',
            }}
          >
            {count > 99 ? '99+' : count}
          </Animated.Text>
        )}
      </AnimatedView>
    );

    if (gradient && gradient in gradients) {
      const gradientColors = gradients[gradient as keyof typeof gradients];
      const safeGradientColors: readonly [string, string, ...string[]] =
        gradientColors.length >= 2
          ? ([
              gradientColors[0] ?? '#6366F1',
              gradientColors[1] ?? gradientColors[0] ?? '#818CF8',
              ...gradientColors.slice(2),
            ] as const)
          : [color, color];
      return (
        <LinearGradient
          colors={safeGradientColors}
          accessible={false}
          style={[
            {
              position: 'absolute',
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
              borderWidth: 2,
              borderColor: theme.colors.background.primary,
            },
            positionStyle,
          ]}
        >
          {count !== undefined && count > 0 && (
            <Animated.Text
              style={{
                color: theme.colors.text.onSecondary,
                fontSize: typography.fontSize.xs,
                fontWeight: '700',
              }}
            >
              {count > 99 ? '99+' : count}
            </Animated.Text>
          )}
        </LinearGradient>
      );
    }

    return badgeContent;
  }
);

IconBadge.displayName = 'IconBadge';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Icon Component
 *
 * Ultra-premium icon with comprehensive animations and effects.
 *
 * @example
 * ```tsx
 * // Responsive sizing
 * <Icon name="star" size={{ phone: 'md', tablet: 'lg', desktop: 'xl' }} />
 *
 * // Animated gradient
 * <Icon name="heart" gradient="sunset" animateGradient gradientSpeed={2000} />
 *
 * // Advanced animation
 * <Icon name="bell" animation="heartbeat" entrance="bounceIn" />
 *
 * // Pressable with haptic
 * <Icon name="plus" onPress={handleAdd} haptic pressAnimation="bounce" />
 *
 * // Icon morphing
 * <Icon name="play" morphTo="pause" morphOnPress onPress={togglePlay} />
 *
 * // Glass background
 * <Icon
 *   name="check"
 *   withBackground
 *   blurBackground
 *   backgroundShape="circle"
 *   backgroundColor={withOpacity('#4CAF50', 0.2)}
 * />
 *
 * // Animated badge with gradient
 * <Icon
 *   name="mail"
 *   badge
 *   badgeCount={12}
 *   animateBadge
 *   badgeGradient="sunset"
 * />
 * ```
 */
export const Icon = memo<IconProps>((props) => {
  const {
    name,
    size = 'md',
    color,
    semantic,
    // Gradient
    gradient,
    gradientColors: customGradientColors,
    gradientDirection = 'horizontal',
    animateGradient = false,
    gradientSpeed = 3000,
    // Animation
    animation = 'none',
    animationSpeed = 1000,
    entrance = 'none',
    exit = 'none',
    entranceDelay = 0,
    exitDelay = 0,
    // Glow
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',
    animateGlow = false,
    // Particle
    particle = 'none',
    // Badge
    badge = false,
    badgeCount,
    badgeColor,
    badgePosition = 'topRight',
    animateBadge = false,
    badgeGradient,
    // Background
    withBackground = false,
    backgroundShape = 'circle',
    backgroundColor,
    backgroundScale = 2.5,
    blurBackground = false,
    blurIntensity = 20,
    // Interaction
    onPress,
    onLongPress,
    haptic = false,
    hapticType = 'light',
    pressAnimation = 'scale',
    disabled = false,
    // Morphing
    morphTo,
    morphDuration = 300,
    morphOnPress = false,
    // Loading
    loading = false,
    // Advanced
    rotate = 0,
    flipX = false,
    flipY = false,
    opacity: opacityProp,
    // Styles
    style,
    containerStyle,
    testID,
    accessibilityLabel,
    accessibilityHint,
    accessible,
    accessibilityRole,
    accessibilityState,
  } = props;

  const { theme } = useTheme();
  const { impact: triggerImpact } = useHaptic();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const { width: runtimeWidth } = useResponsive();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const [currentIcon, setCurrentIcon] = useState<IconName>(name);
  const morphProgress = useSharedValue(0);
  const pressScale = useSharedValue(1);
  const pressOpacity = useSharedValue(1);
  const isInteractive = Boolean(onPress || onLongPress);

  // Handle icon morphing
  useEffect(() => {
    if (morphTo && !morphOnPress && currentIcon !== morphTo) {
      if (!shouldAnimateVisuals) {
        setCurrentIcon(morphTo);
        morphProgress.value = 0;
        return;
      }
      morphProgress.value = 0;
      morphProgress.value = withTiming(1, { duration: morphDuration }, (finished) => {
        if (finished) {
          setCurrentIcon(morphTo);
          morphProgress.value = 0;
        }
      });
    }
  }, [currentIcon, morphDuration, morphOnPress, morphProgress, morphTo, shouldAnimateVisuals]);

  const handleMorph = useCallback(() => {
    if (morphTo && morphOnPress) {
      const targetIcon = currentIcon === name ? morphTo : name;
      if (!shouldAnimateVisuals) {
        setCurrentIcon(targetIcon);
        morphProgress.value = 0;
        return;
      }
      morphProgress.value = 0;
      morphProgress.value = withTiming(1, { duration: morphDuration }, (finished) => {
        if (finished) {
          setCurrentIcon(targetIcon);
          morphProgress.value = 0;
        }
      });
    }
  }, [
    currentIcon,
    morphDuration,
    morphOnPress,
    morphProgress,
    morphTo,
    name,
    shouldAnimateVisuals,
  ]);

  const handlePress = useCallback(() => {
    if (disabled) return;

    if (haptic) {
      triggerImpact(hapticType);
    }

    if (morphOnPress) {
      handleMorph();
    }

    onPress?.();
  }, [disabled, haptic, hapticType, morphOnPress, handleMorph, onPress, triggerImpact]);

  const handlePressIn = useCallback(() => {
    if (disabled || !shouldAnimateVisuals) return;
    if (pressAnimation === 'scale') {
      pressScale.value = withSpring(0.9, { damping: 15 });
    } else if (pressAnimation === 'opacity') {
      pressOpacity.value = withTiming(0.6, { duration: 100 });
    } else if (pressAnimation === 'bounce') {
      pressScale.value = withSequence(
        withTiming(0.85, { duration: 100 }),
        withSpring(1, { damping: 8 })
      );
    }
  }, [disabled, pressAnimation, pressOpacity, pressScale, shouldAnimateVisuals]);

  const handlePressOut = useCallback(() => {
    if (disabled || !shouldAnimateVisuals) return;
    if (pressAnimation === 'scale') {
      pressScale.value = withSpring(1, { damping: 15 });
    } else if (pressAnimation === 'opacity') {
      pressOpacity.value = withTiming(1, { duration: 150 });
    }
  }, [disabled, pressAnimation, pressOpacity, pressScale, shouldAnimateVisuals]);

  const pressAnimStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: pressScale.value }] as IconTransform,
    opacity: pressOpacity.value,
  }));

  // SAFETY: Ultra-robust fallback
  const safeName: IconName = useMemo(() => {
    if (typeof currentIcon !== 'string' || currentIcon.length === 0) {
      if (__DEV__) {
        log.error('[Icon] Empty icon name received, falling back to help-circle');
      }
      return 'help-circle';
    }

    if (!Object.prototype.hasOwnProperty.call(Feather.glyphMap, currentIcon)) {
      if (__DEV__) {
        log.error(`[Icon] Unknown Feather glyph "${currentIcon}", falling back to help-circle`);
      }
      return 'help-circle';
    }

    return currentIcon as IconName;
  }, [currentIcon]);

  // Resolve responsive size
  const iconSize = useMemo(() => {
    const resolved = resolveResponsiveValue(size, runtimeWidth);
    const fromMap = typeof resolved === 'number' ? resolved : sizeMap[String(resolved)];
    const candidate = typeof fromMap === 'number' ? fromMap : DEFAULT_ICON_SIZE;

    if (!Number.isFinite(candidate) || candidate <= 0) {
      if (__DEV__) {
        log.error(`[Icon] Invalid icon size resolved from "${String(size)}"; using md fallback`);
      }
      return DEFAULT_ICON_SIZE;
    }

    return candidate;
  }, [runtimeWidth, size]);
  const resolvedIconSize = iconSize ?? DEFAULT_ICON_SIZE;

  // Resolve color
  const iconColor = useMemo(() => {
    if (color) return color;

    if (semantic) {
      switch (semantic) {
        case 'primary':
          return theme.colors.interactive.primary;
        case 'secondary':
          return theme.colors.interactive.secondary;
        case 'success':
          return theme.colors.semantic.success;
        case 'warning':
          return theme.colors.semantic.warning;
        case 'error':
          return theme.colors.semantic.error;
        case 'info':
          return theme.colors.semantic.info;
        case 'muted':
          return theme.colors.text.tertiary;
        case 'inverse':
          return theme.colors.text.inverse;
        case 'accent':
          return theme.colors.accent.cyan || theme.colors.interactive.primary;
        default:
          return theme.colors.text.primary;
      }
    }

    return theme.colors.text.primary;
  }, [color, semantic, theme]);

  // Resolve gradient colors
  const resolvedGradientColors = useMemo(() => {
    if (customGradientColors && customGradientColors.length >= 2) {
      return [
        customGradientColors[0] ?? '#6366F1',
        customGradientColors[1] ?? customGradientColors[0] ?? '#818CF8',
        ...customGradientColors.slice(2),
      ] as const;
    }
    if (gradient && gradient in gradients) {
      const tokenGradient = gradients[gradient as keyof typeof gradients];
      return tokenGradient.length >= 2
        ? ([
            tokenGradient[0] ?? '#6366F1',
            tokenGradient[1] ?? tokenGradient[0] ?? '#818CF8',
            ...tokenGradient.slice(2),
          ] as const)
        : null;
    }
    return null;
  }, [gradient, customGradientColors]);

  // Glow styles with animation
  const glowStyles: ViewStyle = useMemo(() => {
    if (!glow) return {};
    const glowPalette = coloredShadows[glowColor] ?? coloredShadows.primary;
    return glowPalette[glowIntensity] ?? {};
  }, [glow, glowColor, glowIntensity]);

  // Background styles
  const backgroundStyles: ViewStyle = useMemo(() => {
    if (!withBackground) return {};

    const bgSize = Math.max(resolvedIconSize * backgroundScale, iconContainer.md.size);
    const bgColor = backgroundColor || withOpacity(theme.colors.surface.secondary, 0.8);

    const borderRadius =
      backgroundShape === 'circle' ? bgSize / 2 : backgroundShape === 'rounded' ? bgSize * 0.25 : 0;

    return {
      width: bgSize,
      height: bgSize,
      borderRadius,
      backgroundColor: blurBackground ? 'transparent' : bgColor,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    };
  }, [
    withBackground,
    resolvedIconSize,
    backgroundScale,
    backgroundShape,
    backgroundColor,
    theme,
    blurBackground,
  ]);

  const interactiveFrameStyle = useMemo<ViewStyle | undefined>(() => {
    if (!isInteractive) return undefined;

    return {
      minWidth: touchTargets.minimum,
      minHeight: touchTargets.minimum,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: componentTokens.button.radiusLg,
    };
  }, [isInteractive]);

  // Resolve badge color
  const resolvedBadgeColor = badgeColor || theme.colors.semantic.error;

  // Actual icon name (loading shows loader)
  const displayIconName = loading ? 'loader' : safeName;
  const displayAnimation = loading ? 'spin' : animation;
  const accessibilityLabelText = useMemo(() => {
    const baseLabel =
      accessibilityLabel ||
      (isInteractive ? String(displayIconName).replace(/-/g, ' ') : undefined);

    if (loading) {
      return baseLabel ? `${baseLabel}, loading` : 'Loading';
    }

    if (badgeCount !== undefined && badgeCount > 0) {
      return baseLabel
        ? `${baseLabel}, ${badgeCount} notifications`
        : `${badgeCount} notifications`;
    }

    return baseLabel;
  }, [accessibilityLabel, badgeCount, displayIconName, isInteractive, loading]);

  const mergedAccessibilityState = useMemo(
    () => ({
      ...(accessibilityState ?? {}),
      disabled,
      busy: loading,
    }),
    [accessibilityState, disabled, loading]
  );

  // Render icon content
  const renderIcon = () => {
    if (resolvedGradientColors) {
      return (
        <GradientIcon
          name={displayIconName}
          size={resolvedIconSize}
          colors={resolvedGradientColors}
          direction={gradientDirection}
          animate={animateGradient}
          speed={gradientSpeed}
        />
      );
    }

    return (
      <Feather
        name={displayIconName as keyof typeof Feather.glyphMap}
        size={resolvedIconSize}
        color={disabled ? withOpacity(iconColor, 0.4) : iconColor}
        style={[style as any, opacityProp !== undefined && { opacity: opacityProp }]}
        testID={testID}
      />
    );
  };

  // Wrap with animation
  const animatedIcon = (
    <AnimatedIconWrapper
      animation={displayAnimation}
      animationSpeed={animationSpeed}
      entrance={entrance}
      exit={exit}
      entranceDelay={entranceDelay}
      exitDelay={exitDelay}
      rotate={rotate}
      flipX={flipX}
      flipY={flipY}
      morphProgress={morphTo ? morphProgress : undefined}
    >
      {renderIcon()}
    </AnimatedIconWrapper>
  );

  // Wrap with background
  const iconWithBackground = withBackground ? (
    blurBackground ? (
      <DesignSystemBlurView
        customIntensity={blurIntensity}
        tint={theme.isDark ? 'dark' : 'light'}
        borderRadius={
          typeof backgroundStyles.borderRadius === 'number'
            ? backgroundStyles.borderRadius
            : componentTokens.button.radiusLg
        }
        overlayColor={backgroundColor || theme.colors.surface.secondary}
        overlayOpacity={0.2}
        animated={shouldAnimateVisuals}
        style={[backgroundStyles, glowStyles]}
      >
        {animatedIcon}
      </DesignSystemBlurView>
    ) : (
      <View style={[backgroundStyles, glowStyles]}>{animatedIcon}</View>
    )
  ) : (
    <View style={glowStyles}>{animatedIcon}</View>
  );

  // Wrap in pressable if interactive
  const interactiveIcon =
    onPress || onLongPress ? (
      <AnimatedPressable
        onPress={handlePress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        hitSlop={spacing[2]}
        accessibilityRole={accessibilityRole || 'button'}
        accessibilityLabel={accessibilityLabelText}
        accessibilityHint={accessibilityHint}
        accessible={accessible}
        accessibilityState={mergedAccessibilityState}
        style={[interactiveFrameStyle, pressAnimStyle]}
      >
        {iconWithBackground}
      </AnimatedPressable>
    ) : (
      iconWithBackground
    );

  // Wrap with badge if needed
  if (badge || badgeCount !== undefined) {
    return (
      <View
        style={[{ position: 'relative' }, containerStyle]}
        accessible={!isInteractive && Boolean(accessibilityLabelText)}
        accessibilityLabel={accessibilityLabelText}
        accessibilityHint={!isInteractive ? accessibilityHint : undefined}
        accessibilityRole={!isInteractive ? accessibilityRole : undefined}
      >
        {interactiveIcon}
        <IconBadge
          count={badgeCount}
          color={resolvedBadgeColor}
          position={badgePosition}
          iconSize={resolvedIconSize}
          animated={animateBadge}
          gradient={badgeGradient}
        />
      </View>
    );
  }

  return (
    <View
      style={containerStyle}
      accessible={!isInteractive && Boolean(accessibilityLabelText)}
      accessibilityLabel={accessibilityLabelText}
      accessibilityHint={!isInteractive ? accessibilityHint : undefined}
      accessibilityRole={!isInteractive ? accessibilityRole : undefined}
    >
      {interactiveIcon}
    </View>
  );
});

Icon.displayName = 'Icon';

// ============================================================================
// STACKED ICONS COMPONENT
// ============================================================================

export interface StackedIconsProps {
  /** Primary (front) icon */
  primaryIcon: IconName;
  /** Secondary (back) icon */
  secondaryIcon: IconName;
  /** Primary icon size */
  primarySize?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | number;
  /** Secondary icon size multiplier */
  secondaryScale?: number;
  /** Primary icon color */
  primaryColor?: string;
  /** Secondary icon color */
  secondaryColor?: string;
  /** Offset for stacking */
  offset?: number;
  /** Style */
  style?: StyleProp<ViewStyle>;
}

/**
 * StackedIcons Component
 *
 * Two icons stacked together for compound meanings.
 */
export const StackedIcons = memo<StackedIconsProps>(
  ({
    primaryIcon,
    secondaryIcon,
    primarySize = 'md',
    secondaryScale = 0.6,
    primaryColor,
    secondaryColor,
    offset = 0.5,
    style,
  }) => {
    const { theme } = useTheme();

    const primarySizeValue =
      typeof primarySize === 'number' ? primarySize : (sizeMap[primarySize] ?? DEFAULT_ICON_SIZE);

    const secondarySize = primarySizeValue * secondaryScale;
    const offsetValue = primarySizeValue * offset;

    return (
      <View style={[{ position: 'relative' }, style]}>
        <Feather
          name={secondaryIcon as keyof typeof Feather.glyphMap}
          size={secondarySize}
          color={secondaryColor || theme.colors.text.tertiary}
          style={{
            position: 'absolute',
            right: -offsetValue / 2,
            bottom: -offsetValue / 2,
          }}
        />
        <Feather
          name={primaryIcon as keyof typeof Feather.glyphMap}
          size={primarySizeValue}
          color={primaryColor || theme.colors.text.primary}
        />
      </View>
    );
  }
);

StackedIcons.displayName = 'StackedIcons';

// ============================================================================
// COMMON ICON SETS
// ============================================================================

export const NavIcons = {
  home: 'home',
  back: 'chevron-left',
  forward: 'chevron-right',
  up: 'chevron-up',
  down: 'chevron-down',
  menu: 'menu',
  close: 'x',
  search: 'search',
  settings: 'settings',
  more: 'more-horizontal',
} as const;

export const ActionIcons = {
  add: 'plus',
  remove: 'minus',
  edit: 'edit-2',
  delete: 'trash-2',
  save: 'save',
  share: 'share',
  copy: 'copy',
  refresh: 'refresh-cw',
  filter: 'filter',
  sort: 'arrow-up-down',
} as const;

export const StatusIcons = {
  success: 'check-circle',
  warning: 'alert-triangle',
  error: 'x-circle',
  info: 'info',
  help: 'help-circle',
  loading: 'loader',
} as const;

// ============================================================================
// EXPORTS
// ============================================================================

export default Icon;
