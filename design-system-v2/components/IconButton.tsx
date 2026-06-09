/**
 * Design System V2 - IconButton Component
 *
 * Premium icon button with animations, gradients, and visual effects.
 *
 * Features:
 * - 5 responsive sizes (xs/sm/md/lg/xl) with ResponsiveValue
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations using Reanimated 3 (60fps)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Badge/notification dot with counts
 * - Tooltip on long press
 * - Loading, skeleton, error states
 * - Gradient backgrounds
 * - Glow effects with pulsing
 * - Glass morphism with BlurView
 * - Neon border effect
 * - Icon animations (spin, pulse, bounce)
 * - useReducedMotion support
 * - Full accessibility
 * - Token-based design
 *
 * @version 16.0.0
 * @updated 2026-02-14
 */

import React, { useMemo, useCallback, useState, useEffect, memo } from 'react';
import {
  Pressable,
  StyleSheet,
  ViewStyle,
  StyleProp,
  ActivityIndicator,
  AccessibilityProps,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  Easing,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  BounceIn,
  BounceOut,
} from 'react-native-reanimated';
import { Icon, IconName, SemanticColor, IconAnimation } from './Icon';
import { Text } from './Text';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useTheme } from '../theme';
import { spacing, borderRadius, touchTargets, typography } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows, coloredShadows } from '../tokens';
import { iconSize, iconContainer } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { haptics } from '../utils/haptics';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useResponsive } from '../hooks/useResponsive';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';

// ============================================================================
// TYPES
// ============================================================================

type IconButtonCoreSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type IconButtonSize = IconButtonCoreSize | 'small' | 'medium' | 'large';
type IconButtonTransform = NonNullable<ViewStyle['transform']>;

export type IconButtonVariant =
  | 'default' // Ghost - no background
  | 'filled' // Solid colored background
  | 'outlined' // Border with transparent background
  | 'minimal' // Subtle background tint
  | 'glass' // Glassmorphic with blur
  | 'gradient' // Gradient background
  | 'glow' // With colored glow effect
  | 'neon' // Neon gradient border
  | 'ghost' // Legacy alias -> default
  | 'primary' // Legacy alias -> filled
  | 'secondary'; // Legacy alias -> minimal

export type IconButtonAnimation = 'none' | 'scale' | 'spring' | 'ripple' | 'glow' | 'lift';
export type IconButtonEntrance =
  | 'none'
  | 'fadeIn'
  | 'zoomIn'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'bounceIn';

export type GlowColor = keyof typeof coloredShadows;
type ColoredShadowSize = keyof (typeof coloredShadows)[GlowColor];
type GradientTuple = readonly [string, string, ...string[]];

export interface IconButtonProps extends AccessibilityProps {
  /** Feather icon name or custom icon element */
  icon: IconName | React.ReactNode;
  /** Press handler */
  onPress?: () => void;
  /** Long press handler */
  onLongPress?: () => void;
  /** Button size preset (responsive) */
  size?: ResponsiveValue<IconButtonSize>;
  /** Visual variant */
  variant?: IconButtonVariant;
  /** Custom icon/border color */
  color?: string;
  /** Semantic color shortcut */
  semantic?: SemanticColor;
  /** Disabled state */
  disabled?: boolean;
  /** Loading state (shows spinner) */
  loading?: boolean;
  /** Skeleton state (placeholder) */
  skeleton?: boolean;
  /** Error state */
  error?: boolean;
  /** Custom container style */
  style?: StyleProp<ViewStyle>;
  /** Fully rounded (circle) button */
  rounded?: boolean;
  /** Enable haptic feedback */
  haptic?: boolean;

  // Gradient
  /** Gradient background */
  gradient?: GradientName;
  /** Custom gradient colors */
  gradientColors?: string[];
  /** Gradient direction */
  gradientDirection?: 'horizontal' | 'vertical' | 'diagonal';

  // Glow
  /** Enable glow effect */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: ColoredShadowSize;
  /** Pulsing glow animation */
  glowPulse?: boolean;

  // Animation
  /** Press animation type */
  animation?: IconButtonAnimation;
  /** Entrance animation */
  entrance?: IconButtonEntrance;
  /** Entrance delay in ms */
  entranceDelay?: number;
  /** Icon animation (spin, pulse, etc.) */
  iconAnimation?: IconAnimation;

  // Badge
  /** Show badge/notification dot */
  badge?: boolean;
  /** Badge count */
  badgeCount?: number;
  /** Badge color */
  badgeColor?: string;

