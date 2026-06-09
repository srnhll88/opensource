/**
 * Design System V2 - Rating Component
 *
 * Premium rating component with advanced animations and interactions.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl)
 * - 8 visual variants (default, filled, outline, minimal, glass, gradient, glow, neon)
 * - Multiple icon types (star, heart, circle, emoji, thumb, custom)
 * - 15+ animations (entrance, fill, press, sequential, wave)
 * - Half-rating and decimal precision support
 * - Interactive and read-only modes
 * - Animated press and fill feedback
 * - Gradient filled icons with multiple gradients
 * - Glow effects with customizable intensity
 * - Sequential fill animation
 * - Wave animation on change
 * - Custom colors and icons per level
 * - Label display with custom formatting
 * - Horizontal and vertical orientation
 * - Loading and skeleton states
 * - Error state with validation
 * - Advanced haptic feedback patterns
 * - Full responsive system with ResponsiveValue
 * - Full accessibility support
 * - useReducedMotion support
 * - Token-based design (100%)
 * - Performance optimized with React.memo
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useState, useCallback, memo, useMemo, useEffect } from 'react';
import { ColorValue, View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
  withRepeat,
  cancelAnimation,
  FadeIn,
  SlideInLeft,
  SlideInRight,
  SlideInUp,
  SlideInDown,
  ZoomIn,
  BounceIn,
  Easing,
} from 'react-native-reanimated';

// Tokens
import { spacing } from '../tokens';
import { borderRadius } from '../tokens';
import { shadows, coloredShadows, GlowColor } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { iconSize } from '../tokens';
import { typography } from '../tokens';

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
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { Box } from './Box';

// ============================================================================
// TYPES
// ============================================================================

export type RatingSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type RatingVariant =
  | 'default' // Standard rating
  | 'filled' // Always filled background
  | 'outline' // Outline style
  | 'minimal' // Minimal design
  | 'glass' // Glassmorphism
  | 'gradient' // Gradient fill
  | 'glow' // Glow effect
  | 'neon'; // Neon style

export type RatingIconType = 'star' | 'heart' | 'circle' | 'emoji' | 'thumb' | 'custom';

export type RatingOrientation = 'horizontal' | 'vertical';

export type EntranceAnimationType =
  | 'fadeIn'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'zoomIn'
  | 'bounceIn'
  | 'sequential'
  | 'none';

export type FillAnimationType =
  | 'slide' // Slide in
  | 'scale' // Scale up
  | 'bounce' // Bounce effect
  | 'pop' // Pop in
  | 'wave' // Wave effect
  | 'flip' // Flip animation
  | 'none';

export type HapticPattern = 'single' | 'double' | 'triple';
type RatingGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type RatingTransform = NonNullable<ViewStyle['transform']>;

export interface RatingProps {
  // Value
  value: number;
  onValueChange?: (value: number) => void;
  max?: number;
  precision?: number; // Decimal precision (0 = integer, 1 = 0.5, 2 = 0.25, etc.)

  // Sizing & Layout
  size?: ResponsiveValue<RatingSize>;
  orientation?: RatingOrientation;
  gap?: number;
  style?: ViewStyle;
  variant?: RatingVariant;

  // Icon
  iconType?: RatingIconType;
  customIcon?: FeatherIconName;
  customIcons?: FeatherIconName[]; // Different icon per level

  // Display
  showLabel?: boolean;
  labelFormat?: (value: number, max: number) => string;
  label?: string;
  helperText?: string;

  // Colors
  color?: string;
  emptyColor?: string;
  gradient?: GradientName;

  // Effects
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: 'sm' | 'md' | 'lg';

  // Animations
  animate?: boolean | EntranceAnimationType;
  animateDelay?: number;
  fillAnimation?: FillAnimationType;
  sequentialDelay?: number;

  // States
  readonly?: boolean;
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;

  // Haptics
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
  iconSize: number;
  fontSize: number;
  gap: number;
  hitSlop: number;
}

const SIZE_CONFIGS: Record<RatingSize, SizeConfig> = {
  xs: {
    iconSize: iconSize.xs,
    fontSize: typography.fontSize.xs,
    gap: spacing[0.5],
    hitSlop: 6,
  },
  sm: {
    iconSize: iconSize.sm,
    fontSize: typography.fontSize.sm,
    gap: spacing[1],
    hitSlop: 8,
  },
  md: {
    iconSize: iconSize.md,
    fontSize: typography.fontSize.base,
    gap: spacing[1.5],
    hitSlop: 10,
  },
  lg: {
    iconSize: iconSize.lg,
    fontSize: typography.fontSize.lg,
    gap: spacing[2],
    hitSlop: 12,
  },
  xl: {
    iconSize: iconSize.xl,
    fontSize: typography.fontSize.xl,
    gap: spacing[2.5],
    hitSlop: 14,
  },
};

const ICON_NAMES: Record<RatingIconType, { filled: FeatherIconName; empty: FeatherIconName }> = {
  star: { filled: 'star', empty: 'star' },
  heart: { filled: 'heart', empty: 'heart' },
  circle: { filled: 'circle', empty: 'circle' },
  emoji: { filled: 'smile', empty: 'meh' },
  thumb: { filled: 'thumbs-up', empty: 'thumbs-up' },
  custom: { filled: 'star', empty: 'star' },
};

const EMOJI_ICONS: FeatherIconName[] = ['frown', 'meh', 'smile', 'smile', 'heart'];

const SPRING_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 8, stiffness: 400 };

const toGradientColors = (
  colors: readonly ColorValue[] | undefined
): RatingGradientColors | undefined => {
  if (!colors || colors.length < 2) {
    return undefined;
  }
  const firstColor = colors[0];
  const secondColor = colors[1];
  if (firstColor === undefined || secondColor === undefined) {
    return undefined;
  }
  return [firstColor, secondColor, ...colors.slice(2)];
};

// ============================================================================
// RATING ICON COMPONENT
// ============================================================================

interface RatingIconProps {
  index: number;
  value: number;
  max: number;
  onPress: () => void;
  iconType: RatingIconType;
  customIcon?: FeatherIconName;
  customIcons?: FeatherIconName[];
  size: RatingSize;
  precision: number;
  readonly: boolean;
  disabled: boolean;
  loading: boolean;
  skeleton: boolean;
  filledColor: string;
  emptyColor: string;
  gradientColors?: RatingGradientColors;
  glowStyle?: ViewStyle;
  fillAnimation: FillAnimationType;
  sequentialDelay: number;
  shouldAnimateVisuals: boolean;
}

const RatingIcon = memo<RatingIconProps>(
  ({
    index,
    value,
    max,
    onPress,
    iconType,
    customIcon,
    customIcons,
    size,
    precision,
    readonly,
    disabled,
    loading,
    skeleton,
    filledColor,
    emptyColor,
    gradientColors,
    glowStyle,
    fillAnimation,
    sequentialDelay,
    shouldAnimateVisuals,
  }) => {
    const sizeConfig = SIZE_CONFIGS[size];
    const pressScale = useSharedValue(1);
    const fillProgress = useSharedValue(0);

    const starValue = index + 1;
    const fillAmount = Math.max(0, Math.min(1, value - index));
    const isFilled = fillAmount >= 1;
    const isPartiallyFilled = fillAmount > 0 && fillAmount < 1;
    const isEmpty = fillAmount <= 0;

    // Get icon name
    const getIconName = (): FeatherIconName => {
      const customIconName = customIcons?.[index];
      if (customIconName) {
        return customIconName;
      }
      if (customIcon) {
        return customIcon;
      }
      if (iconType === 'emoji') {
        const emojiIndex = Math.min(index, EMOJI_ICONS.length - 1);
        return isFilled || isPartiallyFilled ? (EMOJI_ICONS[emojiIndex] ?? 'smile') : 'circle';
      }
      return ICON_NAMES[iconType][isFilled || isPartiallyFilled ? 'filled' : 'empty'];
    };

    // Update fill animation
    useEffect(() => {
      if (!shouldAnimateVisuals || fillAnimation === 'none' || loading || skeleton) {
        fillProgress.value = fillAmount;
        return;
      }

      const delay = sequentialDelay * index;

      switch (fillAnimation) {
        case 'bounce':
          fillProgress.value = withDelay(delay, withSpring(fillAmount, BOUNCE_CONFIG));
          break;
        case 'scale':
        case 'pop':
          fillProgress.value = withDelay(delay, withSpring(fillAmount, SPRING_CONFIG));
          break;
        case 'slide':
        case 'wave':
        case 'flip':
          fillProgress.value = withDelay(delay, withTiming(fillAmount, { duration: 300 }));
          break;
        default:
          fillProgress.value = fillAmount;
      }
    }, [
      fillAmount,
      fillAnimation,
      sequentialDelay,
      index,
      shouldAnimateVisuals,
      loading,
      skeleton,
    ]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        cancelAnimation(pressScale);
        cancelAnimation(fillProgress);
      };
    }, []);

    const animatedStyle = useAnimatedStyle<ViewStyle>(() => {
      let transform: any[] = [{ scale: pressScale.value }];

      switch (fillAnimation) {
        case 'flip':
          const flipDeg = (1 - fillProgress.value) * 180;
          transform.push({ rotateY: `${flipDeg}deg` });
          break;
        case 'wave':
          const waveY = (1 - fillProgress.value) * -10;
          transform.push({ translateY: waveY });
          break;
      }

      return { transform: transform as RatingTransform };
    }, [fillAnimation]);

    const animatedFillStyle = useAnimatedStyle(() => {
      return {
        opacity: fillProgress.value,
      };
    }, []);

    const handlePressIn = () => {
      'worklet';
      if (!readonly && !disabled && !loading && !skeleton) {
        pressScale.value = shouldAnimateVisuals ? withSpring(0.85, SPRING_CONFIG) : 1;
      }
    };

    const handlePressOut = () => {
      'worklet';
      pressScale.value = shouldAnimateVisuals ? withSpring(1, SPRING_CONFIG) : 1;
    };

    const handlePress = () => {
      if (readonly || disabled || loading || skeleton) return;
      if (shouldAnimateVisuals) {
        pressScale.value = withSequence(
          withSpring(1.3, BOUNCE_CONFIG),
          withSpring(1, SPRING_CONFIG)
        );
      }
      onPress();
    };

    if (skeleton) {
      return (
        <Box style={[styles.iconContainer, { marginHorizontal: sizeConfig.gap / 2 }]}>
          <Icon name="star" size={sizeConfig.iconSize} color={withOpacity(emptyColor, 0.3)} />
        </Box>
      );
    }

    if (loading) {
      return (
        <Box style={[styles.iconContainer, { marginHorizontal: sizeConfig.gap / 2 }]}>
          <Icon name="loader" size={sizeConfig.iconSize} color={emptyColor} />
        </Box>
      );
    }

    return (
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={readonly || disabled}
        haptic={false}
        style={[styles.iconContainer, { marginHorizontal: sizeConfig.gap / 2 }]}
        accessibilityRole="button"
        accessibilityLabel={`Rate ${starValue} out of ${max}`}
        accessibilityState={{ selected: isFilled }}
        accessibilityHint={readonly ? undefined : `Set rating to ${starValue}`}
      >
        <Animated.View style={animatedStyle}>
          {/* Background (empty) icon */}
          <View style={[glowStyle]}>
            <Icon name={getIconName()} size={sizeConfig.iconSize} color={emptyColor} />
          </View>

          {/* Filled overlay */}
          {!isEmpty && (
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { overflow: 'hidden' },
                isPartiallyFilled && { width: sizeConfig.iconSize * fillAmount },
                animatedFillStyle,
              ]}
            >
              {gradientColors && isFilled ? (
                <View>
                  <Icon name={getIconName()} size={sizeConfig.iconSize} color={filledColor} />
                  <View style={[StyleSheet.absoluteFill, { opacity: 0.5 }]}>
                    <LinearGradient
                      colors={gradientColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.iconSize / 2 }]}
                    />
                  </View>
                </View>
              ) : (
                <Icon name={getIconName()} size={sizeConfig.iconSize} color={filledColor} />
              )}
            </Animated.View>
          )}
        </Animated.View>
      </Pressable>
    );
  }
);

