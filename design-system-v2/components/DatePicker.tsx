/**
 * Design System V2 - DatePicker
 *
 * Premium date picker with advanced animations and visual effects.
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useState, useCallback, useMemo, useEffect, memo } from 'react';
import {
  ColorValue,
  View,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Pressable,
  ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  interpolate,
  Extrapolation,
  runOnJS,
  cancelAnimation,
  FadeIn,
  FadeInUp,
  FadeInDown,
  ZoomIn,
  BounceIn,
  SlideInLeft,
  SlideInRight,
  FadeOut,
  SlideOutDown,
  ZoomOut,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

// Tokens
import { spacing } from '../tokens';
import { borderRadius } from '../tokens';
import { shadows, coloredShadows, glassShadows } from '../tokens';
import { gradients, type GradientName } from '../tokens';
import { iconSize, iconGap } from '../tokens';
import { typography } from '../tokens';
import { enterTransitions, exitTransitions } from '../tokens';

// Theme
import { useTheme } from '../theme';

// Utils
import { withOpacity } from '../utils/colorUtils';
import { useResponsiveValue } from '../utils/responsive';
import type { ResponsiveValue } from '../utils/responsive';
import { getOverlayBackdropColor, overlayModalProps, overlayZIndex } from './overlayBehavior';

// Hooks
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// Localization
import {
  addDays,
  formatDate,
  getLocalDateOnly,
  normalizeDateOnlyString,
  parseDateInput,
  parseLocalDateString,
  useTranslation,
} from '../../localization';

// Components
import { Text } from './Text';
import { Icon } from './Icon';
import { Calendar } from './Calendar';

// ============================================================================
// TYPES
// ============================================================================

export type DatePickerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type DatePickerVariant =
  | 'default'
  | 'filled'
  | 'underlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';
export type AnimationType =
  | 'fadeIn'
  | 'slideUp'
  | 'slideDown'
  | 'scaleUp'
  | 'bounceIn'
  | 'slideInLeft'
  | 'slideInRight'
  | 'none';
export type ModalAnimationType = 'slideUp' | 'slideDown' | 'fade' | 'scale';
type DatePickerTransform = NonNullable<ViewStyle['transform']>;
export type HapticPattern = 'single' | 'double' | 'triple';

export interface DatePreset {
  label: string;
  value: Date;
  icon?: string;
}

export interface DatePickerProps {
  // Value
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  /**
   * Preferred API for date-only business values (YYYY-MM-DD).
   */
  valueDateOnly?: string | null;
  onChangeDateOnly?: (dateString: string | null) => void;
  /**
   * Legacy compatibility API. For DatePicker this is treated as a date-only string,
   * not as a UTC instant, because this component represents calendar dates only.
   */
  valueUTC?: string | null;
  onChangeUTC?: (dateString: string | null) => void;
  onBlur?: () => void;
  onFocus?: () => void;

  // Display
  placeholder?: string;
  label?: string;
  helperText?: string;

  // Constraints
  minDate?: Date;
  maxDate?: Date;

  // Format
  displayFormat?: 'short' | 'medium' | 'long' | 'full';
  formatFn?: (date: Date) => string;

  // Sizing & Layout
  size?: ResponsiveValue<DatePickerSize>;
  variant?: DatePickerVariant;
  fullWidth?: boolean;

  // Visual
  color?: string;
  gradient?: GradientName;
  glowColor?: string;

  // Effects
  glow?: boolean;
  blur?: number; // Glass blur intensity

  // Presets
  showPresets?: boolean;
  presets?: DatePreset[];

  // States
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;
  clearable?: boolean;

  // Interaction
  haptic?: boolean;
  hapticPattern?: HapticPattern;

  // Animation
  animate?: boolean | AnimationType;
  animateDelay?: number;
  modalAnimation?: ModalAnimationType;

  // Custom Rendering
  renderPreset?: (preset: DatePreset, isSelected: boolean) => React.ReactNode;
  renderValue?: (date: Date | null) => React.ReactNode;

  // Style overrides
  style?: ViewStyle;
  labelStyle?: TextStyle;
  inputStyle?: ViewStyle;
  modalStyle?: ViewStyle;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

interface SizeConfig {
  height: number;
  fontSize: number;
  iconSize: number;
  paddingX: number;
  borderRadius: number;
  labelSize: number;
  helperSize: number;
}