  // Tooltip
  /** Tooltip text (shown on long press) */
  tooltip?: string;

  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// SIZE CONFIGURATION
// ============================================================================

interface SizeConfig {
  container: number;
  icon: number;
  borderRadius: number;
  borderWidth: number;
}

function toContainerSize(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (
    value &&
    typeof value === 'object' &&
    'size' in (value as Record<string, unknown>) &&
    typeof (value as { size?: unknown }).size === 'number' &&
    Number.isFinite((value as { size: number }).size)
  ) {
    return (value as { size: number }).size;
  }
  return fallback;
}

function toIconSize(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return fallback;
}

const sizeConfigs: Record<IconButtonCoreSize, SizeConfig> = {
  xs: {
    container: toContainerSize(iconContainer.xs.size, 32),
    icon: toIconSize(iconSize.xs, 12),
    borderRadius: borderRadius.xs,
    borderWidth: 1,
  },
  sm: {
    container: toContainerSize(iconContainer.sm.size, 36),
    icon: toIconSize(iconSize.sm, 14),
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  md: {
    container: toContainerSize(iconContainer.md.size, 44),
    icon: toIconSize(iconSize.md, 16),
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
  },
  lg: {
    container: toContainerSize(iconContainer.lg.size, 48),
    icon: toIconSize(iconSize.lg, 20),
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
  },
  xl: {
    container: toContainerSize(iconContainer.xl.size, 56),
    icon: toIconSize(iconSize.xl, 24),
    borderRadius: borderRadius.xl,
    borderWidth: 2,
  },
};

// ============================================================================
// ANIMATION CONFIGS
// ============================================================================

const SMOOTH_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 10, stiffness: 400 };
const SPRING_CONFIG = { damping: 8, stiffness: 350 };

// ============================================================================
// ANIMATED VIEWS
// ============================================================================

const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);
const AnimatedView = Reanimated.createAnimatedComponent(View);
const AnimatedLinearGradient = Reanimated.createAnimatedComponent(LinearGradient);

// ============================================================================
// BADGE COMPONENT
// ============================================================================

interface BadgeProps {
  count?: number;
  color: string;
  textColor: string;
}

const Badge = memo<BadgeProps>(({ count, color, textColor }) => {
  const hasBadgeCount = count !== undefined && count > 0;
  const badgeSize = hasBadgeCount ? 18 : 10;

  return (
    <View
      style={[
        styles.badge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: color,
        },
      ]}
    >
      {hasBadgeCount && (
        <Text
          variant="caption"
          style={{ fontSize: typography.fontSize.xs, fontWeight: '600', color: textColor }}
        >
          {count > 99 ? '99+' : count}
        </Text>
      )}
    </View>
  );
});

Badge.displayName = 'IconButtonBadge';

// ============================================================================
// TOOLTIP COMPONENT
// ============================================================================

interface TooltipProps {
  text: string;
  visible: boolean;
}

const Tooltip = memo<TooltipProps>(({ text, visible }) => {
  const { theme } = useTheme();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    opacity.value = withTiming(visible ? 1 : 0, { duration: 200 });
    scale.value = withSpring(visible ? 1 : 0.8, SMOOTH_CONFIG);
  }, [visible, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  return (
    <AnimatedView
      style={[styles.tooltip, animatedStyle]}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <DesignSystemBlurView
        customIntensity={80}
        tint={theme.isDark ? 'dark' : 'light'}
        borderRadius={styles.tooltipContent.borderRadius}
        style={[
          styles.tooltipContent,
          {
            backgroundColor: withOpacity(theme.colors.surface.elevated, 0.95),
            borderColor: withOpacity(theme.colors.border.secondary, 0.5),
          },
        ]}
      >
        <Text variant="caption" color={theme.colors.text.primary}>
          {text}
        </Text>
      </DesignSystemBlurView>
    </AnimatedView>
  );
});

