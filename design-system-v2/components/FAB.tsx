/**
 * Design System V2 - FAB Component
 *
 * Premium Floating Action Button with advanced visual effects.
 *
 * Features:
 * - 5 responsive sizes (xs/sm/md/lg/xl) with ResponsiveValue
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - Speed Dial with expandable actions
 * - Extended FAB with label support
 * - Multiple position presets (all corners, center positions)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Loading, skeleton, error states
 * - Pulse animation for attention
 * - Entrance animations (scale, slide, bounce)
 * - Badge/notification dot
 * - Gradient backgrounds
 * - Glass morphism with BlurView
 * - Neon border effect
 * - Glow effects with pulsing
 * - useReducedMotion support
 * - Token-based design
 * - Full accessibility
 *
 * @version 16.0.0
 * @updated 2026-02-14
 */

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  StyleSheet,
  ViewStyle,
  View,
  Pressable as RNPressable,
  AccessibilityProps,
  ActivityIndicator,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  interpolate,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';

// Token imports
import { spacing, borderRadius } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { coloredShadows } from '../tokens';
import { iconSize, iconContainer } from '../tokens';
import { typography } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { useResponsive } from '../hooks/useResponsive';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';

// Component imports
import { Icon, IconName } from './Icon';
import { Text } from './Text';
import { useBottomChrome } from './navigation';

// ============================================================================
// TYPES
// ============================================================================

export type FABSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type FABPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'center-right'
  | 'center-left';
export type FABVariant =
  | 'default' // Solid filled
  | 'filled' // Primary colored
  | 'outlined' // Border only
  | 'minimal' // Subtle background
  | 'glass' // Blur effect
  | 'gradient' // Gradient background
  | 'glow' // Colored glow
  | 'neon'; // Neon border
export type EntranceAnimation =
  | 'none'
  | 'scale'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'bounce';
export type GlowColor = keyof typeof coloredShadows;
type ColoredShadowSize = keyof (typeof coloredShadows)[GlowColor];
type GradientTuple = readonly [string, string, ...string[]];
type FABTransform = NonNullable<ViewStyle['transform']>;

export interface SpeedDialAction {
  icon: IconName;
  label?: string;
  color?: string;
  onPress: () => void;
  accessibilityLabel?: string;
}

export interface FABProps extends AccessibilityProps {
  // Core
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean;

  // Icon
  icon?: IconName;
  iconColor?: string;
  closeIcon?: IconName; // Icon when speed dial is open

  // Visual
  variant?: FABVariant;
  size?: ResponsiveValue<FABSize>;
  color?: string;
  gradient?: GradientName;

  // Glow
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: ColoredShadowSize;
  glowPulse?: boolean; // Pulsing glow animation

  // Position
  position?: FABPosition;
  bottomOffset?: number;
  topOffset?: number;
  sideOffset?: number;
  relative?: boolean; // If true, don't use absolute positioning

  // Extended FAB
  label?: string;
  extended?: boolean;
  labelPosition?: 'left' | 'right';

  // Speed Dial
  actions?: SpeedDialAction[];
  speedDialDirection?: 'up' | 'down' | 'left' | 'right';
  speedDialSpacing?: number;

  // Animation
  entranceAnimation?: EntranceAnimation;
  entranceDelay?: number;
  haptic?: boolean;

  // Badge
  badge?: boolean;
  badgeCount?: number;
  badgeColor?: string;

  // Testing
  testID?: string;

  // Style
  style?: ViewStyle;
}

// ============================================================================
// SIZE CONFIGURATIONS
// ============================================================================

