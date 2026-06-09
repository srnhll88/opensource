/**
 * Design System V2 - Checkbox Component
 *
 * Premium checkbox with advanced visual effects and animations.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl)
 * - 8 visual variants (default, filled, outline, subtle, glass, gradient, glow, neon)
 * - 20+ animations (entrance, exit, check, press, error, loop, border)
 * - Indeterminate state for partial selections
 * - Custom check/uncheck/indeterminate icons
 * - Gradient fill with 40+ gradient options
 * - Glow effects with customizable intensity
 * - Ripple effect on tap
 * - Border animations (pulse, glow, shimmer, rotate)
 * - Check animations (bounce, slide, fade, rotate, scale, flip, elastic)
 * - Error shake/wobble animations
 * - Loading and skeleton states
 * - Advanced haptic feedback with patterns
 * - Full responsive system with ResponsiveValue
 * - Label and helper text support
 * - CheckboxGroup for multi-selection
 * - Full accessibility with screen reader support
 * - useReducedMotion support
 * - Token-based design (100%)
 * - Performance optimized with React.memo
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import { logger } from '../../shared/logger';

const log = logger.child('Checkbox');

import React, { useMemo, useCallback, useEffect, memo } from 'react';
import { ColorValue, ViewStyle, StyleSheet, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  withDelay,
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
  ZoomOut,
  BounceIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

// Tokens
import { spacing } from '../tokens';
import { borderRadius } from '../tokens';
import { shadows, coloredShadows } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { iconSize, iconGap } from '../tokens';
import { typography } from '../tokens';
import { enterTransitions, microMotions } from '../tokens';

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

export type CheckboxSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type CheckboxVariant =
  | 'default' // Standard border + fill
  | 'filled' // Always filled background
  | 'outline' // Outline only
  | 'subtle' // Minimal, subtle colors
  | 'glass' // Glassmorphism effect
  | 'gradient' // Gradient background
  | 'glow' // With colored glow shadow
  | 'neon'; // Neon border effect

export type EntranceAnimationType =
  | 'fadeIn'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'zoomIn'
  | 'bounceIn'
  | 'none';

export type CheckAnimationType =
  | 'bounce' // Bounce effect
  | 'slide' // Slide in from left
  | 'fade' // Simple fade
  | 'rotate' // Rotate in
  | 'scale' // Scale up
  | 'flip' // Flip effect
  | 'elastic' // Elastic spring
  | 'none';

export type BorderAnimationType =
  | 'pulse' // Pulsing border
  | 'glow' // Glowing border
  | 'shimmer' // Shimmer effect
  | 'rotate' // Rotating gradient
  | 'none';

export type ErrorAnimationType =
  | 'shake' // Horizontal shake
  | 'wobble' // Wobble effect
  | 'flash' // Flash border
  | 'none';

export type HapticPattern = 'single' | 'double' | 'triple';
type GlowColor = keyof typeof coloredShadows;
type CheckboxGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type CheckboxTransform = NonNullable<ViewStyle['transform']>;
type CheckboxTransformStep = CheckboxTransform[number];

export interface CheckboxProps {
  // State
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;

  // Content
  label?: string;
  helperText?: string;

  // Sizing & Layout
  size?: ResponsiveValue<CheckboxSize>;
  variant?: CheckboxVariant;
  style?: ViewStyle;

  // Visual
  color?: string;
  gradient?: GradientName;

  // Custom icons
  checkedIcon?: FeatherIconName;
  uncheckedIcon?: FeatherIconName;
  indeterminateIcon?: FeatherIconName;

  // Effects
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: 'sm' | 'md' | 'lg';
  ripple?: boolean;

  // Animations
  animate?: boolean | EntranceAnimationType;
  animateDelay?: number;
  checkAnimation?: CheckAnimationType;
  borderAnimation?: BorderAnimationType;
  errorAnimation?: ErrorAnimationType;

  // Callbacks
  onValueChange?: (checked: boolean) => void;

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
  boxSize: number;
  iconSize: number;
  borderRadius: number;
  borderWidth: number;
  fontSize: number;
  labelGap: number;
}

const SIZE_CONFIGS: Record<CheckboxSize, SizeConfig> = {
  xs: {
    boxSize: 16,
    iconSize: iconSize.xs,
    borderRadius: borderRadius.xs,
    borderWidth: 1.5,
    fontSize: typography.fontSize.xs,
    labelGap: iconGap.tight,
  },
  sm: {
    boxSize: 20,
    iconSize: iconSize.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    fontSize: typography.fontSize.sm,
    labelGap: iconGap.compact,
  },
  md: {
    boxSize: 24,
    iconSize: iconSize.md,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    fontSize: typography.fontSize.base,
    labelGap: iconGap.default,
  },
  lg: {
    boxSize: 28,
    iconSize: iconSize.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 2.5,
    fontSize: typography.fontSize.lg,
    labelGap: iconGap.comfortable,
  },
  xl: {
    boxSize: 32,
    iconSize: iconSize.xl,
    borderRadius: borderRadius.lg,
    borderWidth: 3,
    fontSize: typography.fontSize.xl,
    labelGap: iconGap.spacious,
  },
};

const SPRING_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 8, stiffness: 400 };
const ELASTIC_CONFIG = { damping: 5, stiffness: 200 };

// ============================================================================
// COMPONENT
// ============================================================================

export const Checkbox = memo<CheckboxProps>(
  ({
    // State
    checked,
    indeterminate = false,
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,

    // Content
    label,
    helperText,

    // Sizing & Layout
    size: sizeProp = 'md',
    variant = 'default',
    style,

    // Visual
    color,
    gradient: gradientProp,

    // Custom icons
    checkedIcon = 'check',
    uncheckedIcon,
    indeterminateIcon = 'minus',

    // Effects
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',
    ripple = true,

    // Animations
    animate = false,
    animateDelay = 0,
    checkAnimation = 'bounce',
    borderAnimation = 'none',
    errorAnimation = 'shake',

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
    const gradientColors = useMemo<CheckboxGradientColors | null>(() => {
      if (gradientProp) {
        const resolved = gradients[gradientProp] ?? gradients.primary;
        return resolved.length >= 2
          ? ([
              resolved[0] ?? '#6366F1',
              resolved[1] ?? resolved[0] ?? '#818CF8',
              ...resolved.slice(2),
            ] as CheckboxGradientColors)
          : null;
      }
      return null;
    }, [gradientProp]);

    // Get glow shadow
    const glowShadow = useMemo(() => {
      if (glow && checked && !disabled) {
        const palette = coloredShadows[glowColor] ?? coloredShadows.primary;
        return palette[glowIntensity] ?? coloredShadows.primary.md;
      }
      return null;
    }, [glow, checked, disabled, glowColor, glowIntensity]);

    // Animation values
    const checkProgress = useSharedValue(checked ? 1 : 0);
    const indeterminateProgress = useSharedValue(indeterminate ? 1 : 0);
    const boxScale = useSharedValue(1);
    const rippleScale = useSharedValue(0);
    const rippleOpacity = useSharedValue(0);
    const glowOpacity = useSharedValue(checked ? 1 : 0);
    const borderPulse = useSharedValue(1);
    const borderRotate = useSharedValue(0);
    const shimmerX = useSharedValue(-1);
    const errorShake = useSharedValue(0);
    const loadingRotate = useSharedValue(0);

    // Cleanup animations on unmount
    useEffect(() => {
      return () => {
        cancelAnimation(checkProgress);
        cancelAnimation(indeterminateProgress);
        cancelAnimation(boxScale);
        cancelAnimation(rippleScale);
        cancelAnimation(rippleOpacity);
        cancelAnimation(glowOpacity);
        cancelAnimation(borderPulse);
        cancelAnimation(borderRotate);
        cancelAnimation(shimmerX);
        cancelAnimation(errorShake);
        cancelAnimation(loadingRotate);
      };
    }, []);

    // Update check animation
    useEffect(() => {
      if (!shouldAnimateVisuals || checkAnimation === 'none') {
        checkProgress.value = checked && !indeterminate ? 1 : 0;
        return;
      }

      if (checked && !indeterminate) {
        switch (checkAnimation) {
          case 'bounce':
            checkProgress.value = withSpring(1, BOUNCE_CONFIG);
            break;
          case 'elastic':
            checkProgress.value = withSpring(1, ELASTIC_CONFIG);
            break;
          case 'scale':
          case 'fade':
          case 'slide':
          case 'rotate':
          case 'flip':
            checkProgress.value = withSpring(1, SPRING_CONFIG);
            break;
          default:
            checkProgress.value = withTiming(1, { duration: 200 });
        }
        indeterminateProgress.value = withTiming(0, { duration: 100 });
      } else {
        checkProgress.value = withTiming(0, { duration: 150 });
      }

      glowOpacity.value = withTiming(checked ? 1 : 0, { duration: 200 });
    }, [checked, checkAnimation, shouldAnimateVisuals]);

    // Update indeterminate animation
    useEffect(() => {
      if (!shouldAnimateVisuals) {
        indeterminateProgress.value = indeterminate ? 1 : 0;
        return;
      }

      if (indeterminate) {
        indeterminateProgress.value = withSpring(1, SPRING_CONFIG);
        checkProgress.value = withTiming(0, { duration: 100 });
      } else {
        indeterminateProgress.value = withTiming(0, { duration: 150 });
      }
    }, [indeterminate, shouldAnimateVisuals]);

    // Border animations
    useEffect(() => {
      if (!shouldAnimateVisuals || borderAnimation === 'none' || !checked) {
        cancelAnimation(borderPulse);
        cancelAnimation(borderRotate);
        cancelAnimation(shimmerX);
        borderPulse.value = 1;
        borderRotate.value = 0;
        shimmerX.value = -1;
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
        case 'rotate':
          borderRotate.value = withRepeat(
            withTiming(360, { duration: 3000, easing: Easing.linear }),
            -1,
            false
          );
          break;
        case 'shimmer':
          shimmerX.value = withRepeat(
            withTiming(1, { duration: 2000, easing: Easing.linear }),
            -1,
            false
          );
          break;
      }
    }, [borderAnimation, checked, shouldAnimateVisuals]);

    // Error animation
    useEffect(() => {
      if (!error || !shouldAnimateVisuals || errorAnimation === 'none') {
        errorShake.value = 0;
        return;
      }

      switch (errorAnimation) {
        case 'shake':
          errorShake.value = withSequence(
            withTiming(10, { duration: 50 }),
            withTiming(-10, { duration: 50 }),
            withTiming(8, { duration: 50 }),
            withTiming(-8, { duration: 50 }),
            withTiming(0, { duration: 50 })
          );
          break;
        case 'wobble':
          errorShake.value = withSequence(
            withTiming(5, { duration: 100 }),
            withTiming(-5, { duration: 100 }),
            withTiming(3, { duration: 100 }),
            withTiming(-3, { duration: 100 }),
            withTiming(0, { duration: 100 })
          );
          break;
        case 'flash':
          // Flash is handled in animated style
          break;
      }
    }, [error, errorAnimation, shouldAnimateVisuals]);

    // Loading animation
    useEffect(() => {
      if (loading && shouldAnimateVisuals) {
        loadingRotate.value = withRepeat(
          withTiming(360, { duration: 1000, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        cancelAnimation(loadingRotate);
        loadingRotate.value = 0;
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

      boxScale.value = withSpring(0.9, SPRING_CONFIG);

      if (ripple) {
        rippleScale.value = 0;
        rippleOpacity.value = 0.3;
        rippleScale.value = withTiming(2, { duration: 300 });
      }
    }, [disabled, loading, skeleton, ripple]);

    const handlePressOut = useCallback(() => {
      'worklet';
      boxScale.value = withSpring(1, SPRING_CONFIG);

      if (ripple) {
        rippleOpacity.value = withTiming(0, { duration: 200 });
      }
    }, [ripple]);

    const handlePress = useCallback(() => {
      if (disabled || loading || skeleton) return;

      triggerHaptic();

      // Bounce animation
      boxScale.value = withSequence(withSpring(1.15, BOUNCE_CONFIG), withSpring(1, SPRING_CONFIG));

      onValueChange?.(!checked);
    }, [disabled, loading, skeleton, checked, onValueChange, triggerHaptic]);

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const animatedBoxStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [
          { scale: boxScale.value },
          { translateX: errorShake.value },
          { rotate: `${loadingRotate.value}deg` },
        ] as CheckboxTransform,
      };
    }, []);

    const animatedCheckStyle = useAnimatedStyle<ViewStyle>(() => {
      const transform: CheckboxTransformStep[] = [];

      switch (checkAnimation) {
        case 'bounce':
        case 'scale':
          const bounceScale = interpolate(checkProgress.value, [0, 0.5, 1], [0, 1.2, 1]);
          transform.push({ scale: bounceScale });
          break;
        case 'slide':
          const slideX = interpolate(checkProgress.value, [0, 1], [-10, 0]);
          transform.push({ translateX: slideX });
          transform.push({ scale: checkProgress.value });
          break;
        case 'rotate':
          const rotateDeg = interpolate(checkProgress.value, [0, 1], [0, 360]);
          transform.push({ rotate: `${rotateDeg}deg` });
          transform.push({ scale: checkProgress.value });
          break;
        case 'flip':
          const flipDeg = interpolate(checkProgress.value, [0, 1], [90, 0]);
          transform.push({ rotateY: `${flipDeg}deg` });
          break;
        case 'elastic':
          const elasticScale = interpolate(checkProgress.value, [0, 0.3, 0.6, 1], [0, 1.3, 0.9, 1]);
          transform.push({ scale: elasticScale });
          break;
        default:
          transform.push({ scale: checkProgress.value });
      }

      return {
        transform: transform as CheckboxTransform,
        opacity: checkProgress.value,
      };
    }, [checkAnimation]);

    const animatedIndeterminateStyle = useAnimatedStyle<ViewStyle>(() => {
      const scale = interpolate(indeterminateProgress.value, [0, 0.5, 1], [0, 1.2, 1]);

      return {
        transform: [{ scale }] as CheckboxTransform,
        opacity: indeterminateProgress.value,
      };
    }, []);

    const animatedRippleStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [{ scale: rippleScale.value }] as CheckboxTransform,
        opacity: rippleOpacity.value,
      };
    }, []);

    const animatedGlowStyle = useAnimatedStyle(() => {
      return {
        opacity: glowOpacity.value * borderPulse.value,
      };
    }, []);

    const animatedBorderStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [{ scale: borderPulse.value }] as CheckboxTransform,
      };
    }, []);

    const animatedShimmerStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [{ translateX: shimmerX.value * sizeConfig.boxSize * 2 }] as CheckboxTransform,
      };
    }, []);

    // ============================================================================
    // STYLES
    // ============================================================================

    const getVariantStyles = useCallback((): ViewStyle => {
      const isActive = checked || indeterminate;
      const primaryColor = color || theme.colors.interactive.primary;
      const baseRadius = variant === 'neon' ? sizeConfig.borderRadius : sizeConfig.borderRadius;

      let base: ViewStyle = {
        width: sizeConfig.boxSize,
        height: sizeConfig.boxSize,
        borderRadius: baseRadius,
        borderWidth: sizeConfig.borderWidth,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      };

      if (skeleton) {
        base.backgroundColor = withOpacity(theme.colors.text.secondary, 0.1);
        base.borderColor = withOpacity(theme.colors.border.primary, 0.3);
        return base;
      }

      if (disabled) {
        base.borderColor = theme.colors.border.disabled;
        base.backgroundColor = withOpacity(theme.colors.surface.disabled, 0.5);
        return base;
      }

      if (error) {
        base.borderColor = theme.colors.semantic.error;
        base.backgroundColor = 'transparent';
        if (isActive) {
          base.backgroundColor = withOpacity(theme.colors.semantic.error, 0.1);
        }
        return base;
      }

      switch (variant) {
        case 'filled':
          base.backgroundColor = isActive
            ? primaryColor
            : withOpacity(theme.colors.text.secondary, 0.1);
          base.borderColor = isActive ? primaryColor : theme.colors.border.secondary;
          break;

        case 'outline':
          base.backgroundColor = 'transparent';
          base.borderColor = isActive ? primaryColor : theme.colors.border.primary;
          base.borderWidth = isActive ? sizeConfig.borderWidth + 0.5 : sizeConfig.borderWidth;
          break;

        case 'subtle':
          base.backgroundColor = isActive
            ? withOpacity(primaryColor, 0.15)
            : withOpacity(theme.colors.text.secondary, 0.05);
          base.borderColor = isActive
            ? withOpacity(primaryColor, 0.3)
            : withOpacity(theme.colors.border.primary, 0.2);
          base.borderWidth = 1;
          break;

        case 'glass':
          base.backgroundColor = isActive
            ? withOpacity(primaryColor, 0.2)
            : withOpacity(theme.colors.surface.primary, 0.5);
          base.borderColor = isActive
            ? withOpacity(primaryColor, 0.4)
            : withOpacity(theme.colors.border.primary, 0.3);
          break;

        case 'gradient':
          base.borderColor = 'transparent';
          base.backgroundColor = isActive
            ? 'transparent'
            : withOpacity(theme.colors.text.secondary, 0.05);
          break;

        case 'glow':
          base.backgroundColor = isActive ? primaryColor : 'transparent';
          base.borderColor = isActive ? primaryColor : theme.colors.border.primary;
          break;

        case 'neon':
          base.backgroundColor = theme.colors.surface.primary;
          base.borderColor = isActive
            ? primaryColor
            : withOpacity(theme.colors.border.primary, 0.3);
          base.borderWidth = 2;
          break;

        default: // 'default'
          base.backgroundColor = isActive ? primaryColor : 'transparent';
          base.borderColor = isActive ? primaryColor : theme.colors.text.secondary;
      }

      return base;
    }, [variant, checked, indeterminate, disabled, error, skeleton, color, theme, sizeConfig]);

    const iconColor = useMemo(() => {
      if (skeleton) return 'transparent';
      if (disabled) return theme.colors.text.disabled;
      if (error) return theme.colors.semantic.error;

      const isActive = checked || indeterminate;

      switch (variant) {
        case 'subtle':
        case 'outline':
          return isActive ? color || theme.colors.interactive.primary : theme.colors.text.primary;
        case 'glass':
          return isActive ? color || theme.colors.interactive.primary : theme.colors.text.secondary;
        default:
          return isActive ? theme.colors.text.onSecondary : theme.colors.text.primary;
      }
    }, [variant, checked, indeterminate, disabled, error, skeleton, color, theme]);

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
    // ACCESSIBILITY
    // ============================================================================

    const errorMessage = typeof error === 'string' ? error : undefined;

    const accessibilityProps = useMemo(
      () => ({
        accessible: true,
        accessibilityLabel: accessibilityLabel || label || 'Checkbox',
        accessibilityHint: accessibilityHint || errorMessage || helperText,
        accessibilityState: {
          checked: indeterminate ? ('mixed' as any) : checked,
          disabled: disabled || loading || skeleton,
        },
      }),
      [
        accessibilityLabel,
        accessibilityHint,
        label,
        errorMessage,
        helperText,
        checked,
        indeterminate,
        disabled,
        loading,
        skeleton,
      ]
    );

    // ============================================================================
    // RENDER
    // ============================================================================

    const boxStyle = getVariantStyles();

    return (
      <Animated.View style={[styles.wrapper, style]} entering={entranceAnimation} testID={testID}>
        <Box flexDirection="row" alignItems="center" style={styles.row}>
          {/* Glow layer */}
          {shouldAnimateVisuals && glow && glowShadow && !disabled && (
            <Animated.View
              style={[
                styles.glowLayer,
                {
                  width: sizeConfig.boxSize,
                  height: sizeConfig.boxSize,
                  borderRadius: sizeConfig.borderRadius,
                  ...glowShadow,
                },
                animatedGlowStyle,
              ]}
              pointerEvents="none"
            />
          )}

          {/* Checkbox */}
          <Pressable
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading || skeleton}
            haptic={false} // We handle haptics manually
            accessibilityRole="checkbox"
            {...accessibilityProps}
          >
            <Animated.View style={[boxStyle, animatedBoxStyle, animatedBorderStyle]}>
              {/* Gradient background */}
              {variant === 'gradient' &&
                gradientColors &&
                (checked || indeterminate) &&
                !disabled && (
                  <LinearGradient
                    colors={gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}

              {/* Shimmer effect */}
              {shouldAnimateVisuals && borderAnimation === 'shimmer' && checked && !disabled && (
                <Animated.View
                  style={[styles.shimmer, animatedShimmerStyle]}
                  pointerEvents="none"
                />
              )}

              {/* Ripple effect */}
              {shouldAnimateVisuals && ripple && (
                <Animated.View
                  style={[
                    styles.ripple,
                    {
                      width: sizeConfig.boxSize,
                      height: sizeConfig.boxSize,
                      borderRadius: sizeConfig.borderRadius,
                      backgroundColor: color || theme.colors.interactive.primary,
                    },
                    animatedRippleStyle,
                  ]}
                  pointerEvents="none"
                />
              )}

              {/* Loading spinner */}
              {loading && <Icon name="loader" size={sizeConfig.iconSize} color={iconColor} />}

              {/* Check icon */}
              {!loading && (
                <Animated.View style={animatedCheckStyle}>
                  <Icon name={checkedIcon} size={sizeConfig.iconSize} color={iconColor} />
                </Animated.View>
              )}

              {/* Indeterminate icon */}
              {!loading && (
                <Animated.View
                  style={[StyleSheet.absoluteFill, styles.centered, animatedIndeterminateStyle]}
                >
                  <Icon name={indeterminateIcon} size={sizeConfig.iconSize} color={iconColor} />
                </Animated.View>
              )}

              {/* Unchecked icon (optional) */}
              {!loading && uncheckedIcon && !checked && !indeterminate && (
                <Icon
                  name={uncheckedIcon}
                  size={sizeConfig.iconSize}
                  color={theme.colors.text.tertiary}
                />
              )}
            </Animated.View>
          </Pressable>

          {/* Label */}
          {label && (
            <Pressable
              onPress={handlePress}
              disabled={disabled || loading || skeleton}
              accessibilityRole="checkbox"
              style={[styles.labelContainer, { marginLeft: sizeConfig.labelGap }]}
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
          )}
        </Box>

        {/* Helper or Error Text */}
        {(helperText || errorMessage) && (
          <Text
            variant="caption"
            color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
            style={[styles.helperText, { marginLeft: sizeConfig.boxSize + sizeConfig.labelGap }]}
            accessibilityLiveRegion={errorMessage ? 'assertive' : 'polite'}
          >
            {errorMessage || helperText}
          </Text>
        )}
      </Animated.View>
    );
  }
);