const SIZE_CONFIGS: Record<DatePickerSize, SizeConfig> = {
  xs: {
    height: 32,
    fontSize: typography.fontSize.xs,
    iconSize: iconSize.xs,
    paddingX: spacing[2],
    borderRadius: borderRadius.xs,
    labelSize: typography.fontSize.xs - 2,
    helperSize: typography.fontSize.xs - 2,
  },
  sm: {
    height: spacing[9],
    fontSize: typography.fontSize.sm,
    iconSize: iconSize.sm,
    paddingX: spacing[3],
    borderRadius: borderRadius.sm,
    labelSize: typography.fontSize.sm - 2,
    helperSize: typography.fontSize.sm - 2,
  },
  md: {
    height: spacing[11],
    fontSize: typography.fontSize.md,
    iconSize: iconSize.md,
    paddingX: spacing[4],
    borderRadius: borderRadius.md,
    labelSize: typography.fontSize.md - 2,
    helperSize: typography.fontSize.md - 2,
  },
  lg: {
    height: 52,
    fontSize: typography.fontSize.lg,
    iconSize: iconSize.lg,
    paddingX: spacing[5],
    borderRadius: borderRadius.lg,
    labelSize: typography.fontSize.lg - 2,
    helperSize: typography.fontSize.lg - 2,
  },
  xl: {
    height: 60,
    fontSize: typography.fontSize.xl,
    iconSize: iconSize.xl,
    paddingX: spacing[6],
    borderRadius: borderRadius.xl,
    labelSize: typography.fontSize.xl - 2,
    helperSize: typography.fontSize.xl - 2,
  },
};

const SPRING_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 10, stiffness: 400 };