interface SizeConfig {
  dimension: number;
  icon: number;
  paddingHorizontal: number;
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

const sizeConfigs: Record<FABSize, SizeConfig> = {
  xs: {
    dimension: toContainerSize(iconContainer.xs.size, 32) + spacing[2],
    icon: toIconSize(iconSize.xs, 12),
    paddingHorizontal: spacing[3],
  }, // 40
  sm: {
    dimension: toContainerSize(iconContainer.sm.size, 36) + spacing[2],
    icon: toIconSize(iconSize.sm, 14),
    paddingHorizontal: spacing[4],
  }, // 48
  md: {
    dimension: toContainerSize(iconContainer.md.size, 44) + spacing[3],
    icon: toIconSize(iconSize.md, 16),
    paddingHorizontal: spacing[5],
  }, // 56
  lg: {
    dimension: toContainerSize(iconContainer.lg.size, 48) + spacing[4],
    icon: toIconSize(iconSize.lg, 20),
    paddingHorizontal: spacing[6],
  }, // 64
  xl: {
    dimension: toContainerSize(iconContainer.xl.size, 56) + spacing[5],
    icon: toIconSize(iconSize.xl, 24),
    paddingHorizontal: spacing[7],
  }, // 80
};

// ============================================================================
// ANIMATION CONFIGS
// ============================================================================

const SMOOTH_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 8, stiffness: 200 };

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedPressable = Reanimated.createAnimatedComponent(RNPressable);
const AnimatedView = Reanimated.createAnimatedComponent(View);
const AnimatedBlurView = Reanimated.createAnimatedComponent(BlurView);

// ============================================================================
// BADGE COMPONENT
// ============================================================================

interface BadgeProps {
  count?: number;
  color: string;
}

const Badge = memo<BadgeProps>(({ count, color }) => {
  const { theme } = useTheme();
  const hasBadgeCount = count !== undefined && count > 0;
  const badgeSize = hasBadgeCount ? 20 : 12;

  return (
    <View
      style={[
        styles.badge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: color,
          borderWidth: 2,
          borderColor: theme.colors.background.primary,
        },
      ]}
    >
      {hasBadgeCount && (
        <Text
          variant="caption"
          style={{
            fontSize: typography.fontSize.xs,
            fontWeight: '600',
            color: theme.colors.text.onSecondary,
          }}
        >
          {count > 99 ? '99+' : count}
        </Text>
      )}
    </View>
  );
});

Badge.displayName = 'FABBadge';

// ============================================================================
// SPEED DIAL ACTION BUTTON
// ============================================================================

const SpeedDialActionButton = memo<{
  action: SpeedDialAction;
  index: number;
  direction: 'up' | 'down' | 'left' | 'right';
  spacing: number;
  isVisible: boolean;
  baseSize: number;
  haptic: boolean;
  reducedMotion: boolean;
}>(
  ({
    action,
    index,
    direction,
    spacing: actionSpacing,
    isVisible,
    baseSize,
    haptic,
    reducedMotion,
  }) => {
    const { theme } = useTheme();
    const { screenReader } = useAccessibilitySnapshot();
    const { light: triggerLight } = useHaptic();

    const progress = useSharedValue(0);
    const actionSize = baseSize * 0.7;

    useEffect(() => {
      if (isVisible && !reducedMotion) {
        progress.value = withDelay(index * 50, withSpring(1, SMOOTH_CONFIG));
      } else if (isVisible) {
        progress.value = 1;
      } else {
        progress.value = withTiming(0, { duration: 150 });
      }
    }, [isVisible, index, reducedMotion, progress]);

    const animatedStyle = useAnimatedStyle(() => {
      const offset = interpolate(
        progress.value,
        [0, 1],
        [0, (index + 1) * (actionSize + actionSpacing)]
      );

      const transforms: Array<{ translateX: number } | { translateY: number }> = [];

      switch (direction) {
        case 'up':
          transforms.push({ translateY: -offset });
          break;
        case 'down':
          transforms.push({ translateY: offset });
          break;
        case 'left':
          transforms.push({ translateX: -offset });
          break;
        case 'right':
          transforms.push({ translateX: offset });
          break;
      }

      return {
        opacity: progress.value,
        transform: [...transforms, { scale: interpolate(progress.value, [0, 1], [0.5, 1]) }],
      };
    });

    const handlePress = () => {
      if (haptic && !screenReader) {
        triggerLight();
      }
      action.onPress();
    };

    return (
      <AnimatedView
        style={[
          styles.speedDialAction,
          {
            width: actionSize,
            height: actionSize,
            borderRadius: actionSize / 2,
          },
          animatedStyle,
        ]}
      >
        <RNPressable
          style={[
            styles.speedDialActionInner,
            {
              width: actionSize,
              height: actionSize,
              borderRadius: actionSize / 2,
              backgroundColor: action.color || theme.colors.surface.elevated,
            },
          ]}
          onPress={handlePress}
          accessibilityLabel={action.accessibilityLabel || action.label}
          accessibilityRole="button"
        >
          <Icon
            name={action.icon}
            size={actionSize * 0.45}
            color={action.color ? theme.colors.text.onSecondary : theme.colors.text.primary}
          />
          {action.label && (
            <View
              style={[
                styles.speedDialLabel,
                {
                  backgroundColor: withOpacity(theme.colors.surface.elevated, 0.95),
                  borderColor: withOpacity(theme.colors.border.secondary, 0.5),
                },
              ]}
            >
              <Text variant="caption" color={theme.colors.text.primary}>
                {action.label}
              </Text>
            </View>
          )}
        </RNPressable>
      </AnimatedView>
    );
  }
);