Tooltip.displayName = 'IconButtonTooltip';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * IconButton Component
 *
 * Premium icon button with animations, gradients, and visual effects.
 *
 * @example
 * ```tsx
 * // Basic icon button
 * <IconButton icon="settings" accessibilityLabel="Open settings" onPress={handlePress} />
 *
 * // With gradient background
 * <IconButton icon="star" accessibilityLabel="Favorite" variant="gradient" gradient="sunset" />
 *
 * // With glow effect
 * <IconButton icon="zap" accessibilityLabel="Boost" variant="glow" glowColor="amber" glowPulse />
 *
 * // With badge
 * <IconButton icon="bell" accessibilityLabel="Notifications" badge badgeCount={5} />
 *
 * // Glass variant
 * <IconButton icon="heart" accessibilityLabel="Like" variant="glass" />
 *
 * // Neon variant
 * <IconButton icon="zap" accessibilityLabel="Activate" variant="neon" gradient="sunset" />
 *
 * // Animated icon inside
 * <IconButton icon="loader" accessibilityLabel="Loading" iconAnimation="spin" />
 *
 * // Entrance animation
 * <IconButton icon="plus" accessibilityLabel="Add" entrance="bounceIn" entranceDelay={200} />
 *
 * // With tooltip
 * <IconButton icon="info" accessibilityLabel="More information" tooltip="More information" />
 *
 * // Responsive size
 * <IconButton icon="settings" accessibilityLabel="Open settings" size={{ phone: 'sm', tablet: 'md' }} />
 * ```
 */