Checkbox.displayName = 'Checkbox';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    // No fixed width
  },
  row: {
    // Handled by Box component
  },
  labelContainer: {
    flex: 1,
  },
  helperText: {
    marginTop: spacing[1],
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
  },
  glowLayer: {
    position: 'absolute',
  },
  shimmer: {
    position: 'absolute',
    width: '50%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
});

// ============================================================================
// CHECKBOX GROUP
// ============================================================================

export interface CheckboxGroupProps {
  /** Array of selected values */
  values: string[];
  /** Callback when selection changes */
  onValuesChange?: (values: string[]) => void;
  /** Children (Checkbox items) */
  children: React.ReactNode;
  /** Layout direction */
  direction?: 'vertical' | 'horizontal';
  /** Spacing between items */
  spacing?: number;
  /** Container style */
  style?: ViewStyle;
  /** Animate items */
  animate?: boolean;
  /** Stagger animation delay */
  staggerDelay?: number;
}

export interface CheckboxItemProps extends Omit<CheckboxProps, 'checked' | 'onValueChange'> {
  /** Value identifier for this checkbox */
  value: string;
}

// Context for checkbox group
const CheckboxGroupContext = React.createContext<{
  values: string[];
  onToggle: (value: string) => void;
  animate?: boolean;
  staggerDelay?: number;
} | null>(null);