SpeedDialActionButton.displayName = 'SpeedDialActionButton';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const FAB = memo<FABProps>(
  ({
    // Core
    onPress,
    onLongPress,
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,

    // Icon
    icon = 'plus',
    iconColor,
    closeIcon = 'x',

    // Visual
    variant = 'filled',
    size = 'md',
    color,
    gradient,

    // Glow
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',
    glowPulse = false,

    // Position
    position = 'bottom-right',
    bottomOffset = spacing[6],
    topOffset = spacing[6],
    sideOffset = spacing[6],
    relative = false,

    // Extended FAB
    label,
    extended = false,
    labelPosition = 'right',

    // Speed Dial
    actions,
    speedDialDirection = 'up',
    speedDialSpacing = spacing[3],

    // Animation
    entranceAnimation = 'scale',
    entranceDelay = 0,
    haptic = true,

    // Badge
    badge = false,
    badgeCount,
    badgeColor,

    // Testing
    testID,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,

    // Style
    style,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const { light: triggerLight, medium: triggerMedium, heavy: triggerHeavy } = useHaptic();
    const { height: bottomChromeHeight } = useBottomChrome();
    const { width: runtimeWidth } = useResponsive();

    // Resolve responsive size
    const resolvedSize = resolveResponsiveValue(size, runtimeWidth) as FABSize;
    const sizeConfig = sizeConfigs[resolvedSize];

    const [speedDialOpen, setSpeedDialOpen] = useState(false);
    const hasSpeedDial = actions && actions.length > 0;

    // Animation values
    const scale = useSharedValue(1);
    const entranceProgress = useSharedValue(reducedMotion ? 1 : 0);
    const pulseScale = useSharedValue(1);
    const glowOpacity = useSharedValue(1);
    const spinRotation = useSharedValue(0);
    const pressed = useSharedValue(0);
    const skeletonShimmer = useSharedValue(0);

    // Cleanup animations on unmount
    useEffect(() => {
      return () => {
        cancelAnimation(scale);
        cancelAnimation(entranceProgress);
        cancelAnimation(pulseScale);
        cancelAnimation(glowOpacity);
        cancelAnimation(spinRotation);
        cancelAnimation(pressed);
        cancelAnimation(skeletonShimmer);
      };
    }, [scale, entranceProgress, pulseScale, glowOpacity, spinRotation, pressed, skeletonShimmer]);

    // Entrance animation
    useEffect(() => {
      if (entranceAnimation !== 'none' && !reducedMotion) {
        entranceProgress.value = withDelay(
          entranceDelay,
          entranceAnimation === 'bounce'
            ? withSpring(1, BOUNCE_CONFIG)
            : withTiming(1, { duration: 400, easing: Easing.out(Easing.back(1.5)) })
        );
      } else {
        entranceProgress.value = 1;
      }
    }, [entranceAnimation, entranceDelay, reducedMotion, entranceProgress]);

    // Pulse animation
    useEffect(() => {
      if (glowPulse && variant === 'glow' && !disabled && !reducedMotion) {
        pulseScale.value = withRepeat(
          withSequence(
            withTiming(1.05, { duration: 800, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        );
      } else {
        pulseScale.value = 1;
      }
    }, [glowPulse, variant, disabled, reducedMotion, pulseScale]);

    // Glow opacity pulse
    useEffect(() => {
      if (glowPulse && variant === 'glow' && !disabled && !reducedMotion) {
        glowOpacity.value = withRepeat(
          withSequence(
            withTiming(0.6, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        );
      } else {
        glowOpacity.value = 1;
      }
    }, [glowPulse, variant, disabled, reducedMotion, glowOpacity]);

    // Loading spin animation
    useEffect(() => {
      if (loading && !reducedMotion) {
        spinRotation.value = withRepeat(
          withTiming(360, { duration: 1000, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        spinRotation.value = 0;
      }
    }, [loading, reducedMotion, spinRotation]);

    // Skeleton shimmer animation
    useEffect(() => {
      if (skeleton && !reducedMotion) {
        skeletonShimmer.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      }
    }, [skeleton, reducedMotion, skeletonShimmer]);

    // Press handlers
    const handlePressIn = useCallback(() => {
      if (disabled || loading || skeleton || reducedMotion) return;

      pressed.value = withSpring(1, SMOOTH_CONFIG);
      scale.value = withTiming(0.94, { duration: 100 });
    }, [disabled, loading, skeleton, reducedMotion, pressed, scale]);

    const handlePressOut = useCallback(() => {
      if (reducedMotion) return;

      pressed.value = withSpring(0, { damping: 20, stiffness: 200 });
      scale.value = withSpring(1, SMOOTH_CONFIG);
    }, [reducedMotion, pressed, scale]);

    const handlePress = useCallback(() => {
      if (disabled || loading || skeleton) return;

      if (haptic && !screenReader) {
        if (hasSpeedDial) {
          triggerMedium();
        } else {
          triggerLight();
        }
      }

      if (hasSpeedDial) {
        setSpeedDialOpen((prev) => !prev);
      } else {
        onPress?.();
      }
    }, [
      disabled,
      loading,
      skeleton,
      haptic,
      hasSpeedDial,
      onPress,
      screenReader,
      triggerLight,
      triggerMedium,
    ]);

    const handleLongPress = useCallback(() => {
      if (disabled || loading || skeleton) return;

      if (haptic && !screenReader) {
        triggerHeavy();
      }

      onLongPress?.();
    }, [disabled, loading, skeleton, haptic, onLongPress, screenReader, triggerHeavy]);

    // Resolve color
    const resolvedColor = error
      ? theme.colors.semantic.error
      : color || theme.colors.interactive.primary;

    const resolvedGradientColors = useMemo<GradientTuple | null>(() => {
      if (gradient && gradients[gradient]) {
        return gradients[gradient] as GradientTuple;
      }
      if (variant === 'gradient' && !gradient) {
        return gradients.sunset as GradientTuple;
      }
      return null;
    }, [gradient, variant]);

    // Glow styles
    const glowStyles =
      variant === 'glow' && coloredShadows[glowColor]
        ? coloredShadows[glowColor][glowIntensity] || {}
        : {};

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    // Position style
    const positionStyle: ViewStyle = relative ? {} : { position: 'absolute', zIndex: 999 };

    if (!relative) {
      // Vertical position
      if (position.startsWith('top')) {
        positionStyle.top = topOffset;
      } else if (position.startsWith('center')) {
        positionStyle.top = '50%';
        positionStyle.marginTop = -sizeConfig.dimension / 2;
      } else {
        positionStyle.bottom = bottomOffset + bottomChromeHeight;
      }

      // Horizontal position
      if (position.endsWith('right')) {
        positionStyle.right = sideOffset;
      } else if (position.endsWith('left')) {
        positionStyle.left = sideOffset;
      } else {
        positionStyle.alignSelf = 'center';
        positionStyle.left = '50%';
        positionStyle.marginLeft = -(extended && label ? 100 : sizeConfig.dimension / 2);
      }
    }

    // Icon color resolution
    const resolvedIconColor = skeleton
      ? 'transparent'
      : iconColor || (variant === 'outlined' ? resolvedColor : theme.colors.text.onSecondary);

    // FAB dimensions
    const fabDimensions: ViewStyle =
      extended && label
        ? {
            height: sizeConfig.dimension,
            paddingHorizontal: sizeConfig.paddingHorizontal,
            borderRadius: sizeConfig.dimension / 2,
          }
        : {
            width: sizeConfig.dimension,
            height: sizeConfig.dimension,
            borderRadius: sizeConfig.dimension / 2,
          };

    // Variant styles
    const variantStyles: ViewStyle = (() => {
      switch (variant) {
        case 'filled':
          return { backgroundColor: skeleton ? theme.colors.surface.secondary : resolvedColor };
        case 'outlined':
          return {
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderColor: skeleton ? theme.colors.border.secondary : resolvedColor,
          };
        case 'minimal':
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : withOpacity(resolvedColor, 0.12),
          };
        case 'glass':
          return {
            backgroundColor: withOpacity(theme.colors.surface.elevated, 0.6),
            borderWidth: 1,
            borderColor: withOpacity(theme.colors.border.secondary, 0.3),
            overflow: 'hidden' as const,
          };
        case 'gradient':
          return { backgroundColor: 'transparent', overflow: 'hidden' as const };
        case 'glow':
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : theme.colors.surface.secondary,
            borderWidth: 1,
            borderColor: withOpacity(resolvedColor, 0.2),
          };
        case 'neon':
          return { backgroundColor: 'transparent', overflow: 'hidden' as const };
        case 'default':
        default:
          return {
            backgroundColor: skeleton
              ? theme.colors.surface.secondary
              : theme.colors.surface.elevated,
          };
      }
    })();

    // Entrance animated style
    const entranceAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
      let translateX = 0;
      let translateY = 0;
      let scaleValue = 1;
      let opacityValue = 1;

      if (entranceAnimation !== 'none') {
        switch (entranceAnimation) {
          case 'scale':
          case 'bounce':
            scaleValue = entranceProgress.value;
            opacityValue = entranceProgress.value;
            break;
          case 'slideUp':
            translateY = interpolate(entranceProgress.value, [0, 1], [100, 0]);
            opacityValue = entranceProgress.value;
            break;
          case 'slideDown':
            translateY = interpolate(entranceProgress.value, [0, 1], [-100, 0]);
            opacityValue = entranceProgress.value;
            break;
          case 'slideLeft':
            translateX = interpolate(entranceProgress.value, [0, 1], [100, 0]);
            opacityValue = entranceProgress.value;
            break;
          case 'slideRight':
            translateX = interpolate(entranceProgress.value, [0, 1], [-100, 0]);
            opacityValue = entranceProgress.value;
            break;
        }
      }

      return {
        opacity: opacityValue,
        transform: [{ scale: scaleValue }, { translateX }, { translateY }] as FABTransform,
      };
    });

    // Press animated style
    const pressAnimatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ scale: scale.value * pulseScale.value }] as FABTransform,
    }));

    // Icon animated style
    const iconAnimatedStyle = useAnimatedStyle(() => {
      let rotation = 0;
      if (loading) {
        rotation = spinRotation.value;
      } else if (hasSpeedDial && speedDialOpen) {
        rotation = 45;
      }
      return {
        transform: [{ rotate: `${rotation}deg` }],
      };
    });

    // Skeleton shimmer style
    const skeletonAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
      if (!skeleton) return {};

      const shimmerTranslate = interpolate(
        skeletonShimmer.value,
        [0, 1],
        [-sizeConfig.dimension, sizeConfig.dimension]
      );

      return {
        transform: [{ translateX: shimmerTranslate }] as FABTransform,
      };
    });

    // Render icon
    const renderIcon = () => {
      if (loading) {
        return (
          <ActivityIndicator
            size="small"
            color={resolvedIconColor}
            accessibilityRole="progressbar"
            accessibilityLabel="Loading floating action"
          />
        );
      }

      const currentIcon = speedDialOpen ? closeIcon : icon;

      return (
        <AnimatedView style={iconAnimatedStyle}>
          <Icon name={currentIcon} size={sizeConfig.icon} color={resolvedIconColor} />
        </AnimatedView>
      );
    };

    // Render background
    const renderBackground = () => {
      // Neon variant - gradient border with inset background
      if (variant === 'neon' && resolvedGradientColors) {
        return (
          <>
            <LinearGradient
              colors={resolvedGradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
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
                  borderRadius: (fabDimensions.borderRadius as number) - 2,
                  backgroundColor: theme.colors.surface.primary,
                },
              ]}
            />
          </>
        );
      }

      // Gradient variant
      if (variant === 'gradient' && resolvedGradientColors) {
        return (
          <LinearGradient
            colors={resolvedGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        );
      }

      // Glass variant
      if (variant === 'glass') {
        return (
          <AnimatedBlurView
            intensity={80}
            tint={theme.isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        );
      }

      return null;
    };

    // Render speed dial actions
    const renderSpeedDialActions = () => {
      if (!hasSpeedDial) return null;

      return (
        <View style={styles.speedDialContainer} pointerEvents="box-none">
          {actions!.map((action, index) => (
            <SpeedDialActionButton
              key={`${action.label || action.icon}-${index}`}
              action={action}
              index={index}
              direction={speedDialDirection}
              spacing={speedDialSpacing}
              isVisible={speedDialOpen}
              baseSize={sizeConfig.dimension}
              haptic={haptic}
              reducedMotion={reducedMotion}
            />
          ))}
        </View>
      );
    };

    return (
      <AnimatedView style={[positionStyle, entranceAnimatedStyle, style]}>
        {renderSpeedDialActions()}

        <AnimatedView style={[pressAnimatedStyle, variant === 'glow' ? glowAnimatedStyle : {}]}>
          <RNPressable
            style={[
              styles.fab,
              fabDimensions,
              variantStyles,
              variant === 'glow' && !skeleton ? glowStyles : {},
              disabled && styles.disabled,
            ]}
            onPress={handlePress}
            onLongPress={handleLongPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading || skeleton}
            testID={testID}
            accessibilityLabel={accessibilityLabel || label || `Floating action: ${icon}`}
            accessibilityHint={
              accessibilityHint || (hasSpeedDial ? 'Opens action menu' : undefined)
            }
            accessibilityRole="button"
            accessibilityState={{ disabled: disabled || loading || skeleton }}
          >
            {renderBackground()}

            <View
              style={[
                styles.content,
                extended && labelPosition === 'left' && { flexDirection: 'row-reverse' },
              ]}
            >
              {renderIcon()}
              {extended && label && (
                <Text
                  variant="body"
                  style={[
                    styles.label,
                    {
                      color: resolvedIconColor,
                      marginLeft: labelPosition === 'right' ? spacing[2] : 0,
                      marginRight: labelPosition === 'left' ? spacing[2] : 0,
                    },
                  ]}
                >
                  {label}
                </Text>
              )}
            </View>

            {/* Skeleton shimmer overlay */}
            {skeleton && (
              <AnimatedView
                style={[
                  StyleSheet.absoluteFill,
                  skeletonAnimatedStyle,
                  {
                    backgroundColor: withOpacity(theme.colors.text.primary, 0.05),
                    borderRadius: fabDimensions.borderRadius as number,
                  },
                ]}
              />
            )}
          </RNPressable>
        </AnimatedView>

        {/* Badge */}
        {badge && !skeleton && (
          <View style={styles.badgeContainer}>
            <Badge count={badgeCount} color={badgeColor || theme.colors.semantic.error} />
          </View>
        )}
      </AnimatedView>
    );
  }
);

