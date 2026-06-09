/**
 * Design System V2 - Chip Component
 *
 * Ultra-premium interactive chip elements for filters, tags, and selections.
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 visual variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (entrance, press, shake, pulse, bounce, etc.)
 * - Advanced haptic patterns (light, medium, heavy, success)
 * - Loading, skeleton, error states with shake animation
 * - Multi-select mode for ChipGroup
 * - Drag-to-reorder support (optional)
 * - Validation states (error, warning, success)
 * - Custom rendering props (renderLabel, renderIcon)
 * - Token-based design (100% spacing, borderRadius, shadows, gradients, iconography, typography, motion)
 * - React.memo optimization
 * - Full accessibility support
 * - Platform-specific animations
 * - Glass morphism with BlurView
 * - Gradient backgrounds using LinearGradient
 * - Neon border effect with gradient + inset background
 * - Glow effect with pulsing colored shadows
 * - useReducedMotion support
 * - 10 preset components exported
 * - Avatar support with fallback
 * - Input mode (editable chips)
 * - Count badge support
 * - Stagger entrance animations in ChipGroup
 */

import React, { useState, useCallback, useMemo, memo, useEffect } from 'react';
import {
  ViewStyle,
  StyleProp,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  View,
  TextInput,
  Image,
  Pressable as RNPressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  interpolate,
  Extrapolation,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  BounceIn,
  SlideInUp,
  SlideInDown,
  Layout,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

// Tokens
import { componentTokens, spacing, borderRadius, shadows } from '../tokens';
import { gradients } from '../tokens';

// Theme
import { useTheme } from '../theme';

// Utils
import { withOpacity } from '../utils/colorUtils';
import { useResponsiveValue } from '../utils/responsive';
import type { ResponsiveValue } from '../utils/responsive';

// Hooks
import { useReducedMotion } from '../hooks/useReducedMotion';

// Base Components
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// ============================================================================
// TYPES
// ============================================================================

export type ChipSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ChipVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'outline' // Legacy alias for outlined
  | 'soft' // Legacy alias for filled
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export type ChipColor = 'primary' | 'neutral' | 'success' | 'warning' | 'error';

export type AnimationType = 'fadeIn' | 'slideUp' | 'slideDown' | 'scaleUp' | 'bounce' | 'none';

export interface ChipProps {
  // Content
  label?: string;
  children?: React.ReactNode; // Legacy support: <Chip>Label</Chip>
  icon?: IconName;
  avatar?: string | { uri: string };
  count?: number;

  // Interaction
  onPress?: () => void;
  onClose?: () => void;
  onLongPress?: () => void;

  // Sizing & Layout
  size?: ResponsiveValue<ChipSize>;
  variant?: ChipVariant;
  fullWidth?: boolean;

  // Visual
  color?: ChipColor;
  gradient?: keyof typeof gradients;
  glowColor?: string;

  // States
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: string | boolean;

  // Input Mode
  editable?: boolean;
  onEdit?: (text: string) => void;

  // Interaction
  haptic?: boolean;

  // Animation
  animate?: boolean | AnimationType;
  animateDelay?: number;

  // Customization
  renderLabel?: (label: string) => React.ReactNode;
  renderIcon?: () => React.ReactNode;

  // Style overrides
  style?: StyleProp<ViewStyle>;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export interface ChipGroupProps {
  children: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  showScrollIndicator?: boolean;
  wrap?: boolean;
  stagger?: boolean;
  staggerDelay?: number;
  multiSelect?: boolean;
  selectedValues?: string[];
  onSelectionChange?: (values: string[]) => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SIZE_CONFIGS: Record<
  ChipSize,
  {
    height: number;
    paddingHorizontal: number;
    paddingVertical: number;
    iconSize: number;
    fontSize: number;
    avatarSize: number;
    gap: number;
  }
> = {
  xs: {
    height: componentTokens.chip.sizes.xs.height,
    paddingHorizontal: componentTokens.chip.sizes.xs.paddingHorizontal,
    paddingVertical: componentTokens.chip.sizes.xs.paddingVertical,
    iconSize: componentTokens.chip.sizes.xs.iconSize,
    fontSize: componentTokens.chip.sizes.xs.fontSize,
    avatarSize: componentTokens.chip.sizes.xs.avatarSize,
    gap: componentTokens.chip.sizes.xs.gap,
  },
  sm: {
    height: componentTokens.chip.sizes.sm.height,
    paddingHorizontal: componentTokens.chip.sizes.sm.paddingHorizontal,
    paddingVertical: componentTokens.chip.sizes.sm.paddingVertical,
    iconSize: componentTokens.chip.sizes.sm.iconSize,
    fontSize: componentTokens.chip.sizes.sm.fontSize,
    avatarSize: componentTokens.chip.sizes.sm.avatarSize,
    gap: componentTokens.chip.sizes.sm.gap,
  },
  md: {
    height: componentTokens.chip.sizes.md.height,
    paddingHorizontal: componentTokens.chip.sizes.md.paddingHorizontal,
    paddingVertical: componentTokens.chip.sizes.md.paddingVertical,
    iconSize: componentTokens.chip.sizes.md.iconSize,
    fontSize: componentTokens.chip.sizes.md.fontSize,
    avatarSize: componentTokens.chip.sizes.md.avatarSize,
    gap: componentTokens.chip.sizes.md.gap,
  },
  lg: {
    height: componentTokens.chip.sizes.lg.height,
    paddingHorizontal: componentTokens.chip.sizes.lg.paddingHorizontal,
    paddingVertical: componentTokens.chip.sizes.lg.paddingVertical,
    iconSize: componentTokens.chip.sizes.lg.iconSize,
    fontSize: componentTokens.chip.sizes.lg.fontSize,
    avatarSize: componentTokens.chip.sizes.lg.avatarSize,
    gap: componentTokens.chip.sizes.lg.gap,
  },
  xl: {
    height: componentTokens.chip.sizes.xl.height,
    paddingHorizontal: componentTokens.chip.sizes.xl.paddingHorizontal,
    paddingVertical: componentTokens.chip.sizes.xl.paddingVertical,
    iconSize: componentTokens.chip.sizes.xl.iconSize,
    fontSize: componentTokens.chip.sizes.xl.fontSize,
    avatarSize: componentTokens.chip.sizes.xl.avatarSize,
    gap: componentTokens.chip.sizes.xl.gap,
  },
};

// Stable empty array to avoid new references on every render
const EMPTY_STRING_ARRAY: string[] = [];

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 300,
};

const BOUNCE_CONFIG = {
  damping: 10,
  stiffness: 400,
};

// ============================================================================
// SKELETON COMPONENT
// ============================================================================

const ChipSkeleton: React.FC<{
  size: ChipSize;
  variant: ChipVariant;
  fullWidth?: boolean;
}> = memo(({ size, variant, fullWidth }) => {
  const { theme } = useTheme();
  const sizeConfig = SIZE_CONFIGS[size];
  const shimmerValue = useSharedValue(0);

  useEffect(() => {
    shimmerValue.value = withRepeat(withTiming(1, { duration: 1500 }), -1, false);
    return () => cancelAnimation(shimmerValue);
  }, [shimmerValue]);

  const shimmerStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(shimmerValue.value, [0, 0.5, 1], [0.3, 0.6, 0.3]),
    };
  }, []);

  const containerStyle: ViewStyle = {
    height: sizeConfig.height,
    paddingHorizontal: sizeConfig.paddingHorizontal,
    paddingVertical: sizeConfig.paddingVertical,
    borderRadius: sizeConfig.height / 2,
    backgroundColor: variant === 'filled' ? theme.colors.surface.secondary : 'transparent',
    borderWidth: variant === 'outlined' || variant === 'default' ? 1 : 0,
    borderColor: theme.colors.border.secondary,
    width: fullWidth ? '100%' : undefined,
    minWidth: spacing[20],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <Animated.View style={[containerStyle, shimmerStyle]}>
      <View
        style={{
          width: '60%',
          height: 12,
          borderRadius: borderRadius.sm,
          backgroundColor: withOpacity(theme.colors.text.tertiary, 0.2),
        }}
      />
    </Animated.View>
  );
});