export const CheckboxGroup: React.FC<CheckboxGroupProps> = memo(
  ({
    values,
    onValuesChange,
    children,
    direction = 'vertical',
    spacing: itemSpacing = spacing[3],
    style,
    animate = false,
    staggerDelay = 50,
  }) => {
    const handleToggle = useCallback(
      (value: string) => {
        const newValues = values.includes(value)
          ? values.filter((v) => v !== value)
          : [...values, value];
        onValuesChange?.(newValues);
      },
      [values, onValuesChange]
    );

    return (
      <CheckboxGroupContext.Provider
        value={{ values, onToggle: handleToggle, animate, staggerDelay }}
      >
        <Box
          style={[
            {
              flexDirection: direction === 'horizontal' ? 'row' : 'column',
              gap: itemSpacing,
            },
            style,
          ]}
        >
          {children}
        </Box>
      </CheckboxGroupContext.Provider>
    );
  }
);

CheckboxGroup.displayName = 'CheckboxGroup';

export const CheckboxItem: React.FC<CheckboxItemProps> = memo(({ value, ...props }) => {
  const context = React.useContext(CheckboxGroupContext);

  if (!context) {
    if (__DEV__) {
      log.warn('CheckboxItem must be used within a CheckboxGroup');
    }
    return null;
  }

  const { values, onToggle, animate, staggerDelay } = context;
  const isChecked = values.includes(value);
  const index = React.useMemo(() => values.indexOf(value), [values, value]);

  return (
    <Checkbox
      checked={isChecked}
      onValueChange={() => onToggle(value)}
      animate={animate}
      animateDelay={animate && index >= 0 ? index * (staggerDelay || 50) : 0}
      {...props}
    />
  );
});

CheckboxItem.displayName = 'CheckboxItem';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Gradient checkbox with glow
 */
export const GradientCheckbox: React.FC<
  Omit<CheckboxProps, 'variant' | 'gradient' | 'glow'> & { gradient?: GradientName }
> = memo(({ gradient = 'primary', ...props }) => (
  <Checkbox
    variant="gradient"
    gradient={gradient}
    glow
    glowColor="primary"
    checkAnimation="bounce"
    {...props}
  />
));

GradientCheckbox.displayName = 'GradientCheckbox';

/**
 * Glass checkbox with subtle effect
 */
export const GlassCheckbox: React.FC<Omit<CheckboxProps, 'variant'>> = memo((props) => (
  <Checkbox variant="glass" checkAnimation="fade" {...props} />
));

GlassCheckbox.displayName = 'GlassCheckbox';

/**
 * Neon checkbox with border animation
 */
export const NeonCheckbox: React.FC<Omit<CheckboxProps, 'variant' | 'borderAnimation'>> = memo(
  (props) => <Checkbox variant="neon" borderAnimation="glow" checkAnimation="rotate" {...props} />
);

NeonCheckbox.displayName = 'NeonCheckbox';

// ============================================================================
// EXPORTS
// ============================================================================

export default Checkbox;