const resolveDatePickerDate = (input: string | null | undefined): Date | null => {
  if (input === null || input === undefined || input === '') {
    return null;
  }

  const normalized = normalizeDateOnlyString(input);
  if (normalized) {
    return parseLocalDateString(normalized);
  }

  const parsed = parseDateInput(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const serializeDatePickerDate = (value: Date | null | undefined): string | null => {
  if (!value) {
    return null;
  }

  return getLocalDateOnly(value);
};

// ============================================================================
// COMPONENT
// ============================================================================

export const DatePicker = memo<DatePickerProps>(
  ({
    // Value
    value,
    onChange,
    valueDateOnly,
    onChangeDateOnly,
    valueUTC,
    onChangeUTC,
    onBlur,
    onFocus,

    // Display
    placeholder,
    label,
    helperText,

    // Constraints
    minDate,
    maxDate,

    // Format
    displayFormat = 'medium',
    formatFn,

    // Sizing & Layout
    size: sizeProp = 'md',
    variant = 'default',
    fullWidth = true,

    // Visual
    color,
    gradient: gradientProp,
    glowColor,

    // Effects
    glow = false,
    blur = 40,

    // Presets
    showPresets = false,
    presets,

    // States
    disabled = false,
    loading = false,
    skeleton = false,
    error,
    clearable = true,

    // Interaction
    haptic = true,
    hapticPattern = 'single',

    // Animation
    animate = false,
    animateDelay = 0,
    modalAnimation = 'slideUp',

    // Custom Rendering
    renderPreset,
    renderValue,

    // Style overrides
    style,
    labelStyle,
    inputStyle,
    modalStyle,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { impact } = useHaptic();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const { t } = useTranslation({ ns: 'common' });

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];

    // State
    const [isPickerVisible, setIsPickerVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    // Animation values
    const focusAnim = useSharedValue(0);
    const iconRotation = useSharedValue(0);
    const iconBounce = useSharedValue(1);
    const pressScale = useSharedValue(1);
    const errorShake = useSharedValue(0);
    const glowPulse = useSharedValue(0);
    const modalProgress = useSharedValue(0);

    // Resolve the actual value. DatePicker is date-only, so legacy UTC props are
    // normalized into local calendar dates instead of being treated as instants.
    const resolvedValue = useMemo<Date | null>(() => {
      if (valueDateOnly !== undefined) {
        return resolveDatePickerDate(valueDateOnly);
      }
      if (valueUTC !== undefined) {
        return resolveDatePickerDate(valueUTC);
      }
      return value ?? null;
    }, [valueDateOnly, valueUTC, value]);

    const [tempDate, setTempDate] = useState(resolvedValue || new Date());

    // Create localized default presets
    const defaultPresets = useMemo((): DatePreset[] => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return [
        { label: t('datePicker.today', 'Today'), value: today, icon: 'calendar' },
        { label: t('datePicker.tomorrow', 'Tomorrow'), value: addDays(today, 1), icon: 'sunrise' },
        {
          label: t('datePicker.nextWeek', 'Next Week'),
          value: addDays(today, 7),
          icon: 'chevron-right',
        },
        {
          label: t('datePicker.nextMonth', 'Next Month'),
          value: addDays(today, 30),
          icon: 'chevrons-right',
        },
      ];
    }, [t]);

    // Get presets - use custom presets or localized defaults
    const datePresets = presets || defaultPresets;

    // Get localized placeholder
    const localizedPlaceholder = placeholder || t('datePicker.selectDate', 'Select date');

    // Get theme colors
    const primaryColor = color || theme.colors.interactive.primary;
    const gradientColors: readonly [string, string, ...string[]] | null = gradientProp
      ? (() => {
          const source = gradients[gradientProp] || gradients.primary;
          return source.length >= 2
            ? ([
                source[0] ?? primaryColor,
                source[1] ?? source[0] ?? primaryColor,
                ...source.slice(2),
              ] as const)
            : null;
        })()
      : null;
    const resolvedGlowColor = glowColor || primaryColor;

    // Determine theme variant for native picker
    const isDarkMode =
      theme.colors.background.primary === '#000000' ||
      theme.colors.background.primary === '#0A0A0A' ||
      theme.colors.background.primary.toLowerCase().includes('0a0a') ||
      theme.colors.background.primary.toLowerCase().includes('1a1a') ||
      theme.colors.background.primary.toLowerCase().includes('121212');

    // ============================================================================
    // HAPTIC FEEDBACK
    // ============================================================================

    const triggerHaptic = useCallback(
      (pattern: HapticPattern = hapticPattern) => {
        if (!haptic || !shouldAnimateVisuals) return;

        switch (pattern) {
          case 'single':
            impact('medium');
            break;
          case 'double':
            impact('light');
            setTimeout(() => impact('medium'), 100);
            break;
          case 'triple':
            impact('light');
            setTimeout(() => impact('light'), 80);
            setTimeout(() => impact('medium'), 160);
            break;
        }
      },
      [haptic, hapticPattern, shouldAnimateVisuals, impact]
    );

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    useEffect(() => {
      if (glow && !disabled && !reducedMotion) {
        glowPulse.value = withSequence(
          withTiming(1, { duration: 1000 }),
          withTiming(0, { duration: 1000 })
        );
      }

      return () => {
        cancelAnimation(glowPulse);
      };
    }, [glow, disabled, reducedMotion, glowPulse]);

    useEffect(() => {
      if (error && typeof error === 'string' && !reducedMotion) {
        errorShake.value = withSequence(
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(0, { duration: 50 })
        );
      }
    }, [error, reducedMotion, errorShake]);

    // ============================================================================
    // CALLBACKS
    // ============================================================================

    const getDisplayValue = useCallback((): string => {
      if (!resolvedValue) return localizedPlaceholder;
      if (formatFn) return formatFn(resolvedValue);
      return formatDate(resolvedValue, displayFormat);
    }, [resolvedValue, localizedPlaceholder, formatFn, displayFormat]);

    const handleConfirm = useCallback(() => {
      setIsPickerVisible(false);
      setIsFocused(false);

      if (!reducedMotion) {
        focusAnim.value = withTiming(0, { duration: 200 });
        iconRotation.value = withSpring(0, SPRING_CONFIG);
        modalProgress.value = withTiming(0, { duration: 300 });
      }

      triggerHaptic('double');
      const nextDateOnly = serializeDatePickerDate(tempDate);
      onChange?.(tempDate);
      onChangeDateOnly?.(nextDateOnly);
      onChangeUTC?.(nextDateOnly);
      onBlur?.();
    }, [
      tempDate,
      onChange,
      onChangeDateOnly,
      onChangeUTC,
      onBlur,
      triggerHaptic,
      reducedMotion,
      focusAnim,
      iconRotation,
      modalProgress,
    ]);

    const handleCancel = useCallback(() => {
      setIsPickerVisible(false);
      setIsFocused(false);

      if (!reducedMotion) {
        focusAnim.value = withTiming(0, { duration: 200 });
        iconRotation.value = withSpring(0, SPRING_CONFIG);
        modalProgress.value = withTiming(0, { duration: 300 });
      }

      setTempDate(resolvedValue || new Date());
      onBlur?.();
    }, [resolvedValue, onBlur, reducedMotion, focusAnim, iconRotation, modalProgress]);

    const handleClear = useCallback(() => {
      triggerHaptic('single');

      if (!reducedMotion) {
        iconBounce.value = withSequence(
          withSpring(1.3, BOUNCE_CONFIG),
          withSpring(1, SPRING_CONFIG)
        );
      }

      onChange?.(null);
      onChangeDateOnly?.(null);
      onChangeUTC?.(null);
    }, [onChange, onChangeDateOnly, onChangeUTC, triggerHaptic, reducedMotion, iconBounce]);

    const handlePresetSelect = useCallback(
      (preset: DatePreset) => {
        triggerHaptic('double');
        setTempDate(preset.value);
        const nextDateOnly = serializeDatePickerDate(preset.value);
        onChange?.(preset.value);
        onChangeDateOnly?.(nextDateOnly);
        onChangeUTC?.(nextDateOnly);
        setIsPickerVisible(false);
        setIsFocused(false);

        if (!reducedMotion) {
          focusAnim.value = withTiming(0, { duration: 200 });
          iconRotation.value = withSpring(0, SPRING_CONFIG);
          modalProgress.value = withTiming(0, { duration: 300 });
        }
      },
      [
        onChange,
        onChangeDateOnly,
        onChangeUTC,
        triggerHaptic,
        reducedMotion,
        focusAnim,
        iconRotation,
        modalProgress,
      ]
    );

    const renderDatePresetItem = useCallback(
      ({ item: preset, index }: { item: DatePreset; index: number }) => {
        const isSelected = tempDate.toDateString() === preset.value.toDateString();

        if (renderPreset) {
          return (
            <TouchableOpacity
              onPress={() => handlePresetSelect(preset)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${preset.label}`}
            >
              {renderPreset(preset, isSelected)}
            </TouchableOpacity>
          );
        }

        return (
          <Animated.View entering={reducedMotion ? undefined : FadeIn.delay(index * 50)}>
            <TouchableOpacity
              onPress={() => handlePresetSelect(preset)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${preset.label}`}
              style={[
                styles.presetChip,
                {
                  backgroundColor: isSelected ? primaryColor : theme.colors.surface.secondary,
                  borderRadius: borderRadius.full,
                  borderWidth: isSelected ? 0 : 1,
                  borderColor: theme.colors.border.primary,
                },
              ]}
            >
              {preset.icon && (
                <Icon
                  name={preset.icon as any}
                  size={iconSize.sm}
                  color={isSelected ? theme.colors.text.onSecondary : theme.colors.text.primary}
                  style={{ marginRight: spacing[1] }}
                />
              )}
              <Text
                variant="caption"
                color={isSelected ? theme.colors.text.onSecondary : theme.colors.text.primary}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        );
      },
      [handlePresetSelect, primaryColor, reducedMotion, renderPreset, tempDate, theme]
    );

    const showPicker = useCallback(() => {
      if (disabled || loading || skeleton) return;

      setIsFocused(true);
      triggerHaptic('single');
      onFocus?.();

      if (!reducedMotion) {
        focusAnim.value = withTiming(1, { duration: 200 });
        iconRotation.value = withSpring(15, SPRING_CONFIG);
        iconBounce.value = withSequence(
          withSpring(1.2, BOUNCE_CONFIG),
          withSpring(1, SPRING_CONFIG)
        );
        modalProgress.value = withTiming(1, { duration: 300 });
      }

      setTempDate(resolvedValue || new Date());
      setIsPickerVisible(true);
    }, [
      disabled,
      loading,
      skeleton,
      resolvedValue,
      triggerHaptic,
      onFocus,
      reducedMotion,
      focusAnim,
      iconRotation,
      iconBounce,
      modalProgress,
    ]);

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const animatedIconStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [
          { rotate: `${iconRotation.value}deg` },
          { scale: iconBounce.value },
        ] as DatePickerTransform,
      };
    }, []);

    const animatedBorderStyle = useAnimatedStyle(() => {
      return {
        opacity: focusAnim.value,
      };
    }, []);

    const animatedPressStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [
          { scale: pressScale.value },
          { translateX: errorShake.value },
        ] as DatePickerTransform,
      };
    }, []);

    const animatedGlowStyle = useAnimatedStyle(() => {
      return {
        opacity: interpolate(glowPulse.value, [0, 1], [0.5, 1], Extrapolation.CLAMP),
      };
    }, []);

    const animatedModalStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateY = interpolate(
        modalProgress.value,
        [0, 1],
        modalAnimation === 'slideDown' ? [-300, 0] : [300, 0],
        Extrapolation.CLAMP
      );

      return {
        transform: [
          {
            translateY:
              modalAnimation === 'slideUp' || modalAnimation === 'slideDown' ? translateY : 0,
          },
          {
            scale:
              modalAnimation === 'scale'
                ? interpolate(modalProgress.value, [0, 1], [0.8, 1], Extrapolation.CLAMP)
                : 1,
          },
        ] as DatePickerTransform,
        opacity: modalAnimation === 'fade' ? modalProgress.value : 1,
      };
    }, [modalAnimation]);

    // ============================================================================
    // COMPUTED STYLES
    // ============================================================================

    const hasError = Boolean(error);
    const displayValue = getDisplayValue();

    const containerStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        height: sizeConfig.height,
        borderRadius: sizeConfig.borderRadius,
        paddingHorizontal: sizeConfig.paddingX,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      };

      if (fullWidth) {
        base.width = '100%';
      }

      switch (variant) {
        case 'filled':
          base.backgroundColor = theme.colors.surface.secondary;
          base.borderWidth = 0;
          break;

        case 'underlined':
          base.backgroundColor = 'transparent';
          base.borderRadius = 0;
          base.borderBottomWidth = 2;
          base.borderBottomColor = hasError
            ? theme.colors.semantic.error
            : isFocused
              ? primaryColor
              : theme.colors.border.primary;
          break;

        case 'minimal':
          base.backgroundColor = 'transparent';
          base.borderWidth = 0;
          break;

        case 'glass':
          base.backgroundColor = 'transparent';
          base.overflow = 'hidden';
          base.borderWidth = 1;
          base.borderColor = withOpacity(theme.colors.border.primary, 0.2);
          Object.assign(base, glassShadows.card);
          break;

        case 'gradient':
          base.backgroundColor = 'transparent';
          base.overflow = 'hidden';
          base.borderWidth = 0;
          break;

        case 'glow':
          base.backgroundColor = theme.colors.surface.primary;
          base.borderWidth = 1;
          base.borderColor = withOpacity(resolvedGlowColor, 0.3);
          Object.assign(
            base,
            coloredShadows[resolvedGlowColor as keyof typeof coloredShadows]?.md || shadows.md
          );
          break;

        case 'neon':
          base.backgroundColor = 'transparent';
          base.overflow = 'hidden';
          base.borderWidth = 0;
          break;

        case 'default':
        default:
          base.backgroundColor = theme.colors.surface.primary;
          base.borderWidth = 1;
          base.borderColor = hasError ? theme.colors.semantic.error : theme.colors.border.primary;
          break;
      }

      if (disabled) {
        base.opacity = 0.5;
      }

      return base;
    }, [
      variant,
      sizeConfig,
      theme,
      hasError,
      isFocused,
      disabled,
      primaryColor,
      resolvedGlowColor,
      fullWidth,
    ]);

    // ============================================================================
    // ENTRANCE ANIMATION
    // ============================================================================

    const getEntranceAnimation = useMemo(() => {
      if (!animate || reducedMotion) return undefined;

      const animType = animate === true ? 'fadeIn' : animate;

      const baseDelay = animateDelay;

      switch (animType) {
        case 'fadeIn':
          return FadeIn.duration(enterTransitions.fadeIn.duration).delay(baseDelay);
        case 'slideUp':
          return FadeInUp.duration(enterTransitions.slideUp.duration).delay(baseDelay).springify();
        case 'slideDown':
          return FadeInDown.duration(enterTransitions.slideDown.duration)
            .delay(baseDelay)
            .springify();
        case 'scaleUp':
          return ZoomIn.duration(enterTransitions.scaleUp.duration).delay(baseDelay);
        case 'bounceIn':
          return BounceIn.duration(enterTransitions.pop.duration).delay(baseDelay);
        case 'slideInLeft':
          return SlideInLeft.duration(enterTransitions.slideLeft.duration)
            .delay(baseDelay)
            .springify();
        case 'slideInRight':
          return SlideInRight.duration(enterTransitions.slideRight.duration)
            .delay(baseDelay)
            .springify();
        default:
          return undefined;
      }
    }, [animate, animateDelay, reducedMotion]);

    // ============================================================================
    // RENDER
    // ============================================================================

    if (skeleton) {
      return (
        <Animated.View entering={getEntranceAnimation} style={[styles.wrapper, style]}>
          {label && <View style={[styles.skeletonLabel, { height: sizeConfig.labelSize }]} />}
          <View style={[containerStyle, styles.skeletonInput, inputStyle]} />
        </Animated.View>
      );
    }

    if (loading) {
      return (
        <Animated.View entering={getEntranceAnimation} style={[styles.wrapper, style]}>
          {label && (
            <Text
              variant="caption"
              color={theme.colors.text.secondary}
              style={[styles.label, labelStyle]}
            >
              {label}
            </Text>
          )}
          <View style={[containerStyle, inputStyle, { opacity: 0.6 }]}>
            <Text variant="body" color={theme.colors.text.tertiary}>
              {t('common.loading', 'Loading...')}
            </Text>
            <Icon name="loader" size={sizeConfig.iconSize} color={theme.colors.text.tertiary} />
          </View>
        </Animated.View>
      );
    }

    return (
      <Animated.View entering={getEntranceAnimation} style={[styles.wrapper, style]}>
        {/* Label */}
        {label && (
          <Text
            variant="caption"
            color={hasError ? theme.colors.semantic.error : theme.colors.text.primary}
            style={[styles.label, labelStyle]}
          >
            {label}
          </Text>
        )}

        {/* Input Container */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || label || 'Select date'}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ disabled: disabled || loading }}
          onPress={showPicker}
          onPressIn={() => {
            if (!reducedMotion) {
              pressScale.value = withSpring(0.98, SPRING_CONFIG);
            }
          }}
          onPressOut={() => {
            if (!reducedMotion) {
              pressScale.value = withSpring(1, SPRING_CONFIG);
            }
          }}
          disabled={disabled || loading || skeleton}
          testID={testID}
        >
          <Animated.View style={animatedPressStyle}>
            <View style={[containerStyle, inputStyle]}>
              {/* Glass Background */}
              {variant === 'glass' && !reduceTransparency && (
                <BlurView
                  intensity={blur}
                  tint={isDarkMode ? 'dark' : 'light'}
                  style={StyleSheet.absoluteFill}
                />
              )}

              {/* Gradient Background */}
              {variant === 'gradient' && gradientColors && (
                <LinearGradient
                  colors={gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              )}

              {/* Neon Border */}
              {variant === 'neon' && gradientColors && (
                <>
                  <LinearGradient
                    colors={gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: 2,
                      right: 2,
                      bottom: 2,
                      backgroundColor: theme.colors.surface.primary,
                      borderRadius: sizeConfig.borderRadius - 2,
                    }}
                  />
                </>
              )}

              {/* Glow Effect */}
              {variant === 'glow' && glow && (
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      borderRadius: sizeConfig.borderRadius,
                      backgroundColor: withOpacity(resolvedGlowColor, 0.05),
                    },
                    animatedGlowStyle,
                  ]}
                />
              )}

              {/* Gradient Border (when focused) */}
              {gradientColors &&
                isFocused &&
                variant !== 'underlined' &&
                variant !== 'gradient' &&
                variant !== 'neon' && (
                  <Animated.View
                    style={[
                      StyleSheet.absoluteFill,
                      { borderRadius: sizeConfig.borderRadius },
                      animatedBorderStyle,
                    ]}
                  >
                    <LinearGradient
                      colors={gradientColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        StyleSheet.absoluteFill,
                        { borderRadius: sizeConfig.borderRadius, padding: 2 },
                      ]}
                    >
                      <View
                        style={{
                          flex: 1,
                          backgroundColor: theme.colors.surface.primary,
                          borderRadius: sizeConfig.borderRadius - 2,
                        }}
                      />
                    </LinearGradient>
                  </Animated.View>
                )}

              {/* Value Text */}
              {renderValue ? (
                renderValue(resolvedValue)
              ) : (
                <Text
                  variant="body"
                  color={
                    variant === 'gradient'
                      ? theme.colors.text.onSecondary
                      : resolvedValue
                        ? theme.colors.text.primary
                        : theme.colors.text.tertiary
                  }
                  style={{ flex: 1 }}
                >
                  {displayValue}
                </Text>
              )}

              {/* Actions */}
              <View style={styles.actions}>
                {clearable && resolvedValue && !disabled && !loading && (
                  <TouchableOpacity
                    onPress={handleClear}
                    style={{ marginRight: iconGap.default }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel="Clear date"
                  >
                    <Icon
                      name="x-circle"
                      size={sizeConfig.iconSize - 2}
                      color={
                        variant === 'gradient'
                          ? withOpacity(theme.colors.text.onSecondary, 0.7)
                          : theme.colors.text.tertiary
                      }
                    />
                  </TouchableOpacity>
                )}

                <Animated.View style={animatedIconStyle}>
                  <Icon
                    name="calendar"
                    size={sizeConfig.iconSize}
                    color={
                      variant === 'gradient'
                        ? theme.colors.text.onSecondary
                        : isFocused
                          ? primaryColor
                          : theme.colors.text.secondary
                    }
                  />
                </Animated.View>
              </View>
            </View>
          </Animated.View>
        </Pressable>

        {/* Helper/Error Text */}
        {(helperText || (hasError && typeof error === 'string')) && (
          <Text
            variant="caption"
            color={hasError ? theme.colors.semantic.error : theme.colors.text.secondary}
            style={styles.helperText}
            accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
          >
            {hasError && typeof error === 'string' ? error : helperText}
          </Text>
        )}

        {/* Token-colored modal picker */}
        {isPickerVisible && (
          <Modal
            {...overlayModalProps}
            visible={isPickerVisible}
            animationType="none"
            onRequestClose={handleCancel}
          >
            <TouchableOpacity
              style={[
                styles.modalOverlay,
                {
                  backgroundColor: getOverlayBackdropColor(theme.colors.background.overlay),
                  zIndex: overlayZIndex.backdrop,
                },
              ]}
              activeOpacity={1}
              onPress={handleCancel}
              accessibilityRole="button"
              accessibilityLabel="Cancel date picker"
            />

            <Animated.View
              style={[
                styles.modalContent,
                {
                  backgroundColor: theme.colors.surface.primary,
                  borderTopLeftRadius: borderRadius.xl,
                  borderTopRightRadius: borderRadius.xl,
                  paddingBottom: spacing[8],
                  zIndex: overlayZIndex.surface,
                  elevation: overlayZIndex.surface,
                },
                modalStyle,
                animatedModalStyle,
              ]}
              accessibilityViewIsModal
            >
              {/* Header */}
              <View
                style={[
                  styles.modalHeader,
                  {
                    padding: spacing[4],
                    borderBottomWidth: 1,
                    borderBottomColor: theme.colors.border.primary,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={handleCancel}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel date selection"
                >
                  <Text variant="body" color={theme.colors.text.secondary}>
                    {t('common.cancel', 'Cancel')}
                  </Text>
                </TouchableOpacity>

                <Text variant="headingSm" color={theme.colors.text.primary}>
                  {label || t('datePicker.selectDate', 'Select Date')}
                </Text>

                <TouchableOpacity
                  onPress={handleConfirm}
                  accessibilityRole="button"
                  accessibilityLabel="Confirm date selection"
                >
                  <Text variant="body" weight="semibold" color={primaryColor}>
                    {t('common.done', 'Done')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Quick Presets */}
              {showPresets && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.presetsContainer}
                  keyboardShouldPersistTaps="handled"
                >
                  {datePresets.map((preset, index) => (
                    <React.Fragment key={`${preset.label}-${preset.value.toISOString()}`}>
                      {renderDatePresetItem({ item: preset, index })}
                    </React.Fragment>
                  ))}
                </ScrollView>
              )}

              <View style={styles.calendarPickerSurface}>
                <Calendar
                  selectedDate={tempDate}
                  initialDate={tempDate}
                  selectionMode="single"
                  onDateSelect={setTempDate}
                  minDate={minDate}
                  maxDate={maxDate}
                  showTodayButton={false}
                  showClearButton={false}
                  showPresets={false}
                />
              </View>
            </Animated.View>
          </Modal>
        )}
      </Animated.View>
    );
  }
);