FAB.displayName = 'FAB';

// ============================================================================
// PRESET COMPONENTS (10 presets)
// ============================================================================

/**
 * AddFAB - Add/create action button
 */
export const AddFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB accessibilityLabel="Add" icon="plus" variant="gradient" gradient="sunset" {...props} />
));
AddFAB.displayName = 'AddFAB';

/**
 * ComposeFAB - Compose/write action button
 */
export const ComposeFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB accessibilityLabel="Compose" icon="edit-2" variant="filled" {...props} />
));
ComposeFAB.displayName = 'ComposeFAB';

/**
 * ChatFAB - Chat/message action button
 */
export const ChatFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB
    accessibilityLabel="Open chat"
    icon="message-circle"
    variant="gradient"
    gradient="primary"
    {...props}
  />
));
ChatFAB.displayName = 'ChatFAB';

/**
 * NavigateFAB - Navigation action button
 */
export const NavigateFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB
    accessibilityLabel="Navigate"
    icon="navigation"
    variant="gradient"
    gradient="cyan"
    {...props}
  />
));
NavigateFAB.displayName = 'NavigateFAB';

/**
 * SearchFAB - Search action button
 */
export const SearchFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB accessibilityLabel="Search" icon="search" variant="filled" {...props} />
));
SearchFAB.displayName = 'SearchFAB';

