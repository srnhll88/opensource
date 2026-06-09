/**
 * Design System V2 - Switch Component
 *
 * Premium toggle switch with advanced visual effects and animations.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl)
 * - 9 visual variants (default, ios, outline, minimal, glass, gradient, pill, neon, material)
 * - 20+ animations (entrance, exit, toggle, track, thumb, slide, border)
 * - Smooth spring animations with Reanimated
 * - iOS-style sliding thumb design
 * - Gradient track when on (40+ gradient options)
 * - Glow effects with customizable intensity
 * - Icon in thumb (sun/moon, check/x, custom)
 * - Track animations (shimmer, pulse, flow, gradient shift)
 * - Thumb animations (bounce, flip, rotate, scale, wobble)
 * - Toggle animations (slide, fade, bounce, elastic, spring)
 * - Border animations (pulse, glow, shimmer)
 * - 3D depth effect on thumb
 * - Loading state with progress indicator
 * - Skeleton and error states
 * - Advanced haptic feedback with patterns
 * - Full responsive system with ResponsiveValue
 * - Label and helper text support
 * - Full accessibility with switch role
 * - useReducedMotion support
 * - Token-based design (100%)
 * - Performance optimized with React.memo
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useMemo, useCallback, useEffect, memo } from 'react';
import { ColorValue, ViewStyle, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  interpolateColor,
  interpolate,
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  SlideInLeft,
  SlideInRight,
  SlideInUp,
  SlideInDown,
  ZoomIn,
  BounceIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

// Tokens
import { spacing } from '../tokens';
import { borderRadius } from '../tokens';
import { shadows, coloredShadows, GlowColor } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { iconSize } from '../tokens/iconography';
import { typography } from '../tokens';
import { enterTransitions } from '../tokens';

// Theme
import { useTheme } from '../theme';

// Utils
import { withOpacity } from '../utils/colorUtils';
import { useResponsiveValue } from '../utils/responsive';
import type { ResponsiveValue } from '../utils/responsive';

// Hooks
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// Base Components
import { Pressable } from './Pressable';
import { Icon, FeatherIconName } from './Icon';
import { Text } from './Text';
import { Box } from './Box';

// ============================================================================
// TYPES
// ============================================================================

export type SwitchSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type SwitchVariant =
  | 'default' // Standard switch
  | 'ios' // iOS-style
  | 'outline' // Outline track
  | 'minimal' // Minimal design
  | 'glass' // Glassmorphism
  | 'gradient' // Gradient track
  | 'pill' // Pill-shaped
  | 'neon' // Neon border
  | 'material'; // Material Design

export type EntranceAnimationType =
  | 'fadeIn'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'zoomIn'
  | 'bounceIn'
  | 'none';

export type ToggleAnimationType =
  | 'slide' // Standard slide
  | 'fade' // Fade + slide
  | 'bounce' // Bouncy slide
  | 'elastic' // Elastic spring
  | 'spring' // Spring physics
  | 'none';

export type ThumbAnimationType =
  | 'bounce' // Bounce on toggle
  | 'flip' // Flip 180deg
  | 'rotate' // Rotate 360deg
  | 'scale' // Scale pulse
  | 'wobble' // Wobble effect
  | 'none';

export type TrackAnimationType =
  | 'shimmer' // Shimmer effect
  | 'pulse' // Pulsing track
  | 'flow' // Flowing animation
  | 'gradientShift' // Gradient shift
  | 'none';

export type BorderAnimationType =
  | 'pulse' // Pulsing border
  | 'glow' // Glowing border
  | 'shimmer' // Shimmer effect
  | 'none';

export type HapticPattern = 'single' | 'double' | 'triple';
type SwitchGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type SwitchTransform = NonNullable<ViewStyle['transform']>;

export interface SwitchProps {
  // State
  value: boolean;
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;

  // Content
  label?: string;
  helperText?: string;
  labelPosition?: 'left' | 'right';

  // Sizing & Layout
  size?: ResponsiveValue<SwitchSize>;
  variant?: SwitchVariant;
  style?: ViewStyle;

  // Colors
  trackColorOn?: string;
  trackColorOff?: string;
  thumbColor?: string;
  color?: string;

  // Gradient
  gradient?: GradientName;

  // Icons in thumb
  thumbIconOn?: FeatherIconName;
  thumbIconOff?: FeatherIconName;

  // Effects
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: 'sm' | 'md' | 'lg';

  // Animations
  animate?: boolean | EntranceAnimationType;
  animateDelay?: number;
  toggleAnimation?: ToggleAnimationType;
  thumbAnimation?: ThumbAnimationType;
  trackAnimation?: TrackAnimationType;
  borderAnimation?: BorderAnimationType;

  // Callbacks
  onValueChange?: (value: boolean) => void;

  // Haptic feedback
  haptic?: boolean;
  hapticPattern?: HapticPattern;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

interface SizeConfig {
  trackWidth: number;
  trackHeight: number;
  thumbSize: number;
  thumbOffset: number;
  iconSize: number;
  fontSize: number;
  borderWidth: number;
}

const SIZE_CONFIGS: Record<SwitchSize, SizeConfig> = {
  xs: {
    trackWidth: 32,
    trackHeight: 18,
    thumbSize: 14,
    thumbOffset: 12,
    iconSize: iconSize.xs,
    fontSize: typography.fontSize.xs,
    borderWidth: 1,
  },
  sm: {
    trackWidth: 40,
    trackHeight: 24,
    thumbSize: 20,
    thumbOffset: 18,
    iconSize: iconSize.sm,
    fontSize: typography.fontSize.sm,
    borderWidth: 1.5,
  },
  md: {
    trackWidth: 52,
    trackHeight: 32,
    thumbSize: 28,
    thumbOffset: 22,
    iconSize: iconSize.md,
    fontSize: typography.fontSize.base,
    borderWidth: 2,
  },
  lg: {
    trackWidth: 64,
    trackHeight: 38,
    thumbSize: 34,
    thumbOffset: 28,
    iconSize: iconSize.lg,
    fontSize: typography.fontSize.lg,
    borderWidth: 2,
  },
  xl: {
    trackWidth: 76,
    trackHeight: 44,
    thumbSize: 40,
    thumbOffset: 34,
    iconSize: iconSize.xl,
    fontSize: typography.fontSize.xl,
    borderWidth: 2.5,
  },
};

const SPRING_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 8, stiffness: 400 };
const ELASTIC_CONFIG = { damping: 5, stiffness: 200 };
const SMOOTH_CONFIG = { damping: 20, stiffness: 180 };

// ============================================================================
// COMPONENT
// ============================================================================

export const Switch = memo<SwitchProps>(
  ({
    // State
    value,
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,

    // Content
    label,
    helperText,
    labelPosition = 'right',

    // Sizing & Layout
    size: sizeProp = 'md',
    variant = 'default',
    style,

    // Colors
    trackColorOn,
    trackColorOff,
    thumbColor,
    color,

    // Gradient
    gradient: gradientProp,

    // Icons
    thumbIconOn,
    thumbIconOff,

    // Effects
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',

    // Animations
    animate = false,
    animateDelay = 0,
    toggleAnimation = 'slide',
    thumbAnimation = 'none',
    trackAnimation = 'none',
    borderAnimation = 'none',

    // Callbacks
    onValueChange,

    // Haptic
    haptic = true,
    hapticPattern = 'single',

    // Accessibility
    accessibilityLabel,
    accessibilityHint,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { trigger: triggerHapticFeedback } = useHaptic();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];

    // Get gradient colors
    const gradientColors = useMemo<SwitchGradientColors | null>(() => {
      if (gradientProp) {
        const resolved = gradients[gradientProp] || gradients.primary;
        return resolved.length >= 2
          ? ([
              resolved[0] ?? '#6366F1',
              resolved[1] ?? resolved[0] ?? '#818CF8',
              ...resolved.slice(2),
            ] as SwitchGradientColors)
          : null;
      }
      return null;
    }, [gradientProp]);

    // Get glow shadow
    const glowShadow = useMemo(() => {
      if (glow && value && !disabled) {
        return coloredShadows[glowColor]?.[glowIntensity] || coloredShadows.primary.md;
      }
      return null;
    }, [glow, value, disabled, glowColor, glowIntensity]);

    // Colors
    const primaryColor = color || trackColorOn || theme.colors.interactive.primary;
    const offColor = trackColorOff || withOpacity(theme.colors.text.secondary, 0.3);
    const disabledColor = theme.colors.surface.disabled;

    // Animation values
    const progress = useSharedValue(value ? 1 : 0);
    const thumbScale = useSharedValue(1);
    const thumbRotate = useSharedValue(0);
    const trackPulse = useSharedValue(1);
    const borderPulse = useSharedValue(1);
    const shimmerX = useSharedValue(-1);
    const glowOpacity = useSharedValue(value ? 1 : 0);
    const loadingProgress = useSharedValue(0);

    // Cleanup animations on unmount
    useEffect(() => {
      return () => {
        cancelAnimation(progress);
        cancelAnimation(thumbScale);
        cancelAnimation(thumbRotate);
        cancelAnimation(trackPulse);
        cancelAnimation(borderPulse);
        cancelAnimation(shimmerX);
        cancelAnimation(glowOpacity);
        cancelAnimation(loadingProgress);
      };
    }, []);

    // Update toggle animation
    useEffect(() => {
      if (!shouldAnimateVisuals || toggleAnimation === 'none') {
        progress.value = value ? 1 : 0;
        glowOpacity.value = value ? 1 : 0;
        return;
      }

      switch (toggleAnimation) {
        case 'bounce':
          progress.value = withSpring(value ? 1 : 0, BOUNCE_CONFIG);
          break;
        case 'elastic':
          progress.value = withSpring(value ? 1 : 0, ELASTIC_CONFIG);
          break;
        case 'spring':
          progress.value = withSpring(value ? 1 : 0, SPRING_CONFIG);
          break;
        case 'slide':
        case 'fade':
          progress.value = withSpring(value ? 1 : 0, SMOOTH_CONFIG);
          break;
        default:
          progress.value = withTiming(value ? 1 : 0, { duration: 250 });
      }

      glowOpacity.value = withTiming(value ? 1 : 0, { duration: 200 });
    }, [value, toggleAnimation, shouldAnimateVisuals]);

    // Thumb animation
    useEffect(() => {
      if (!shouldAnimateVisuals || thumbAnimation === 'none') {
        thumbScale.value = 1;
        thumbRotate.value = 0;
        return;
      }

      switch (thumbAnimation) {
        case 'bounce':
          thumbScale.value = withSequence(
            withSpring(1.2, BOUNCE_CONFIG),
            withSpring(1, SPRING_CONFIG)
          );
          break;
        case 'flip':
          thumbRotate.value = withSpring(value ? 180 : 0, SPRING_CONFIG);
          break;
        case 'rotate':
          thumbRotate.value = withSpring(value ? 360 : 0, SMOOTH_CONFIG);
          break;
        case 'scale':
          thumbScale.value = withSequence(
            withTiming(1.15, { duration: 150 }),
            withTiming(1, { duration: 150 })
          );
          break;
        case 'wobble':
          thumbRotate.value = withSequence(
            withTiming(10, { duration: 100 }),
            withTiming(-10, { duration: 100 }),
            withTiming(5, { duration: 100 }),
            withTiming(0, { duration: 100 })
          );
          break;
      }
    }, [value, thumbAnimation, shouldAnimateVisuals]);

    // Track animations
    useEffect(() => {
      if (!shouldAnimateVisuals || trackAnimation === 'none' || !value) {
        cancelAnimation(trackPulse);
        cancelAnimation(shimmerX);
        trackPulse.value = 1;
        shimmerX.value = -1;
        return;
      }

      switch (trackAnimation) {
        case 'pulse':
          trackPulse.value = withRepeat(
            withSequence(withTiming(1.05, { duration: 800 }), withTiming(1, { duration: 800 })),
            -1,
            false
          );
          break;
        case 'shimmer':
        case 'flow':
          shimmerX.value = withRepeat(
            withTiming(1, { duration: 2000, easing: Easing.linear }),
            -1,
            false
          );
          break;
        case 'gradientShift':
          trackPulse.value = withRepeat(
            withSequence(withTiming(1.1, { duration: 1500 }), withTiming(1, { duration: 1500 })),
            -1,
            false
          );
          break;
      }
    }, [trackAnimation, value, shouldAnimateVisuals]);

    // Border animations
    useEffect(() => {
      if (!shouldAnimateVisuals || borderAnimation === 'none' || !value) {
        cancelAnimation(borderPulse);
        borderPulse.value = 1;
        return;
      }

      switch (borderAnimation) {
        case 'pulse':
          borderPulse.value = withRepeat(
            withSequence(withTiming(1.1, { duration: 800 }), withTiming(1, { duration: 800 })),
            -1,
            false
          );
          break;
        case 'glow':
          borderPulse.value = withRepeat(
            withSequence(withTiming(1.3, { duration: 1000 }), withTiming(1, { duration: 1000 })),
            -1,
            false
          );
          break;
        case 'shimmer':
          borderPulse.value = withRepeat(
            withSequence(withTiming(1.15, { duration: 1200 }), withTiming(1, { duration: 1200 })),
            -1,
            false
          );
          break;
      }
    }, [borderAnimation, value, shouldAnimateVisuals]);

    // Loading animation
    useEffect(() => {
      if (loading && shouldAnimateVisuals) {
        loadingProgress.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        cancelAnimation(loadingProgress);
        loadingProgress.value = 0;
      }
    }, [loading, shouldAnimateVisuals]);

    // ============================================================================
    // HANDLERS
    // ============================================================================

    const triggerHaptic = useCallback(() => {
      if (!haptic) return;

      switch (hapticPattern) {
        case 'single':
          triggerHapticFeedback('light');
          break;
        case 'double':
          triggerHapticFeedback('light');
          setTimeout(() => {
            triggerHapticFeedback('light');
          }, 50);
          break;
        case 'triple':
          triggerHapticFeedback('light');
          setTimeout(() => {
            triggerHapticFeedback('light');
          }, 50);
          setTimeout(() => {
            triggerHapticFeedback('light');
          }, 100);
          break;
      }
    }, [haptic, hapticPattern, triggerHapticFeedback]);

    const handlePressIn = useCallback(() => {
      'worklet';
      if (disabled || loading || skeleton) return;
      thumbScale.value = withSpring(1.1, SPRING_CONFIG);
    }, [disabled, loading, skeleton]);

    const handlePressOut = useCallback(() => {
      'worklet';
      thumbScale.value = withSpring(1, SPRING_CONFIG);
    }, []);

    const handlePress = useCallback(() => {
      if (disabled || loading || skeleton) return;

      triggerHaptic();
      onValueChange?.(!value);
    }, [disabled, loading, skeleton, value, onValueChange, triggerHaptic]);

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const animatedTrackStyle = useAnimatedStyle<ViewStyle>(() => {
      if (gradientProp && !disabled && !skeleton) {
        return {
          opacity: disabled ? 0.5 : skeleton ? 0.3 : 1,
          transform: [{ scale: trackPulse.value }] as SwitchTransform,
        };
      }

      const backgroundColor = interpolateColor(
        progress.value,
        [0, 1],
        [
          disabled || skeleton ? disabledColor : offColor,
          disabled || skeleton ? disabledColor : primaryColor,
        ]
      );

      return {
        backgroundColor,
        opacity: disabled ? 0.5 : skeleton ? 0.3 : 1,
        transform: [{ scale: trackPulse.value }] as SwitchTransform,
      };
    }, [gradientProp, disabled, skeleton, disabledColor, offColor, primaryColor]);

    const animatedGradientStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        opacity: progress.value,
        transform: [{ scale: trackPulse.value }] as SwitchTransform,
      };
    }, []);

    const animatedThumbStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateX = interpolate(
        progress.value,
        [0, 1],
        [sizeConfig.borderWidth * 2, sizeConfig.thumbOffset]
      );

      return {
        transform: [
          { translateX },
          { scale: thumbScale.value },
          { rotate: `${thumbRotate.value}deg` },
        ] as SwitchTransform,
      };
    }, [sizeConfig]);

    const animatedGlowStyle = useAnimatedStyle(() => {
      return {
        opacity: glowOpacity.value * borderPulse.value,
      };
    }, []);

    const animatedShimmerStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [{ translateX: shimmerX.value * sizeConfig.trackWidth * 2 }] as SwitchTransform,
      };
    }, [sizeConfig]);

    const animatedBorderStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [{ scale: borderPulse.value }] as SwitchTransform,
      };
    }, []);

    // ============================================================================
    // STYLES
    // ============================================================================

    const getVariantStyles = useCallback((): ViewStyle => {
      const isActive = value;
      const baseRadius = sizeConfig.trackHeight / 2;

      let base: ViewStyle = {
        width: sizeConfig.trackWidth,
        height: sizeConfig.trackHeight,
        borderRadius: baseRadius,
        justifyContent: 'center',
        overflow: 'hidden',
      };

      if (skeleton) {
        base.backgroundColor = withOpacity(theme.colors.text.secondary, 0.1);
        base.borderWidth = sizeConfig.borderWidth;
        base.borderColor = withOpacity(theme.colors.border.primary, 0.2);
        return base;
      }

      if (disabled) {
        base.backgroundColor = disabledColor;
        return base;
      }

      if (error) {
        base.borderWidth = sizeConfig.borderWidth;
        base.borderColor = theme.colors.semantic.error;
        base.backgroundColor = withOpacity(theme.colors.semantic.error, 0.1);
        return base;
      }

      switch (variant) {
        case 'outline':
          base.backgroundColor = 'transparent';
          base.borderWidth = sizeConfig.borderWidth;
          base.borderColor = isActive ? primaryColor : offColor;
          break;

        case 'minimal':
          base.backgroundColor = isActive
            ? withOpacity(primaryColor, 0.2)
            : withOpacity(theme.colors.text.secondary, 0.1);
          break;

        case 'glass':
          base.backgroundColor = isActive
            ? withOpacity(primaryColor, 0.25)
            : withOpacity(theme.colors.surface.primary, 0.5);
          base.borderWidth = 1;
          base.borderColor = withOpacity(
            isActive ? primaryColor : theme.colors.border.primary,
            0.3
          );
          break;

        case 'gradient':
          base.backgroundColor = isActive ? 'transparent' : offColor;
          break;

        case 'pill':
          base.borderRadius = sizeConfig.trackHeight;
          base.backgroundColor = 'transparent';
          break;

        case 'neon':
          base.backgroundColor = theme.colors.surface.primary;
          base.borderWidth = sizeConfig.borderWidth;
          base.borderColor = isActive
            ? primaryColor
            : withOpacity(theme.colors.border.primary, 0.3);
          break;

        case 'material':
          base.backgroundColor = 'transparent';
          break;

        case 'ios':
          base.backgroundColor = 'transparent';
          break;

        default: // 'default'
          // Background color handled by animated style
          break;
      }

      return base;
    }, [
      variant,
      value,
      disabled,
      error,
      skeleton,
      primaryColor,
      offColor,
      theme,
      sizeConfig,
      disabledColor,
    ]);

    const thumbStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        width: sizeConfig.thumbSize,
        height: sizeConfig.thumbSize,
        borderRadius: sizeConfig.thumbSize / 2,
        backgroundColor: thumbColor || theme.colors.text.onSecondary,
        alignItems: 'center',
        justifyContent: 'center',
        // iOS-style shadow
        ...Platform.select({
          ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
          },
          android: {
            elevation: 4,
          },
        }),
      };

      if (skeleton) {
        base.backgroundColor = withOpacity(theme.colors.text.secondary, 0.2);
      }

      // 3D variants have more pronounced shadow
      if (variant === 'material' || variant === 'ios') {
        Object.assign(
          base,
          Platform.select({
            ios: {
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.3,
              shadowRadius: 5,
            },
            android: {
              elevation: 6,
            },
          })
        );
      }

      return base;
    }, [sizeConfig, thumbColor, variant, skeleton, theme]);

    // ============================================================================
    // ENTRANCE ANIMATION
    // ============================================================================

    const entranceAnimation = useMemo(() => {
      if (!animate || !shouldAnimateVisuals) return undefined;

      const animType = typeof animate === 'string' ? animate : 'fadeIn';

      const animations: Record<EntranceAnimationType, any> = {
        fadeIn: FadeIn.duration(250).delay(animateDelay),
        slideLeft: SlideInLeft.duration(300).delay(animateDelay).springify(),
        slideRight: SlideInRight.duration(300).delay(animateDelay).springify(),
        slideUp: SlideInUp.duration(300).delay(animateDelay).springify(),
        slideDown: SlideInDown.duration(300).delay(animateDelay).springify(),
        zoomIn: ZoomIn.duration(250).delay(animateDelay),
        bounceIn: BounceIn.duration(400).delay(animateDelay),
        none: undefined,
      };

      return animations[animType];
    }, [animate, animateDelay, shouldAnimateVisuals]);

    // ============================================================================
    // RENDER HELPERS
    // ============================================================================

    const thumbContent = useMemo(() => {
      if (loading) {
        return (
          <ActivityIndicator
            accessibilityRole="progressbar"
            accessibilityLabel="Switch loading"
            size="small"
            color={theme.colors.text.tertiary}
            style={{
              transform: [
                {
                  scale:
                    size === 'xs'
                      ? 0.5
                      : size === 'sm'
                        ? 0.6
                        : size === 'lg'
                          ? 0.9
                          : size === 'xl'
                            ? 1
                            : 0.75,
                },
              ],
            }}
          />
        );
      }

      if (skeleton) return null;

      const iconName = value ? thumbIconOn : thumbIconOff;
      if (iconName) {
        return (
          <Icon
            name={iconName}
            size={sizeConfig.iconSize}
            color={value ? primaryColor : theme.colors.text.tertiary}
          />
        );
      }

      return null;
    }, [
      loading,
      skeleton,
      value,
      thumbIconOn,
      thumbIconOff,
      sizeConfig.iconSize,
      primaryColor,
      theme,
      size,
    ]);

    // ============================================================================
    // ACCESSIBILITY
    // ============================================================================

    const errorMessage = typeof error === 'string' ? error : undefined;

    const accessibilityProps = useMemo(
      () => ({
        accessible: true,
        accessibilityLabel: accessibilityLabel || label || 'Switch',
        accessibilityHint: accessibilityHint || errorMessage || helperText,
        accessibilityState: {
          checked: value,
          disabled: disabled || loading || skeleton,
        },
      }),
      [
        accessibilityLabel,
        accessibilityHint,
        label,
        errorMessage,
        helperText,
        value,
        disabled,
        loading,
        skeleton,
      ]
    );

    // ============================================================================
    // RENDER
    // ============================================================================

    const trackStyle = getVariantStyles();

    const labelElement = useMemo(() => {
      if (!label) return null;

      return (
        <Pressable
          accessibilityRole="button"
          onPress={handlePress}
          disabled={disabled || loading || skeleton}
          style={[styles.labelContainer, labelPosition === 'left' && styles.labelLeft]}
          haptic={false}
          accessible={false}
          importantForAccessibility="no"
        >
          <Text
            variant="body"
            style={{ fontSize: sizeConfig.fontSize }}
            color={
              skeleton
                ? 'transparent'
                : disabled
                  ? theme.colors.text.disabled
                  : error
                    ? theme.colors.semantic.error
                    : theme.colors.text.primary
            }
          >
            {label}
          </Text>
        </Pressable>
      );
    }, [
      label,
      handlePress,
      disabled,
      loading,
      skeleton,
      labelPosition,
      sizeConfig.fontSize,
      error,
      theme,
    ]);

    return (
      <Animated.View style={[styles.wrapper, style]} entering={entranceAnimation} testID={testID}>
        <Box
          flexDirection="row"
          alignItems="center"
          style={[styles.row, labelPosition === 'left' && styles.rowReverse]}
        >
          {/* Glow layer */}
          {shouldAnimateVisuals && glow && glowShadow && !disabled && !skeleton && (
            <Animated.View
              style={[
                styles.glowLayer,
                {
                  width: sizeConfig.trackWidth,
                  height: sizeConfig.trackHeight,
                  borderRadius: sizeConfig.trackHeight / 2,
                  ...glowShadow,
                },
                animatedGlowStyle,
              ]}
              pointerEvents="none"
            />
          )}

          {/* Switch */}
          <Pressable
            accessibilityRole="switch"
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading || skeleton}
            haptic={false} // We handle haptics manually
            {...accessibilityProps}
          >
            <Animated.View style={[trackStyle, animatedTrackStyle, animatedBorderStyle]}>
              {/* Gradient background */}
              {variant === 'gradient' && gradientColors && !disabled && !skeleton && (
                <Animated.View style={[StyleSheet.absoluteFill, animatedGradientStyle]}>
                  <LinearGradient
                    colors={gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
              )}

              {/* Shimmer effect */}
              {shouldAnimateVisuals &&
                (trackAnimation === 'shimmer' || trackAnimation === 'flow') &&
                value &&
                !disabled &&
                !skeleton && (
                  <Animated.View
                    style={[styles.shimmer, animatedShimmerStyle]}
                    pointerEvents="none"
                  />
                )}

              {/* Thumb */}
              <Animated.View style={[thumbStyle, animatedThumbStyle]}>{thumbContent}</Animated.View>
            </Animated.View>
          </Pressable>

          {/* Label */}
          {labelElement}
        </Box>

        {/* Helper or Error Text */}
        {(helperText || errorMessage) && (
          <Text
            variant="caption"
            color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
            style={[
              styles.helperText,
              {
                marginLeft: labelPosition === 'right' ? sizeConfig.trackWidth + spacing[3] : 0,
              },
            ]}
            accessibilityLiveRegion={errorMessage ? 'assertive' : 'polite'}
          >
            {errorMessage || helperText}
          </Text>
        )}
      </Animated.View>
    );
  }
);