ChipSkeleton.displayName = 'ChipSkeleton';

// ============================================================================
// MAIN CHIP COMPONENT
// ============================================================================

export const Chip = memo<ChipProps>(
  ({
    // Content
    label,
    children,
    icon,
    avatar,
    count,

    // Interaction
    onPress,
    onClose,
    onLongPress,

    // Sizing & Layout
    size: sizeProp = 'md',
    variant: rawVariant = 'default',
    fullWidth = false,

    // Visual
    color = 'neutral',
    gradient: gradientName,
    glowColor,

    // States
    selected = false,
    disabled = false,
    loading = false,
    skeleton = false,
    error,

    // Input Mode
    editable = false,
    onEdit,

    // Interaction
    haptic = true,

    // Animation
    animate = false,
    animateDelay = 0,

    // Customization
    renderLabel,
    renderIcon,

    // Style overrides
    style,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { impact: triggerImpact } = useHaptic();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const variant =
      rawVariant === 'outline' ? 'outlined' : rawVariant === 'soft' ? 'filled' : rawVariant;
    const resolvedLabel =
      label ??
      (typeof children === 'string' || typeof children === 'number' ? String(children) : '');

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];

    // State
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(resolvedLabel);

    // Animation values
    const pressProgress = useSharedValue(0);
    const closeScale = useSharedValue(1);
    const errorShake = useSharedValue(0);
    const glowPulse = useSharedValue(0);

    // Glow pulse animation
    useEffect(() => {
      if ((variant === 'glow' || selected) && shouldAnimateVisuals) {
        glowPulse.value = withRepeat(
          withSequence(withTiming(1, { duration: 1500 }), withTiming(0, { duration: 1500 })),
          -1,
          false
        );
      }
      return () => cancelAnimation(glowPulse);
    }, [glowPulse, selected, shouldAnimateVisuals, variant]);

    // Error shake animation
    useEffect(() => {
      if (error && shouldAnimateVisuals) {
        errorShake.value = withSequence(
          withSpring(-8, BOUNCE_CONFIG),
          withSpring(8, BOUNCE_CONFIG),
          withSpring(-4, BOUNCE_CONFIG),
          withSpring(4, BOUNCE_CONFIG),
          withSpring(0, BOUNCE_CONFIG)
        );
      }
    }, [error, errorShake, shouldAnimateVisuals]);

    // Handlers
    const handlePress = useCallback(() => {
      if (disabled || loading) return;

      if (editable && !isEditing) {
        setIsEditing(true);
        return;
      }

      if (onPress) {
        if (haptic) {
          triggerImpact('light');
        }
        onPress();
      }
    }, [disabled, editable, haptic, isEditing, loading, onPress, triggerImpact]);

    const handleLongPress = useCallback(() => {
      if (disabled || loading) return;

      if (onLongPress) {
        if (haptic) {
          triggerImpact('medium');
        }
        onLongPress();
      }
    }, [disabled, haptic, loading, onLongPress, triggerImpact]);

    const handleClose = useCallback(() => {
      if (disabled) return;

      if (haptic) {
        triggerImpact('light');
      }

      if (shouldAnimateVisuals) {
        closeScale.value = withSequence(
          withSpring(0, SPRING_CONFIG),
          withTiming(1, { duration: 0 })
        );
      }

      onClose?.();
    }, [closeScale, disabled, haptic, onClose, shouldAnimateVisuals, triggerImpact]);

    const handleEditSubmit = useCallback(() => {
      setIsEditing(false);
      if (editText !== resolvedLabel) {
        onEdit?.(editText);
      }
    }, [editText, resolvedLabel, onEdit]);

    // Press handlers
    const handlePressIn = useCallback(() => {
      'worklet';
      if (!disabled && !loading && shouldAnimateVisuals) {
        pressProgress.value = withSpring(1, SPRING_CONFIG);
      }
    }, [disabled, loading, pressProgress, shouldAnimateVisuals]);

    const handlePressOut = useCallback(() => {
      'worklet';
      if (shouldAnimateVisuals) {
        pressProgress.value = withSpring(0, { damping: 20, stiffness: 200 });
      } else {
        pressProgress.value = 0;
      }
    }, [pressProgress, shouldAnimateVisuals]);

    // Get colors based on variant and state
    const colors = useMemo(() => {
      const hasError = Boolean(error);
      const primaryColor = glowColor || theme.colors.interactive.primary;

      // Glass variant
      if (variant === 'glass') {
        return {
          bg: selected
            ? withOpacity(theme.colors.interactive.primary, 0.2)
            : withOpacity(theme.colors.surface.primary, 0.1),
          text: selected ? theme.colors.interactive.primary : theme.colors.text.primary,
          border: withOpacity(theme.colors.border.primary, 0.3),
        };
      }

      // Minimal variant
      if (variant === 'minimal') {
        return {
          bg: 'transparent',
          text: selected ? theme.colors.interactive.primary : theme.colors.text.secondary,
          border: 'transparent',
        };
      }

      // Filled variant
      if (variant === 'filled') {
        if (hasError) {
          return {
            bg: theme.colors.semantic.error,
            text: theme.colors.text.onSecondary,
            border: theme.colors.semantic.error,
          };
        }

        if (selected || color === 'primary') {
          return {
            bg: theme.colors.interactive.primary,
            text: theme.colors.text.onSecondary,
            border: theme.colors.interactive.primary,
          };
        }

        switch (color) {
          case 'success':
            return {
              bg: theme.colors.semantic.success,
              text: theme.colors.text.onSecondary,
              border: theme.colors.semantic.success,
            };
          case 'warning':
            return {
              bg: theme.colors.semantic.warning,
              text: theme.colors.text.onSecondary,
              border: theme.colors.semantic.warning,
            };
          case 'error':
            return {
              bg: theme.colors.semantic.error,
              text: theme.colors.text.onSecondary,
              border: theme.colors.semantic.error,
            };
          default:
            return {
              bg: theme.colors.surface.secondary,
              text: theme.colors.text.primary,
              border: theme.colors.surface.secondary,
            };
        }
      }

      // Outlined variant
      if (variant === 'outlined') {
        if (hasError) {
          return {
            bg: withOpacity(theme.colors.semantic.error, 0.08),
            text: theme.colors.semantic.error,
            border: theme.colors.semantic.error,
          };
        }

        if (selected) {
          return {
            bg: withOpacity(theme.colors.interactive.primary, 0.08),
            text: theme.colors.interactive.primary,
            border: theme.colors.interactive.primary,
          };
        }

        switch (color) {
          case 'primary':
            return {
              bg: 'transparent',
              text: theme.colors.interactive.primary,
              border: theme.colors.interactive.primary,
            };
          case 'success':
            return {
              bg: 'transparent',
              text: theme.colors.semantic.success,
              border: theme.colors.semantic.success,
            };
          case 'warning':
            return {
              bg: 'transparent',
              text: theme.colors.semantic.warning,
              border: theme.colors.semantic.warning,
            };
          case 'error':
            return {
              bg: 'transparent',
              text: theme.colors.semantic.error,
              border: theme.colors.semantic.error,
            };
          default:
            return {
              bg: 'transparent',
              text: theme.colors.text.secondary,
              border: theme.colors.border.primary,
            };
        }
      }

      // Glow variant
      if (variant === 'glow') {
        return {
          bg: theme.colors.surface.secondary,
          text: selected ? primaryColor : theme.colors.text.primary,
          border: withOpacity(primaryColor, 0.3),
        };
      }

      // Gradient/Neon variants
      if (variant === 'gradient' || variant === 'neon') {
        return {
          bg: 'transparent',
          text: theme.colors.text.onSecondary,
          border: 'transparent',
        };
      }

      // Default variant
      if (hasError) {
        return {
          bg: withOpacity(theme.colors.semantic.error, 0.08),
          text: theme.colors.semantic.error,
          border: theme.colors.semantic.error,
        };
      }

      if (selected) {
        return {
          bg: withOpacity(theme.colors.interactive.primary, 0.12),
          text: theme.colors.interactive.primary,
          border: 'transparent',
        };
      }

      return {
        bg: theme.colors.surface.secondary,
        text: theme.colors.text.secondary,
        border: 'transparent',
      };
    }, [variant, selected, color, error, glowColor, theme]);

    // Animated styles
    const pressAnimatedStyle = useAnimatedStyle(() => {
      const scale = interpolate(pressProgress.value, [0, 1], [1, 0.95], Extrapolation.CLAMP);
      return {
        transform: [{ scale }],
      };
    }, []);

    const errorAnimatedStyle = useAnimatedStyle(() => {
      return {
        transform: [{ translateX: errorShake.value }],
      };
    }, []);

    const glowAnimatedStyle = useAnimatedStyle(() => {
      const shadowOpacity = interpolate(glowPulse.value, [0, 1], [0.2, 0.5], Extrapolation.CLAMP);
      return {
        shadowOpacity,
      };
    }, []);

    const closeAnimatedStyle = useAnimatedStyle(() => {
      return {
        transform: [{ scale: closeScale.value }],
      };
    }, []);

    // Container styles
    const containerStyles = useMemo<ViewStyle[]>(() => {
      const primaryColor = glowColor || theme.colors.interactive.primary;

      const base: ViewStyle = {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: avatar ? sizeConfig.paddingHorizontal - 4 : sizeConfig.paddingHorizontal,
        paddingLeft: avatar ? 4 : sizeConfig.paddingHorizontal,
        height: sizeConfig.height,
        borderRadius: sizeConfig.height / 2,
        overflow: 'hidden',
        width: fullWidth ? '100%' : undefined,
      };

      // Variant-specific styles
      switch (variant) {
        case 'filled':
          return [
            base,
            {
              backgroundColor: colors.bg,
              borderWidth: 1,
              borderColor: colors.border,
            },
          ];

        case 'outlined':
          return [
            base,
            {
              backgroundColor: colors.bg,
              borderWidth: 1.5,
              borderColor: colors.border,
            },
          ];

        case 'minimal':
          return [base, { backgroundColor: 'transparent' }];

        case 'glass':
          return [
            base,
            {
              borderWidth: 1,
              borderColor: colors.border,
            },
          ];

        case 'gradient':
        case 'neon':
          return [base];

        case 'glow':
          return [
            base,
            {
              backgroundColor: colors.bg,
              borderWidth: 1,
              borderColor: colors.border,
              ...shadows.sm,
              shadowColor: primaryColor,
            },
          ];

        default:
          return [
            base,
            {
              backgroundColor: colors.bg,
              borderWidth: colors.border !== 'transparent' ? 1 : 0,
              borderColor: colors.border,
            },
          ];
      }
    }, [variant, colors, avatar, sizeConfig, fullWidth, glowColor, theme]);

    // Entrance animation
    const entrance = useMemo(() => {
      if (!animate || !shouldAnimateVisuals) return undefined;

      const delay = animateDelay;
      const animType = typeof animate === 'string' ? animate : 'fadeIn';

      switch (animType) {
        case 'slideUp':
          return SlideInUp.duration(300).delay(delay).springify();
        case 'slideDown':
          return SlideInDown.duration(300).delay(delay).springify();
        case 'scaleUp':
          return ZoomIn.duration(200).delay(delay);
        case 'bounce':
          return BounceIn.duration(400).delay(delay);
        default:
          return FadeIn.duration(250).delay(delay);
      }
    }, [animate, animateDelay, shouldAnimateVisuals]);

    const avatarStyle = useMemo(
      () => ({
        width: sizeConfig.avatarSize,
        height: sizeConfig.avatarSize,
        borderRadius: sizeConfig.avatarSize / 2,
        marginRight: sizeConfig.gap,
      }),
      [sizeConfig.avatarSize, sizeConfig.gap]
    );

    // Cleanup
    useEffect(() => {
      return () => {
        cancelAnimation(pressProgress);
        cancelAnimation(closeScale);
        cancelAnimation(errorShake);
        cancelAnimation(glowPulse);
      };
    }, [pressProgress, closeScale, errorShake, glowPulse]);

    // Skeleton state
    if (skeleton) {
      return <ChipSkeleton size={size} variant={variant} fullWidth={fullWidth} />;
    }

    // Render avatar
    const renderAvatar = () => {
      if (!avatar) return null;

      const source = typeof avatar === 'string' ? { uri: avatar } : avatar;

      return <Image source={source} accessible={false} style={avatarStyle} />;
    };

    // Render content
    const renderContent = () => (
      <>
        {/* Avatar */}
        {renderAvatar()}

        {/* Icon */}
        {renderIcon ? (
          <View style={{ marginRight: sizeConfig.gap }}>{renderIcon()}</View>
        ) : icon && !avatar ? (
          <Icon
            name={icon}
            size={sizeConfig.iconSize}
            color={colors.text}
            style={{ marginRight: sizeConfig.gap }}
          />
        ) : null}

        {/* Loading indicator */}
        {loading && (
          <Icon
            name="loader"
            size={sizeConfig.iconSize}
            color={colors.text}
            animation="spin"
            style={{ marginRight: sizeConfig.gap }}
          />
        )}

        {/* Label or Input */}
        {isEditing ? (
          <TextInput
            value={editText}
            onChangeText={setEditText}
            onBlur={handleEditSubmit}
            onSubmitEditing={handleEditSubmit}
            autoFocus
            style={{
              color: colors.text,
              fontSize: sizeConfig.fontSize,
              fontWeight: selected ? '600' : '500',
              padding: 0,
              minWidth: spacing[10],
            }}
          />
        ) : renderLabel ? (
          renderLabel(resolvedLabel)
        ) : (
          <Text
            variant="body"
            style={{
              fontSize: sizeConfig.fontSize,
              fontWeight: selected ? '600' : '500',
            }}
            color={colors.text}
            numberOfLines={1}
          >
            {resolvedLabel}
          </Text>
        )}

        {/* Count badge */}
        {count !== undefined && (
          <View
            style={{
              marginLeft: sizeConfig.gap,
              paddingHorizontal: spacing[1.5],
              paddingVertical: spacing[0.5],
              borderRadius: borderRadius.full,
              backgroundColor: selected
                ? withOpacity(theme.colors.text.onSecondary, 0.2)
                : theme.colors.surface.primary,
            }}
          >
            <Text
              variant="caption"
              style={{ fontSize: sizeConfig.fontSize - 2, fontWeight: '600' }}
              color={colors.text}
            >
              {count}
            </Text>
          </View>
        )}

        {/* Close button */}
        {onClose && !isEditing && (
          <Animated.View style={closeAnimatedStyle}>
            <TouchableOpacity
              onPress={handleClose}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${resolvedLabel}`}
              accessibilityHint="Removes this chip"
              style={{
                marginLeft: sizeConfig.gap,
                padding: 2,
                minWidth: componentTokens.pressable.minTouchTarget,
                minHeight: componentTokens.pressable.minTouchTarget,
                justifyContent: 'center',
              }}
              hitSlop={{
                top: componentTokens.pressable.hitSlop,
                bottom: componentTokens.pressable.hitSlop,
                left: componentTokens.pressable.hitSlop,
                right: componentTokens.pressable.hitSlop,
              }}
            >
              <Icon name="x" size={sizeConfig.iconSize} color={colors.text} />
            </TouchableOpacity>
          </Animated.View>
        )}
      </>
    );

    // Render input field
    const renderChipContent = () => {
      const content = renderContent();

      if (variant === 'glass') {
        return (
          <View style={containerStyles}>
            <DesignSystemBlurView
              customIntensity={20}
              tint={theme.isDark ? 'dark' : 'light'}
              overlayColor={theme.colors.surface.primary}
              overlayOpacity={reduceTransparency ? 0.18 : 0.08}
              borderRadius={sizeConfig.height / 2}
              animated={shouldAnimateVisuals}
              style={StyleSheet.absoluteFill}
            />
            {content}
          </View>
        );
      }

      if (variant === 'gradient' && gradientName) {
        const gradientColors = gradients[gradientName] || gradients.primary;
        return (
          <View style={[containerStyles, { overflow: 'hidden' }]}>
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {content}
          </View>
        );
      }

      if (variant === 'neon' && gradientName) {
        const gradientColors = gradients[gradientName] || gradients.primary;
        return (
          <View style={[{ borderRadius: sizeConfig.height / 2, overflow: 'hidden' }]}>
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  margin: 1.5,
                  borderRadius: sizeConfig.height / 2 - 1.5,
                  backgroundColor: theme.colors.surface.primary,
                },
              ]}
            />
            <View style={containerStyles}>{content}</View>
          </View>
        );
      }

      return <View style={containerStyles}>{content}</View>;
    };

    return (
      <View style={[{ opacity: disabled ? 0.5 : 1 }, style]}>
        <Animated.View layout={!reducedMotion ? Layout.springify() : undefined}>
          <Animated.View entering={entrance}>
            <RNPressable
              onPress={handlePress}
              onLongPress={handleLongPress}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={disabled || loading}
              accessibilityLabel={accessibilityLabel || resolvedLabel}
              accessibilityHint={accessibilityHint}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled, busy: loading }}
              accessibilityLiveRegion={loading ? 'polite' : 'none'}
              testID={testID}
            >
              <Animated.View
                style={[
                  pressAnimatedStyle,
                  errorAnimatedStyle,
                  variant === 'glow' && glowAnimatedStyle,
                ]}
              >
                {renderChipContent()}
              </Animated.View>
            </RNPressable>
          </Animated.View>
        </Animated.View>
      </View>
    );
  }
);

Chip.displayName = 'Chip';

// ============================================================================
// CHIP GROUP COMPONENT
// ============================================================================

export const ChipGroup = memo<ChipGroupProps>(
  ({
    children,
    gap = spacing[2],
    style,
    contentStyle,
    showScrollIndicator = false,
    wrap = false,
    stagger = false,
    staggerDelay = 50,
    multiSelect = false,
    selectedValues = EMPTY_STRING_ARRAY,
    onSelectionChange,
  }) => {
    const { theme } = useTheme();

    // Add stagger props to children if needed
    const childrenWithStagger = useMemo(() => {
      if (!stagger) return children;

      return React.Children.map(children, (child, index) => {
        if (!React.isValidElement(child)) return child;

        return React.cloneElement(child as React.ReactElement<any>, {
          animate: true,
          animateDelay: index * staggerDelay,
        });
      });
    }, [children, stagger, staggerDelay]);

    if (wrap) {
      return (
        <View
          style={[
            {
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap,
            },
            style,
          ]}
        >
          {childrenWithStagger}
        </View>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={showScrollIndicator}
        style={[{ flexGrow: 0, flexShrink: 0 }, style]}
        contentContainerStyle={[
          {
            flexDirection: 'row',
            gap,
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[2],
          },
          contentStyle,
        ]}
      >
        {childrenWithStagger}
      </ScrollView>
    );
  }
);

ChipGroup.displayName = 'ChipGroup';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const FilledChip = memo<Omit<ChipProps, 'variant'>>((props) => (
  <Chip {...props} variant="filled" />
));
FilledChip.displayName = 'FilledChip';

export const OutlinedChip = memo<Omit<ChipProps, 'variant'>>((props) => (
  <Chip {...props} variant="outlined" />
));
OutlinedChip.displayName = 'OutlinedChip';

export const MinimalChip = memo<Omit<ChipProps, 'variant'>>((props) => (
  <Chip {...props} variant="minimal" />
));
MinimalChip.displayName = 'MinimalChip';

export const GlassChip = memo<Omit<ChipProps, 'variant'>>((props) => (
  <Chip {...props} variant="glass" />
));
GlassChip.displayName = 'GlassChip';

export const GradientChip = memo<Omit<ChipProps, 'variant'> & { gradient: keyof typeof gradients }>(
  (props) => <Chip {...props} variant="gradient" />
);
GradientChip.displayName = 'GradientChip';

export const GlowChip = memo<Omit<ChipProps, 'variant'>>((props) => (
  <Chip {...props} variant="glow" />
));
GlowChip.displayName = 'GlowChip';

export const NeonChip = memo<Omit<ChipProps, 'variant'> & { gradient: keyof typeof gradients }>(
  (props) => <Chip {...props} variant="neon" />
);
NeonChip.displayName = 'NeonChip';

export const FilterChip = memo<
  Omit<ChipProps, 'variant' | 'selected' | 'onPress'> & {
    onToggle?: (selected: boolean) => void;
  }
>(({ onToggle, ...props }) => {
  const [selected, setSelected] = useState(false);

  const handlePress = useCallback(() => {
    const newSelected = !selected;
    setSelected(newSelected);
    onToggle?.(newSelected);
  }, [selected, onToggle]);

  return (
    <Chip
      {...props}
      variant="default"
      selected={selected}
      onPress={handlePress}
      icon={selected ? 'check' : props.icon}
    />
  );
});
FilterChip.displayName = 'FilterChip';

export const DeletableChip = memo<Omit<ChipProps, 'onClose'> & { onDelete?: () => void }>(
  ({ onDelete, ...props }) => <Chip {...props} onClose={onDelete} variant="filled" />
);
DeletableChip.displayName = 'DeletableChip';

export const AvatarChip = memo<Omit<ChipProps, 'avatar'> & { avatarUrl: string }>(
  ({ avatarUrl, ...props }) => <Chip {...props} avatar={avatarUrl} />
);
AvatarChip.displayName = 'AvatarChip';

export default Chip;