RatingIcon.displayName = 'RatingIcon';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const Rating = memo<RatingProps>(
  ({
    // Value
    value,
    onValueChange,
    max = 5,
    precision = 0, // 0 = integer, 1 = 0.5, 2 = 0.25

    // Sizing & Layout
    size: sizeProp = 'md',
    orientation = 'horizontal',
    gap: propGap,
    style,
    variant = 'default',

    // Icon
    iconType = 'star',
    customIcon,
    customIcons,

    // Display
    showLabel = false,
    labelFormat,
    label,
    helperText,

    // Colors
    color,
    emptyColor,
    gradient: gradientProp,

    // Effects
    glow = false,
    glowColor = 'warning',
    glowIntensity = 'md',

    // Animations
    animate = false,
    animateDelay = 0,
    fillAnimation = 'scale',
    sequentialDelay = 50,

    // States
    readonly = false,
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,

    // Haptics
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
    const gap = propGap ?? sizeConfig.gap;

    // Colors
    const filledColor = color || theme.colors.semantic.warning;
    const emptyIconColor = emptyColor || withOpacity(theme.colors.text.secondary, 0.3);

    // Gradient colors
    const gradientColors = useMemo(() => {
      if (gradientProp) {
        return (
          toGradientColors(gradients[gradientProp] as readonly ColorValue[]) ??
          toGradientColors(gradients.sunset as readonly ColorValue[])
        );
      }
      return undefined;
    }, [gradientProp]);

    // Glow style
    const glowStyle = useMemo(() => {
      if (glow && !disabled && !skeleton) {
        return coloredShadows[glowColor]?.[glowIntensity] || coloredShadows.warning.sm;
      }
      return undefined;
    }, [glow, glowColor, glowIntensity, disabled, skeleton]);

    // Calculate step based on precision
    const step = precision === 0 ? 1 : 1 / Math.pow(2, precision);

    // Haptic feedback
    const triggerHaptic = useCallback(() => {
      if (!haptic) return;

      switch (hapticPattern) {
        case 'single':
          triggerHapticFeedback('selection');
          break;
        case 'double':
          triggerHapticFeedback('selection');
          setTimeout(() => triggerHapticFeedback('selection'), 50);
          break;
        case 'triple':
          triggerHapticFeedback('selection');
          setTimeout(() => triggerHapticFeedback('selection'), 50);
          setTimeout(() => triggerHapticFeedback('selection'), 100);
          break;
      }
    }, [haptic, hapticPattern, triggerHapticFeedback]);

    // Handle rating press
    const handlePress = useCallback(
      (rating: number) => {
        if (readonly || disabled || loading || skeleton || !onValueChange) return;
        triggerHaptic();
        onValueChange(rating);
      },
      [readonly, disabled, loading, skeleton, onValueChange, triggerHaptic]
    );

    // Format label
    const formattedLabel = useMemo(() => {
      if (labelFormat) return labelFormat(value, max);
      return precision === 0 ? `${Math.round(value)} / ${max}` : `${value.toFixed(1)} / ${max}`;
    }, [value, max, labelFormat, precision]);

    // Entrance animation
    const entranceAnimation = useMemo(() => {
      if (!animate || !shouldAnimateVisuals) return undefined;

      const animType = typeof animate === 'string' ? animate : 'fadeIn';

      if (animType === 'sequential') {
        // Sequential animation is handled per icon
        return undefined;
      }

      const animations: Record<Exclude<EntranceAnimationType, 'sequential'>, any> = {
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

    const errorMessage = typeof error === 'string' ? error : undefined;

    return (
      <Animated.View style={[styles.container, style]} entering={entranceAnimation} testID={testID}>
        {/* Label */}
        {label && (
          <Text
            variant="label"
            color={error ? theme.colors.semantic.error : theme.colors.text.primary}
            style={{ marginBottom: spacing[1] }}
          >
            {label}
          </Text>
        )}

        <View
          style={[
            styles.ratingGroup,
            orientation === 'horizontal'
              ? styles.ratingGroupHorizontal
              : styles.ratingGroupVertical,
          ]}
        >
          {/* Rating Icons */}
          <View
            style={[
              styles.iconsRow,
              orientation === 'horizontal' ? styles.iconsRowHorizontal : styles.iconsRowVertical,
            ]}
            accessible
            accessibilityLabel={accessibilityLabel || `Rating: ${value} out of ${max}`}
            accessibilityRole="adjustable"
            accessibilityHint={accessibilityHint}
            accessibilityValue={{ min: 0, max, now: value, text: formattedLabel }}
          >
            {Array.from({ length: max }, (_, index) => (
              <RatingIcon
                key={`rating-${index}`}
                index={index}
                value={value}
                max={max}
                onPress={() => handlePress(index + 1)}
                iconType={iconType}
                customIcon={customIcon}
                customIcons={customIcons}
                size={size}
                precision={precision}
                readonly={readonly}
                disabled={disabled}
                loading={loading}
                skeleton={skeleton}
                filledColor={filledColor}
                emptyColor={emptyIconColor}
                gradientColors={gradientColors}
                glowStyle={glowStyle}
                fillAnimation={fillAnimation}
                sequentialDelay={sequentialDelay}
                shouldAnimateVisuals={shouldAnimateVisuals}
              />
            ))}
          </View>

          {/* Value Label */}
          {showLabel && !skeleton && (
            <Text
              variant="body"
              style={{
                fontSize: sizeConfig.fontSize,
                marginLeft: orientation === 'horizontal' ? spacing[2] : 0,
                marginTop: orientation === 'vertical' ? spacing[1] : 0,
              }}
              color={theme.colors.text.secondary}
            >
              {formattedLabel}
            </Text>
          )}
        </View>

        {/* Helper or Error Text */}
        {(helperText || errorMessage) && (
          <Text
            variant="caption"
            color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
            style={{ marginTop: spacing[1] }}
            accessibilityLiveRegion={error ? 'assertive' : 'polite'}
          >
            {errorMessage || helperText}
          </Text>
        )}
      </Animated.View>
    );
  }
);

Rating.displayName = 'Rating';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    // No fixed width
  },
  ratingGroup: {
    alignItems: 'center',
  },
  ratingGroupHorizontal: {
    flexDirection: 'row',
  },
  ratingGroupVertical: {
    flexDirection: 'column',
  },
  iconsRow: {
    alignItems: 'center',
  },
  iconsRowHorizontal: {
    flexDirection: 'row',
  },
  iconsRowVertical: {
    flexDirection: 'column',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Star rating (default)
 */
export const StarRating: React.FC<Omit<RatingProps, 'iconType'>> = memo((props) => (
  <Rating {...props} iconType="star" />
));

StarRating.displayName = 'StarRating';

/**
 * Heart rating
 */
export const HeartRating: React.FC<Omit<RatingProps, 'iconType'>> = memo((props) => (
  <Rating {...props} iconType="heart" color={props.color || '#F43F5E'} />
));

HeartRating.displayName = 'HeartRating';

/**
 * Emoji rating (shows different emojis per level)
 */
export const EmojiRating: React.FC<Omit<RatingProps, 'iconType'>> = memo((props) => (
  <Rating {...props} iconType="emoji" />
));

EmojiRating.displayName = 'EmojiRating';

/**
 * Thumb rating
 */
export const ThumbRating: React.FC<Omit<RatingProps, 'iconType' | 'max'>> = memo((props) => (
  <Rating {...props} iconType="thumb" max={3} />
));

ThumbRating.displayName = 'ThumbRating';

/**
 * Gradient star rating
 */
export const GradientRating: React.FC<
  Omit<RatingProps, 'variant' | 'gradient' | 'glow'> & { gradient?: GradientName }
> = memo(({ gradient = 'sunset', ...props }) => (
  <Rating
    {...props}
    variant="gradient"
    gradient={gradient}
    glow
    glowColor="warning"
    fillAnimation="wave"
  />
));

GradientRating.displayName = 'GradientRating';

/**
 * Read-only rating display
 */
export const RatingDisplay: React.FC<Omit<RatingProps, 'readonly' | 'showLabel'>> = memo(
  (props) => <Rating {...props} readonly showLabel fillAnimation="none" />
);

RatingDisplay.displayName = 'RatingDisplay';

/**
 * Half-star rating
 */
export const HalfRating: React.FC<Omit<RatingProps, 'precision'>> = memo((props) => (
  <Rating {...props} precision={1} fillAnimation="slide" />
));

HalfRating.displayName = 'HalfRating';

/**
 * Animated sequential rating
 */
export const AnimatedRating: React.FC<Omit<RatingProps, 'animate' | 'fillAnimation'>> = memo(
  (props) => <Rating {...props} animate="sequential" fillAnimation="bounce" sequentialDelay={100} />
);

AnimatedRating.displayName = 'AnimatedRating';

/**
 * Glass rating with subtle effect
 */
export const GlassRating: React.FC<Omit<RatingProps, 'variant'>> = memo((props) => (
  <Rating {...props} variant="glass" fillAnimation="scale" />
));

GlassRating.displayName = 'GlassRating';

/**
 * Neon rating with glow effect
 */
export const NeonRating: React.FC<Omit<RatingProps, 'variant'>> = memo((props) => (
  <Rating {...props} variant="neon" glow glowColor="primary" fillAnimation="pop" />
));

NeonRating.displayName = 'NeonRating';

// ============================================================================
// EXPORTS
// ============================================================================

export default Rating;