export const IconButton = memo<IconButtonProps>(
  ({
    icon,
    onPress,
    onLongPress,
    size = 'md',
    variant: rawVariant = 'default',
    color,
    semantic,
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,
    style,
    rounded = true,
    haptic = true,
    // Gradient
    gradient,
    gradientColors: customGradientColors,
    gradientDirection = 'horizontal',
    // Glow
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',
    glowPulse = false,
    // Animation
    animation = 'scale',
    entrance = 'none',
    entranceDelay = 0,
    iconAnimation = 'none',
    // Badge
    badge = false,
    badgeCount,
    badgeColor,
    // Tooltip
    tooltip,
    // Accessibility
    testID,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole = 'button',
    ...accessibilityProps
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { width: runtimeWidth } = useResponsive();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const variant: Exclude<IconButtonVariant, 'ghost' | 'primary' | 'secondary'> =
      rawVariant === 'ghost'
        ? 'default'
        : rawVariant === 'primary'
          ? 'filled'
          : rawVariant === 'secondary'
            ? 'minimal'
            : rawVariant;

    // Resolve responsive size
    const resolvedSizeRaw = resolveResponsiveValue(size, runtimeWidth) as IconButtonSize;
    const resolvedSize: IconButtonCoreSize =
      resolvedSizeRaw === 'small'
        ? 'sm'
        : resolvedSizeRaw === 'medium'
          ? 'md'
          : resolvedSizeRaw === 'large'
            ? 'lg'
            : (resolvedSizeRaw as IconButtonCoreSize);
    const config = sizeConfigs[resolvedSize] || sizeConfigs.md;

    const [showTooltip, setShowTooltip] = useState(false);

    // Animation values
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);
    const translateY = useSharedValue(0);
    const pressProgress = useSharedValue(0);
    const glowOpacity = useSharedValue(1);
    const skeletonShimmer = useSharedValue(0);

    // Entrance animation
    const getEntering = () => {
      if (!shouldAnimateVisuals || entrance === 'none') return undefined;

      switch (entrance) {
        case 'fadeIn':
          return FadeIn.duration(250);
        case 'zoomIn':
          return ZoomIn.duration(250).springify();
        case 'slideUp':
          return SlideInUp.duration(300).springify();
        case 'slideDown':
          return SlideInDown.duration(300).springify();
        case 'slideLeft':
          return SlideInLeft.duration(300).springify();
        case 'slideRight':
          return SlideInRight.duration(300).springify();
        case 'bounceIn':
          return BounceIn.duration(400);
        default:
          return undefined;
      }
    };

    // Glow pulse animation
    useEffect(() => {
      if (glowPulse && shouldAnimateVisuals) {
        glowOpacity.value = withRepeat(
          withSequence(
            withTiming(0.5, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        );
      } else {
        glowOpacity.value = 1;
      }
    }, [glowPulse, glowOpacity, shouldAnimateVisuals]);

    // Skeleton shimmer animation
    useEffect(() => {
      if (skeleton && shouldAnimateVisuals) {
        skeletonShimmer.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      }
    }, [skeleton, shouldAnimateVisuals, skeletonShimmer]);

    // Resolve semantic or custom color
    const resolvedColor = useMemo(() => {
      if (error) return theme.colors.semantic.error;
      if (color) return color;

      if (semantic) {
        switch (semantic) {
          case 'primary':
            return theme.colors.primary.main;
          case 'secondary':
            return theme.colors.secondary?.main || theme.colors.text.secondary;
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
          default:
            return theme.colors.text.primary;
        }
      }

      return theme.colors.text.primary;
    }, [color, semantic, error, theme]);

    // Resolve gradient colors
    const resolvedGradientColors = useMemo(() => {
      if (customGradientColors && customGradientColors.length >= 2) {
        const [first, second, ...rest] = customGradientColors;
        return [first, second, ...rest] as GradientTuple;
      }
      if (gradient && gradients[gradient]) {
        return gradients[gradient] as GradientTuple;
      }
      if (variant === 'gradient' && !gradient) {
        return gradients.sunset as GradientTuple;
      }
      return null;
    }, [gradient, customGradientColors, variant]);

    // Gradient direction props
    const gradientProps = useMemo(() => {
      switch (gradientDirection) {
        case 'vertical':
          return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
        case 'diagonal':
          return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
        case 'horizontal':
        default:
          return { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
      }
    }, [gradientDirection]);

    // Glow styles
    const glowStyles = useMemo((): ViewStyle => {
      if (variant === 'glow' && coloredShadows[glowColor]) {
        return coloredShadows[glowColor][glowIntensity] || {};
      }
      return {};
    }, [variant, glowColor, glowIntensity]);

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    // Compute variant-specific styles
    const variantStyles = useMemo((): ViewStyle => {
      const baseRadius = rounded ? config.container / 2 : config.borderRadius;

      switch (variant) {
        case 'filled':
          return {
            backgroundColor: skeleton ? theme.colors.surface.secondary : resolvedColor,
            borderRadius: baseRadius,
          };

        case 'outlined':
          return {
            backgroundColor: 'transparent',
            borderWidth: config.borderWidth,
            borderColor: skeleton ? theme.colors.border.secondary : resolvedColor,
            borderRadius: baseRadius,
          };

        case 'minimal':
          const minimalBg =
            semantic === 'success'
              ? withOpacity(theme.colors.semantic.success, 0.08)
              : semantic === 'warning'
                ? withOpacity(theme.colors.semantic.warning, 0.08)
                : semantic === 'error'
                  ? withOpacity(theme.colors.semantic.error, 0.08)
                  : semantic === 'info'
                    ? withOpacity(theme.colors.semantic.info, 0.08)
                    : withOpacity(theme.colors.text.primary, 0.05);

          return {
            backgroundColor: skeleton ? theme.colors.surface.secondary : minimalBg,
            borderRadius: baseRadius,
          };

        case 'glass':
          return {
            backgroundColor: 'transparent',
            borderRadius: baseRadius,
            overflow: 'hidden' as const,
          };

        case 'gradient':
          return {
            backgroundColor: 'transparent',
            borderRadius: baseRadius,
            overflow: 'hidden' as const,
          };

        case 'glow':
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : theme.colors.surface.secondary,
            borderRadius: baseRadius,
            borderWidth: 1,
            borderColor: withOpacity(resolvedColor, 0.2),
          };

        case 'neon':
          return {
            backgroundColor: 'transparent',
            borderRadius: baseRadius,
            overflow: 'hidden' as const,
          };

        case 'default':
        default:
          return {
            backgroundColor: 'transparent',
            borderRadius: baseRadius,
          };
      }
    }, [variant, resolvedColor, rounded, config, semantic, skeleton, theme]);

    // Compute icon color based on variant
    const iconColor = useMemo(() => {
      if (skeleton) return 'transparent';
      if (disabled) return theme.colors.text.disabled;

      switch (variant) {
        case 'filled':
          return theme.colors.text.onSecondary;
        case 'gradient':
          return theme.colors.text.onSecondary;
        case 'glass':
          return resolvedColor;
        default:
          return resolvedColor;
      }
    }, [variant, resolvedColor, disabled, skeleton, theme]);

    // Press animation handlers
    const handlePressIn = useCallback(() => {
      if (disabled || loading || skeleton || !shouldAnimateVisuals) return;

      pressProgress.value = withSpring(1, SMOOTH_CONFIG);

      if (animation === 'scale') {
        scale.value = withTiming(0.92, { duration: 100 });
      } else if (animation === 'spring') {
        scale.value = withTiming(0.92, { duration: 100 });
      } else if (animation === 'lift') {
        scale.value = withTiming(0.98, { duration: 100 });
        translateY.value = withTiming(-2, { duration: 100 });
      }
    }, [
      animation,
      disabled,
      loading,
      skeleton,
      pressProgress,
      scale,
      shouldAnimateVisuals,
      translateY,
    ]);

    const handlePressOut = useCallback(() => {
      if (!shouldAnimateVisuals) {
        pressProgress.value = 0;
        scale.value = 1;
        translateY.value = 0;
        return;
      }

      pressProgress.value = withSpring(0, { damping: 20, stiffness: 200 });

      if (animation === 'spring') {
        scale.value = withSpring(1, SPRING_CONFIG);
      } else if (animation === 'lift') {
        scale.value = withTiming(1, { duration: 150 });
        translateY.value = withSpring(0, SMOOTH_CONFIG);
      } else {
        scale.value = withTiming(1, { duration: 150 });
      }
    }, [animation, pressProgress, scale, shouldAnimateVisuals, translateY]);

    // Press animated style
    const pressAnimatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ scale: scale.value }, { translateY: translateY.value }] as IconButtonTransform,
    }));

    // Skeleton shimmer style
    const skeletonAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
      if (!skeleton) return {};

      const shimmerTranslate = interpolate(
        skeletonShimmer.value,
        [0, 1],
        [-config.container, config.container]
      );

      return {
        transform: [{ translateX: shimmerTranslate }] as IconButtonTransform,
      };
    });

    // Handle press
    const handlePress = useCallback(() => {
      if (disabled || loading || skeleton) return;

      if (haptic) {
        haptics.light();
      }

      onPress?.();
    }, [disabled, loading, skeleton, haptic, onPress]);

    // Handle long press
    const handleLongPress = useCallback(() => {
      if (disabled || loading || skeleton) return;

      if (haptic) {
        haptics.medium();
      }

      if (tooltip) {
        setShowTooltip(true);
        setTimeout(() => setShowTooltip(false), 2000);
      }

      onLongPress?.();
    }, [disabled, loading, skeleton, haptic, tooltip, onLongPress]);

    // Container styles
    const containerStyle = useMemo(
      (): ViewStyle => ({
        width: config.container,
        height: config.container,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : 1,
        ...variantStyles,
        ...(variant === 'glow' ? glowStyles : {}),
      }),
      [config, disabled, variantStyles, variant, glowStyles]
    );

    // Render icon or custom element
    const renderIcon = () => {
      if (loading) {
        return (
          <ActivityIndicator
            size={resolvedSize === 'xs' || resolvedSize === 'sm' ? 'small' : 'small'}
            color={iconColor}
            accessibilityRole="progressbar"
            accessibilityLabel="Loading icon button"
          />
        );
      }

      if (React.isValidElement(icon)) {
        return icon;
      }

      return (
        <Icon
          name={icon as IconName}
          size={config.icon}
          color={iconColor}
          animation={iconAnimation}
        />
      );
    };

    // Render content with variants
    const renderContent = () => {
      const iconContent = renderIcon();

      // Neon variant - gradient border with inset background
      if (variant === 'neon' && resolvedGradientColors) {
        return (
          <>
            <LinearGradient
              colors={resolvedGradientColors}
              {...gradientProps}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                {
                  position: 'absolute',
                  top: 2,
                  left: 2,
                  right: 2,
                  bottom: 2,
                  borderRadius: rounded ? (config.container - 4) / 2 : config.borderRadius - 2,
                  backgroundColor: theme.colors.surface.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
              ]}
            >
              {iconContent}
            </View>
          </>
        );
      }

      // Gradient variant
      if (variant === 'gradient' && resolvedGradientColors) {
        return (
          <LinearGradient
            colors={resolvedGradientColors}
            {...gradientProps}
            style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
          >
            {iconContent}
          </LinearGradient>
        );
      }

      // Glass variant
      if (variant === 'glass') {
        return (
          <DesignSystemBlurView
            customIntensity={80}
            tint={theme.isDark ? 'dark' : 'light'}
            overlayColor={theme.colors.surface.primary}
            overlayOpacity={reduceTransparency ? 0.18 : 0.1}
            borderRadius={containerStyle.borderRadius as number | undefined}
            animated={shouldAnimateVisuals}
            style={[containerStyle, { alignItems: 'center', justifyContent: 'center' }]}
          >
            {iconContent}
          </DesignSystemBlurView>
        );
      }

      // Skeleton shimmer overlay
      if (skeleton) {
        return (
          <>
            {iconContent}
            <AnimatedView
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[
                StyleSheet.absoluteFill,
                skeletonAnimatedStyle,
                {
                  backgroundColor: withOpacity(theme.colors.text.primary, 0.05),
                  borderRadius: containerStyle.borderRadius as number,
                },
              ]}
            />
          </>
        );
      }

      return iconContent;
    };

    // Generate accessibility label from icon name if not provided
    const computedAccessibilityLabel = useMemo(() => {
      if (accessibilityLabel) return accessibilityLabel;
      if (typeof icon === 'string') {
        return icon.replace(/-/g, ' ') + ' button';
      }
      return 'icon button';
    }, [accessibilityLabel, icon]);

    // Resolve badge color
    const resolvedBadgeColor = badgeColor || theme.colors.semantic.error;

    // Main render
    return (
      <View style={styles.wrapper}>
        <AnimatedView
          style={[pressAnimatedStyle, variant === 'glow' ? glowAnimatedStyle : {}, style]}
          entering={entranceDelay > 0 ? getEntering()?.delay(entranceDelay) : getEntering()}
        >
          <Pressable
            onPress={handlePress}
            onLongPress={handleLongPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading || skeleton}
            style={[
              containerStyle,
              { minWidth: touchTargets.minimum, minHeight: touchTargets.minimum },
            ]}
            testID={testID}
            accessibilityLabel={computedAccessibilityLabel}
            accessibilityHint={accessibilityHint}
            accessibilityRole={accessibilityRole}
            accessibilityState={{
              disabled: disabled || loading || skeleton,
              busy: loading,
            }}
            accessibilityLiveRegion={loading ? 'polite' : 'none'}
            {...accessibilityProps}
          >
            {renderContent()}
          </Pressable>
        </AnimatedView>

        {/* Badge */}
        {(badge || badgeCount !== undefined) && !skeleton && (
          <Badge
            count={badgeCount}
            color={resolvedBadgeColor}
            textColor={theme.colors.text.onSecondary}
          />
        )}

        {/* Tooltip */}
        {tooltip && !skeleton && <Tooltip text={tooltip} visible={showTooltip} />}
      </View>
    );
  }
);