/**
 * SettingsFAB - Settings action button
 */
export const SettingsFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB accessibilityLabel="Open settings" icon="settings" variant="minimal" {...props} />
));
SettingsFAB.displayName = 'SettingsFAB';

/**
 * CameraFAB - Camera action button
 */
export const CameraFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB
    accessibilityLabel="Open camera"
    icon="camera"
    variant="gradient"
    gradient="sunset"
    {...props}
  />
));
CameraFAB.displayName = 'CameraFAB';

/**
 * FilterFAB - Filter action button
 */
export const FilterFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB accessibilityLabel="Filter" icon="filter" variant="outlined" {...props} />
));
FilterFAB.displayName = 'FilterFAB';

/**
 * ShareFAB - Share action button
 */
export const ShareFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB accessibilityLabel="Share" icon="share-2" variant="filled" {...props} />
));
ShareFAB.displayName = 'ShareFAB';

/**
 * PlayFAB - Play/start action button
 */
export const PlayFAB = memo<Omit<FABProps, 'icon'>>((props) => (
  <FAB
    accessibilityLabel="Play"
    icon="play"
    variant="glow"
    glowColor="primary"
    glowPulse
    {...props}
  />
));
PlayFAB.displayName = 'PlayFAB';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  fab: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
    letterSpacing: typography.letterSpacing.wide,
  },
  disabled: {
    opacity: 0.5,
  },
  speedDialContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  speedDialAction: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  speedDialActionInner: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  speedDialLabel: {
    position: 'absolute',
    right: '120%',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeContainer: {
    position: 'absolute',
    top: -spacing[1],
    right: -spacing[1],
    zIndex: 1,
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default FAB;