Switch.displayName = 'Switch';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  row: {
    // Handled by Box component
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  labelContainer: {
    marginLeft: spacing[3],
  },
  labelLeft: {
    marginLeft: 0,
    marginRight: spacing[3],
  },
  helperText: {
    marginTop: spacing[1],
  },
  glowLayer: {
    position: 'absolute',
  },
  shimmer: {
    position: 'absolute',
    width: '30%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Dark mode toggle with sun/moon icons
 */
export const DarkModeSwitch: React.FC<
  Omit<SwitchProps, 'thumbIconOn' | 'thumbIconOff' | 'variant' | 'gradient'>
> = memo((props) => (
  <Switch
    variant="gradient"
    thumbIconOn="moon"
    thumbIconOff="sun"
    gradient="primary"
    glow
    glowColor="primary"
    thumbAnimation="rotate"
    {...props}
  />
));

DarkModeSwitch.displayName = 'DarkModeSwitch';

/**
 * Success/Error toggle with check/x icons
 */
export const ToggleSwitch: React.FC<Omit<SwitchProps, 'thumbIconOn' | 'thumbIconOff'>> = memo(
  (props) => <Switch thumbIconOn="check" thumbIconOff="x" thumbAnimation="bounce" {...props} />
);

ToggleSwitch.displayName = 'ToggleSwitch';

/**
 * Gradient switch with glow
 */
export const GradientSwitch: React.FC<
  Omit<SwitchProps, 'variant' | 'gradient' | 'glow'> & { gradient?: GradientName }
> = memo(({ gradient = 'primary', ...props }) => (
  <Switch
    variant="gradient"
    gradient={gradient}
    glow
    glowColor="primary"
    toggleAnimation="elastic"
    trackAnimation="pulse"
    {...props}
  />
));

GradientSwitch.displayName = 'GradientSwitch';

/**
 * Glass switch with subtle effect
 */
export const GlassSwitch: React.FC<Omit<SwitchProps, 'variant'>> = memo((props) => (
  <Switch variant="glass" toggleAnimation="fade" thumbAnimation="scale" {...props} />
));

GlassSwitch.displayName = 'GlassSwitch';

/**
 * Neon switch with border animation
 */
export const NeonSwitch: React.FC<Omit<SwitchProps, 'variant' | 'borderAnimation'>> = memo(
  (props) => <Switch variant="neon" borderAnimation="glow" thumbAnimation="flip" {...props} />
);

NeonSwitch.displayName = 'NeonSwitch';

/**
 * iOS-style switch
 */
export const IOSSwitch: React.FC<Omit<SwitchProps, 'variant'>> = memo((props) => (
  <Switch variant="ios" toggleAnimation="spring" {...props} />
));

IOSSwitch.displayName = 'IOSSwitch';

// ============================================================================
// EXPORTS
// ============================================================================

export default Switch;