IconButton.displayName = 'IconButton';

// ============================================================================
// PRESET VARIANTS (10 presets)
// ============================================================================

/**
 * CloseIconButton - Close/dismiss button
 */
export const CloseIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="x" accessibilityLabel="Close" {...props} />
));
CloseIconButton.displayName = 'CloseIconButton';

/**
 * BackIconButton - Navigation back button
 */
export const BackIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="chevron-left" accessibilityLabel="Go back" {...props} />
));
BackIconButton.displayName = 'BackIconButton';

/**
 * MenuIconButton - Menu/hamburger button
 */
export const MenuIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="menu" accessibilityLabel="Open menu" {...props} />
));
MenuIconButton.displayName = 'MenuIconButton';

/**
 * MoreIconButton - More options button
 */
export const MoreIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="more-horizontal" accessibilityLabel="More options" {...props} />
));
MoreIconButton.displayName = 'MoreIconButton';

/**
 * SettingsIconButton - Settings button
 */
export const SettingsIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="settings" accessibilityLabel="Settings" {...props} />
));
SettingsIconButton.displayName = 'SettingsIconButton';

/**
 * SearchIconButton - Search button
 */
export const SearchIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="search" accessibilityLabel="Search" {...props} />
));
SearchIconButton.displayName = 'SearchIconButton';

/**
 * AddIconButton - Add/create button
 */
export const AddIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="plus" semantic="primary" variant="filled" accessibilityLabel="Add" {...props} />
));
AddIconButton.displayName = 'AddIconButton';

/**
 * EditIconButton - Edit button
 */
export const EditIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="edit-2" accessibilityLabel="Edit" {...props} />
));
EditIconButton.displayName = 'EditIconButton';

/**
 * DeleteIconButton - Delete button with error color
 */
export const DeleteIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="trash-2" semantic="error" accessibilityLabel="Delete" {...props} />
));
DeleteIconButton.displayName = 'DeleteIconButton';

/**
 * ShareIconButton - Share button
 */
export const ShareIconButton = memo<Omit<IconButtonProps, 'icon'>>((props) => (
  <IconButton icon="share" accessibilityLabel="Share" {...props} />
));
ShareIconButton.displayName = 'ShareIconButton';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -spacing[1],
    right: -spacing[1],
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tooltip: {
    position: 'absolute',
    bottom: '110%',
    left: '50%',
    marginLeft: -60,
    width: 120,
    zIndex: 10,
  },
  tooltipContent: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    minWidth: 60,
    alignItems: 'center',
    borderWidth: 1,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default IconButton;
