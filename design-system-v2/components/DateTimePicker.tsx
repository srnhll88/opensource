/**
 * Design System V2 - DateTimePicker
 *
 * Premium combined date and time picker with sequential selection.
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
  Platform,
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
  formatDate,
  formatDateTime,
  fromUTCString,
  getDeviceLocale,
  toUTCString,
  useTranslation,
} from '../../localization';

// Components
import { Text } from './Text';
import { Icon } from './Icon';
import { Calendar } from './Calendar';

// ============================================================================
// TYPES
// ============================================================================

export type DateTimePickerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type DateTimePickerVariant =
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
type DateTimePickerTransform = NonNullable<ViewStyle['transform']>;
export type HapticPattern = 'single' | 'double' | 'triple';
export type PickerStep = 'date' | 'time';

export interface DateTimePickerProps {
  // Value
  value?: Date | null;
  onChange?: (datetime: Date | null) => void;
  valueUTC?: string | null;
  onChangeUTC?: (utcString: string | null) => void;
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
  dateFormat?: 'short' | 'medium' | 'long' | 'full';
  timeFormat?: 'short' | 'medium';
  formatFn?: (datetime: Date) => string;
  is24Hour?: boolean;
  minuteInterval?: 1 | 5 | 10 | 15 | 30;

  // Sizing & Layout
  size?: ResponsiveValue<DateTimePickerSize>;
  variant?: DateTimePickerVariant;
  fullWidth?: boolean;

  // Visual
  color?: string;
  gradient?: GradientName;
  glowColor?: string;

  // Effects
  glow?: boolean;
  blur?: number; // Glass blur intensity

  // States
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;
  required?: boolean;
  clearable?: boolean;

  // Interaction
  haptic?: boolean;
  hapticPattern?: HapticPattern;

  // Animation
  animate?: boolean | AnimationType;
  animateDelay?: number;
  modalAnimation?: ModalAnimationType;

  // Custom Rendering
  renderValue?: (datetime: Date | null) => React.ReactNode;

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

const SIZE_CONFIGS: Record<DateTimePickerSize, SizeConfig> = {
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

// ============================================================================
// COMPONENT
// ============================================================================

export const DateTimePicker = memo<DateTimePickerProps>(
  ({
    // Value
    value,
    onChange,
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
    dateFormat = 'medium',
    timeFormat = 'short',
    formatFn,
    is24Hour,
    minuteInterval = 1,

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

    // States
    disabled = false,
    loading = false,
    skeleton = false,
    error,
    required = false,
    clearable = true,

    // Interaction
    haptic = true,
    hapticPattern = 'single',

    // Animation
    animate = false,
    animateDelay = 0,
    modalAnimation = 'slideUp',

    // Custom Rendering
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

    // Get device locale for native picker
    const deviceLocale = useMemo(() => getDeviceLocale(), []);

    // Determine if 24 hour format should be used
    const use24Hour = useMemo(() => {
      if (is24Hour !== undefined) return is24Hour;
      const locale12h = ['en-US', 'en-AU', 'en-GB'];
      return !locale12h.some((l) => deviceLocale.startsWith(l));
    }, [is24Hour, deviceLocale]);

    // State
    const [isPickerVisible, setIsPickerVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [pickerStep, setPickerStep] = useState<PickerStep>('date');

    // Animation values
    const focusAnim = useSharedValue(0);
    const iconRotation = useSharedValue(0);
    const iconBounce = useSharedValue(1);
    const pressScale = useSharedValue(1);
    const errorShake = useSharedValue(0);
    const glowPulse = useSharedValue(0);
    const modalProgress = useSharedValue(0);
    const stepProgress = useSharedValue(0);

    // Resolve the actual value - UTC string takes precedence
    const resolvedValue = useMemo<Date | null>(() => {
      if (valueUTC !== undefined) {
        return fromUTCString(valueUTC) ?? null;
      }
      return value ?? null;
    }, [valueUTC, value]);

    const [tempDateTime, setTempDateTime] = useState(resolvedValue || new Date());

    // Update tempDateTime when modal opens
    useEffect(() => {
      if (isPickerVisible) {
        setTempDateTime(resolvedValue || new Date());
      }
    }, [isPickerVisible, resolvedValue]);

    // Get localized placeholder
    const localizedPlaceholder =
      placeholder || t('dateTimePicker.selectDateTime', 'Select date and time');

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

    // Animate step indicator
    useEffect(() => {
      if (!reducedMotion) {
        stepProgress.value = withSpring(pickerStep === 'date' ? 0 : 1, SPRING_CONFIG);
      }
    }, [pickerStep, reducedMotion, stepProgress]);

    // ============================================================================
    // CALLBACKS
    // ============================================================================

    const getDisplayValue = useCallback((): string => {
      if (!resolvedValue) return localizedPlaceholder;
      if (formatFn) return formatFn(resolvedValue);
      return formatDateTime(resolvedValue, dateFormat, timeFormat);
    }, [resolvedValue, localizedPlaceholder, formatFn, dateFormat, timeFormat]);

    const hourOptions = useMemo(
      () =>
        Array.from({ length: use24Hour ? 24 : 12 }, (_, index) => (use24Hour ? index : index + 1)),
      [use24Hour]
    );

    const minuteOptions = useMemo(
      () =>
        Array.from(
          { length: Math.ceil(60 / minuteInterval) },
          (_, index) => index * minuteInterval
        ).filter((minute) => minute < 60),
      [minuteInterval]
    );

    const handleCalendarDateSelect = useCallback((date: Date) => {
      setTempDateTime((current) => {
        const next = new Date(date);
        next.setHours(current.getHours(), current.getMinutes(), 0, 0);
        return next;
      });
    }, []);

    const handleHourSelect = useCallback(
      (hour: number) => {
        setTempDateTime((current) => {
          const next = new Date(current);
          const currentHour = current.getHours();
          const resolvedHour = use24Hour
            ? hour
            : hour === 12
              ? currentHour >= 12
                ? 12
                : 0
              : currentHour >= 12
                ? hour + 12
                : hour;
          next.setHours(resolvedHour);
          return next;
        });
      },
      [use24Hour]
    );

    const handleMinuteSelect = useCallback((minute: number) => {
      setTempDateTime((current) => {
        const next = new Date(current);
        next.setMinutes(minute);
        return next;
      });
    }, []);

    const toggleMeridiem = useCallback(() => {
      setTempDateTime((current) => {
        const next = new Date(current);
        const hour = current.getHours();
        next.setHours(hour >= 12 ? hour - 12 : hour + 12);
        return next;
      });
    }, []);

    // Handle iOS confirm
    const handleConfirm = useCallback(() => {
      if (pickerStep === 'date') {
        triggerHaptic('single');
        setPickerStep('time');
      } else {
        setIsPickerVisible(false);
        setIsFocused(false);
        setPickerStep('date');

        if (!reducedMotion) {
          focusAnim.value = withTiming(0, { duration: 200 });
          iconRotation.value = withSpring(0, SPRING_CONFIG);
          modalProgress.value = withTiming(0, { duration: 300 });
        }

        triggerHaptic('triple');
        onChange?.(tempDateTime);
        onChangeUTC?.(toUTCString(tempDateTime));
        onBlur?.();
      }
    }, [
      pickerStep,
      tempDateTime,
      onChange,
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
      setPickerStep('date');

      if (!reducedMotion) {
        focusAnim.value = withTiming(0, { duration: 200 });
        iconRotation.value = withSpring(0, SPRING_CONFIG);
        modalProgress.value = withTiming(0, { duration: 300 });
      }

      setTempDateTime(resolvedValue || new Date());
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
      onChangeUTC?.(null);
    }, [onChange, onChangeUTC, triggerHaptic, reducedMotion, iconBounce]);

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

      setTempDateTime(resolvedValue || new Date());
      setPickerStep('date');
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
        ] as DateTimePickerTransform,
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
        ] as DateTimePickerTransform,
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
        ] as DateTimePickerTransform,
        opacity: modalAnimation === 'fade' ? modalProgress.value : 1,
      };
    }, [modalAnimation]);

    const animatedStepStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [
          {
            translateX: interpolate(stepProgress.value, [0, 1], [0, 16], Extrapolation.CLAMP),
          },
        ] as DateTimePickerTransform,
      };
    }, []);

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
              {required && <Text color={theme.colors.semantic.error}> *</Text>}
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
            {required && <Text color={theme.colors.semantic.error}> *</Text>}
          </Text>
        )}

        {/* Input Container */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || label || 'Select date and time'}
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
                    accessibilityLabel="Clear date and time"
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
              accessibilityLabel="Cancel date and time picker"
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
                  accessibilityLabel="Cancel date and time selection"
                >
                  <Text variant="body" color={theme.colors.text.secondary}>
                    {t('common.cancel', 'Cancel')}
                  </Text>
                </TouchableOpacity>

                <Text variant="headingSm" color={theme.colors.text.primary}>
                  {pickerStep === 'date'
                    ? t('dateTimePicker.selectDate', 'Select Date')
                    : t('dateTimePicker.selectTime', 'Select Time')}
                </Text>

                <TouchableOpacity
                  onPress={handleConfirm}
                  accessibilityRole="button"
                  accessibilityLabel={
                    pickerStep === 'date'
                      ? 'Continue to time selection'
                      : 'Confirm date and time selection'
                  }
                >
                  <Text variant="body" weight="semibold" color={primaryColor}>
                    {pickerStep === 'date' ? t('common.next', 'Next') : t('common.done', 'Done')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Step Indicator */}
              <View style={[styles.stepIndicator, { padding: spacing[3] }]}>
                <View style={styles.stepTrack}>
                  <Animated.View
                    style={[
                      styles.stepProgress,
                      { backgroundColor: primaryColor },
                      animatedStepStyle,
                    ]}
                  />
                </View>
                <View style={styles.stepLabels}>
                  <Text
                    variant="caption"
                    color={pickerStep === 'date' ? primaryColor : theme.colors.text.secondary}
                  >
                    {t('dateTimePicker.date', 'Date')}
                  </Text>
                  <Text
                    variant="caption"
                    color={pickerStep === 'time' ? primaryColor : theme.colors.text.secondary}
                  >
                    {t('dateTimePicker.time', 'Time')}
                  </Text>
                </View>
              </View>

              {pickerStep === 'date' ? (
                <View style={styles.calendarPickerSurface}>
                  <Calendar
                    selectedDate={tempDateTime}
                    initialDate={tempDateTime}
                    selectionMode="single"
                    onDateSelect={handleCalendarDateSelect}
                    minDate={minDate}
                    maxDate={maxDate}
                    showTodayButton={false}
                    showClearButton={false}
                    showPresets={false}
                  />
                </View>
              ) : (
                <ScrollView
                  style={styles.timePickerScroll}
                  contentContainerStyle={styles.timePickerSurface}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.timePickerHeader}>
                    <Text variant="h3" color={theme.colors.text.primary}>
                      {formatDateTime(tempDateTime, dateFormat, timeFormat)}
                    </Text>
                    {!use24Hour && (
                      <TouchableOpacity
                        onPress={toggleMeridiem}
                        accessibilityRole="button"
                        accessibilityLabel="Toggle AM PM"
                        style={[
                          styles.timeChip,
                          {
                            backgroundColor: withOpacity(primaryColor, 0.16),
                            borderColor: withOpacity(primaryColor, 0.34),
                          },
                        ]}
                      >
                        <Text variant="bodySmall" weight="semibold" color={primaryColor}>
                          {tempDateTime.getHours() >= 12 ? 'PM' : 'AM'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text variant="caption" color={theme.colors.text.secondary}>
                    Hour
                  </Text>
                  <View style={styles.timeOptionGrid}>
                    {hourOptions.map((hour) => {
                      const normalizedHour = use24Hour
                        ? tempDateTime.getHours()
                        : tempDateTime.getHours() % 12 || 12;
                      const selected = normalizedHour === hour;
                      return (
                        <TouchableOpacity
                          key={`hour-${hour}`}
                          onPress={() => handleHourSelect(hour)}
                          accessibilityRole="button"
                          accessibilityLabel={`Select hour ${hour}`}
                          style={[
                            styles.timeOption,
                            {
                              backgroundColor: selected
                                ? primaryColor
                                : theme.colors.surface.secondary,
                              borderColor: selected ? primaryColor : theme.colors.border.primary,
                            },
                          ]}
                        >
                          <Text
                            color={
                              selected ? theme.colors.text.onSecondary : theme.colors.text.primary
                            }
                            variant="caption"
                            weight="semibold"
                          >
                            {String(hour).padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <Text variant="caption" color={theme.colors.text.secondary}>
                    Minute
                  </Text>
                  <View style={styles.timeOptionGrid}>
                    {minuteOptions.map((minute) => {
                      const selected = tempDateTime.getMinutes() === minute;
                      return (
                        <TouchableOpacity
                          key={`minute-${minute}`}
                          onPress={() => handleMinuteSelect(minute)}
                          accessibilityRole="button"
                          accessibilityLabel={`Select minute ${minute}`}
                          style={[
                            styles.timeOption,
                            {
                              backgroundColor: selected
                                ? primaryColor
                                : theme.colors.surface.secondary,
                              borderColor: selected ? primaryColor : theme.colors.border.primary,
                            },
                          ]}
                        >
                          <Text
                            color={
                              selected ? theme.colors.text.onSecondary : theme.colors.text.primary
                            }
                            variant="caption"
                            weight="semibold"
                          >
                            {String(minute).padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              )}
            </Animated.View>
          </Modal>
        )}
      </Animated.View>
    );
  }
);

DateTimePicker.displayName = 'DateTimePicker';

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
  stepIndicator: {
    paddingHorizontal: spacing[6],
  },
  stepTrack: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginBottom: spacing[2],
  },
  stepProgress: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    borderRadius: borderRadius.full,
  },
  stepLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calendarPickerSurface: {
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[3],
  },
  timePickerScroll: {
    maxHeight: spacing[96],
  },
  timePickerSurface: {
    padding: spacing[4],
    gap: spacing[3],
  },
  timePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  timeOptionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  timeOption: {
    minWidth: spacing[12],
    minHeight: spacing[10],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[2],
  },
  timeChip: {
    borderRadius: borderRadius.full,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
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
 * Filled style DateTimePicker
 */
export const FilledDateTimePicker = memo<Omit<DateTimePickerProps, 'variant'>>((props) => (
  <DateTimePicker variant="filled" {...props} />
));
FilledDateTimePicker.displayName = 'FilledDateTimePicker';

/**
 * Underlined style DateTimePicker
 */
export const UnderlinedDateTimePicker = memo<Omit<DateTimePickerProps, 'variant'>>((props) => (
  <DateTimePicker variant="underlined" {...props} />
));
UnderlinedDateTimePicker.displayName = 'UnderlinedDateTimePicker';

/**
 * Minimal style DateTimePicker
 */
export const MinimalDateTimePicker = memo<Omit<DateTimePickerProps, 'variant'>>((props) => (
  <DateTimePicker variant="minimal" {...props} />
));
MinimalDateTimePicker.displayName = 'MinimalDateTimePicker';

/**
 * Glass style DateTimePicker
 */
export const GlassDateTimePicker = memo<Omit<DateTimePickerProps, 'variant'>>((props) => (
  <DateTimePicker variant="glass" {...props} />
));
GlassDateTimePicker.displayName = 'GlassDateTimePicker';

/**
 * Gradient DateTimePicker
 */
export const GradientDateTimePicker = memo<
  Omit<DateTimePickerProps, 'variant' | 'gradient'> & {
    gradient?: GradientName;
  }
>(({ gradient = 'primary', ...props }) => (
  <DateTimePicker variant="gradient" gradient={gradient} {...props} />
));
GradientDateTimePicker.displayName = 'GradientDateTimePicker';

/**
 * Glow DateTimePicker
 */
export const GlowDateTimePicker = memo<Omit<DateTimePickerProps, 'variant' | 'glow'>>((props) => (
  <DateTimePicker variant="glow" glow {...props} />
));
GlowDateTimePicker.displayName = 'GlowDateTimePicker';

/**
 * Neon border DateTimePicker
 */
export const NeonDateTimePicker = memo<
  Omit<DateTimePickerProps, 'variant'> & {
    gradient?: GradientName;
  }
>(({ gradient = 'primary', ...props }) => (
  <DateTimePicker variant="neon" gradient={gradient} {...props} />
));
NeonDateTimePicker.displayName = 'NeonDateTimePicker';

/**
 * Compact DateTimePicker (xs size)
 */
export const CompactDateTimePicker = memo<Omit<DateTimePickerProps, 'size'>>((props) => (
  <DateTimePicker size="xs" {...props} />
));
CompactDateTimePicker.displayName = 'CompactDateTimePicker';

/**
 * Large DateTimePicker (xl size)
 */
export const LargeDateTimePicker = memo<Omit<DateTimePickerProps, 'size'>>((props) => (
  <DateTimePicker size="xl" {...props} />
));
LargeDateTimePicker.displayName = 'LargeDateTimePicker';

/**
 * DateTimePicker with animated entrance
 */
export const AnimatedDateTimePicker = memo<Omit<DateTimePickerProps, 'animate'>>((props) => (
  <DateTimePicker animate="slideUp" {...props} />
));
AnimatedDateTimePicker.displayName = 'AnimatedDateTimePicker';

// ============================================================================
// EXPORTS
// ============================================================================

export default DateTimePicker;