DatePicker.displayName = 'DatePicker';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing[4],
  },
  label: {
    marginBottom: spacing[2],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  helperText: {
    marginTop: spacing[1],
  },
  modalOverlay: {
    flex: 1,
  },
  modalContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetsContainer: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[2],
  },
  presetChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
  },
  calendarPickerSurface: {
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[3],
  },
  skeletonLabel: {
    backgroundColor: '#E0E0E0',
    borderRadius: borderRadius.xs,
    marginBottom: spacing[2],
    width: '30%',
  },
  skeletonInput: {
    backgroundColor: '#E0E0E0',
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * DatePicker with quick presets shown
 */
export const PresetDatePicker = memo<Omit<DatePickerProps, 'showPresets'>>((props) => (
  <DatePicker showPresets {...props} />
));
PresetDatePicker.displayName = 'PresetDatePicker';

/**
 * Filled style DatePicker
 */
export const FilledDatePicker = memo<Omit<DatePickerProps, 'variant'>>((props) => (
  <DatePicker variant="filled" {...props} />
));
FilledDatePicker.displayName = 'FilledDatePicker';

/**
 * Underlined style DatePicker
 */
export const UnderlinedDatePicker = memo<Omit<DatePickerProps, 'variant'>>((props) => (
  <DatePicker variant="underlined" {...props} />
));
UnderlinedDatePicker.displayName = 'UnderlinedDatePicker';

/**
 * Minimal style DatePicker
 */
export const MinimalDatePicker = memo<Omit<DatePickerProps, 'variant'>>((props) => (
  <DatePicker variant="minimal" {...props} />
));
MinimalDatePicker.displayName = 'MinimalDatePicker';

/**
 * Glass style DatePicker
 */
export const GlassDatePicker = memo<Omit<DatePickerProps, 'variant'>>((props) => (
  <DatePicker variant="glass" {...props} />
));
GlassDatePicker.displayName = 'GlassDatePicker';

/**
 * Gradient DatePicker with glow
 */
export const GradientDatePicker = memo<
  Omit<DatePickerProps, 'variant' | 'gradient'> & {
    gradient?: GradientName;
  }
>(({ gradient = 'primary', ...props }) => (
  <DatePicker variant="gradient" gradient={gradient} {...props} />
));
GradientDatePicker.displayName = 'GradientDatePicker';

/**
 * Glow DatePicker
 */
export const GlowDatePicker = memo<Omit<DatePickerProps, 'variant' | 'glow'>>((props) => (
  <DatePicker variant="glow" glow {...props} />
));
GlowDatePicker.displayName = 'GlowDatePicker';

/**
 * Neon border DatePicker
 */
export const NeonDatePicker = memo<
  Omit<DatePickerProps, 'variant'> & {
    gradient?: GradientName;
  }
>(({ gradient = 'primary', ...props }) => (
  <DatePicker variant="neon" gradient={gradient} {...props} />
));
NeonDatePicker.displayName = 'NeonDatePicker';

/**
 * Compact DatePicker (xs size)
 */
export const CompactDatePicker = memo<Omit<DatePickerProps, 'size'>>((props) => (
  <DatePicker size="xs" {...props} />
));
CompactDatePicker.displayName = 'CompactDatePicker';

/**
 * Large DatePicker (xl size)
 */
export const LargeDatePicker = memo<Omit<DatePickerProps, 'size'>>((props) => (
  <DatePicker size="xl" {...props} />
));
LargeDatePicker.displayName = 'LargeDatePicker';

/**
 * DatePicker with animated entrance
 */
export const AnimatedDatePicker = memo<Omit<DatePickerProps, 'animate'>>((props) => (
  <DatePicker animate="slideUp" {...props} />
));
AnimatedDatePicker.displayName = 'AnimatedDatePicker';

// ============================================================================
// EXPORTS
// ============================================================================

export default DatePicker;
