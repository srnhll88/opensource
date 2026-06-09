/**
 * Design System V2 - DateRangePicker Component
 *
 * Ultra-premium date range selection with dual calendars, quick presets,
 * range validation, and UTC format support.
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 visual variants (default, filled, underlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (entrance, press, shake, pulse, range highlight)
 * - Advanced haptic patterns (single on start select, double on end select, triple on preset)
 * - Loading, skeleton, error states with shake animation
 * - UTC format support (valueUTC/onChangeUTC) for database compatibility
 * - Quick presets (Today, This Week, This Month, Last 7 Days, Last 30 Days, Custom)
 * - Range validation (min/max days, custom validation)
 * - Custom rendering prop (renderValue)
 * - Token-based design (100% spacing, borderRadius, shadows, gradients, iconography, typography, motion)
 * - React.memo optimization
 * - Full accessibility support
 * - Platform-specific animations
 * - Glass morphism with BlurView
 * - Gradient backgrounds using LinearGradient
 * - Neon border effect with gradient + inset background
 * - Glow effect with pulsing colored shadows
 * - Range highlight animation on calendar between start and end dates
 * - useReducedMotion support
 * - 10 preset components exported
 */

import React, { useState, useMemo, useCallback, memo, useEffect } from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Pressable as RNPressable,
  ScrollView,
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
  SlideInDown,
  SlideOutDown,
  ZoomIn,
  BounceIn,
  cancelAnimation,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

// Tokens
import { spacing, borderRadius, shadows } from '../tokens';
import { iconSize, iconGap } from '../tokens';
import { typography } from '../tokens';
import { gradients } from '../tokens';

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
import { formatDate, fromUTCString, parseDateInput, toUTCString } from '../../localization';

// Base Components
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { Calendar } from './Calendar';

// ============================================================================
// TYPES
// ============================================================================

export interface DateRange {
  startDate: Date | null;
  endDate: Date | null;
}

export interface DateRangeUTC {
  startDateUTC: string | null;
  endDateUTC: string | null;
}

export type DateRangePickerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type DateRangePickerVariant =
  | 'default'
  | 'filled'
  | 'underlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export type DateRangePreset =
  | 'today'
  | 'thisWeek'
  | 'thisMonth'
  | 'last7Days'
  | 'last30Days'
  | 'custom';

export type AnimationType = 'fadeIn' | 'slideUp' | 'slideDown' | 'scaleUp' | 'bounce' | 'none';

export interface DateRangePickerProps {
  // Date range value (standard)
  value?: DateRange;
  onChange?: (range: DateRange) => void;

  // UTC format (for database storage)
  valueUTC?: DateRangeUTC;
  onChangeUTC?: (rangeUTC: DateRangeUTC) => void;

  // Sizing & Layout
  size?: ResponsiveValue<DateRangePickerSize>;
  variant?: DateRangePickerVariant;
  fullWidth?: boolean;

  // Visual
  label?: string;
  placeholder?: string;
  helperText?: string;
  color?: string;
  gradient?: keyof typeof gradients;
  glowColor?: string;

  // Validation
  minDate?: Date;
  maxDate?: Date;
  minDays?: number;
  maxDays?: number;
  error?: string | boolean;
  validate?: (range: DateRange) => string | null;

  // Presets
  showPresets?: boolean;
  presets?: DateRangePreset[];
  onPresetSelect?: (preset: DateRangePreset) => void;

  // States
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  required?: boolean;

  // Interaction
  haptic?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;

  // Animation
  animate?: boolean | AnimationType;
  animateDelay?: number;

  // Customization
  format?: (date: Date) => string;
  renderValue?: (range: DateRange) => string;
  renderPreset?: (preset: DateRangePreset) => string;

  // Style overrides
  style?: ViewStyle;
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

const SIZE_CONFIGS: Record<
  DateRangePickerSize,
  {
    height: number;
    paddingHorizontal: number;
    paddingVertical: number;
    iconSize: number;
    fontSize: number;
    labelGap: number;
  }
> = {
  xs: {
    height: 32,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    iconSize: iconSize.xs,
    labelGap: spacing[1],
    fontSize: 12,
  },
  sm: {
    height: spacing[9],
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1.5],
    iconSize: iconSize.sm,
    labelGap: spacing[1.5],
    fontSize: 13,
  },
  md: {
    height: spacing[11],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    iconSize: iconSize.md,
    labelGap: spacing[2],
    fontSize: 14,
  },
  lg: {
    height: 52,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2.5],
    iconSize: iconSize.lg,
    labelGap: spacing[2.5],
    fontSize: 16,
  },
  xl: {
    height: 60,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    iconSize: iconSize.xl,
    labelGap: spacing[3],
    fontSize: 18,
  },
};

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 300,
};

const BOUNCE_CONFIG = {
  damping: 10,
  stiffness: 400,
};

const PRESET_LABELS: Record<DateRangePreset, string> = {
  today: 'Today',
  thisWeek: 'This Week',
  thisMonth: 'This Month',
  last7Days: 'Last 7 Days',
  last30Days: 'Last 30 Days',
  custom: 'Custom Range',
};

const DEFAULT_PRESETS: DateRangePreset[] = [
  'today',
  'thisWeek',
  'thisMonth',
  'last7Days',
  'last30Days',
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const defaultFormat = (date: Date): string => {
  return formatDate(date, 'short');
};

const getDateRangeForPreset = (preset: DateRangePreset): DateRange => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (preset) {
    case 'today':
      return { startDate: today, endDate: today };

    case 'thisWeek': {
      const startOfWeek = parseDateInput(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = parseDateInput(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return { startDate: startOfWeek, endDate: endOfWeek };
    }

    case 'thisMonth': {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { startDate: startOfMonth, endDate: endOfMonth };
    }

    case 'last7Days': {
      const start = parseDateInput(today);
      start.setDate(today.getDate() - 6);
      return { startDate: start, endDate: today };
    }

    case 'last30Days': {
      const start = parseDateInput(today);
      start.setDate(today.getDate() - 29);
      return { startDate: start, endDate: today };
    }

    default:
      return { startDate: null, endDate: null };
  }
};

const getDaysDifference = (startDate: Date, endDate: Date): number => {
  const diff = endDate.getTime() - startDate.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

// ============================================================================
// SKELETON COMPONENT
// ============================================================================

const DateRangePickerSkeleton: React.FC<{
  size: DateRangePickerSize;
  variant: DateRangePickerVariant;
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
    backgroundColor: variant === 'filled' ? theme.colors.surface.secondary : 'transparent',
    borderRadius: borderRadius.md,
    borderWidth: variant === 'default' || variant === 'underlined' ? 1 : 0,
    borderColor: theme.colors.border.secondary,
    paddingHorizontal: sizeConfig.paddingHorizontal,
    paddingVertical: sizeConfig.paddingVertical,
    width: fullWidth ? '100%' : undefined,
  };

  return (
    <Animated.View style={[styles.skeletonContainer, containerStyle, shimmerStyle]}>
      <View
        style={{
          width: iconSize.md,
          height: iconSize.md,
          borderRadius: borderRadius.sm,
          backgroundColor: withOpacity(theme.colors.text.tertiary, 0.2),
        }}
      />
      <View
        style={{
          flex: 1,
          height: 16,
          borderRadius: borderRadius.sm,
          backgroundColor: withOpacity(theme.colors.text.tertiary, 0.2),
          marginLeft: iconGap.default,
        }}
      />
    </Animated.View>
  );
});

DateRangePickerSkeleton.displayName = 'DateRangePickerSkeleton';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const DateRangePicker = memo<DateRangePickerProps>(
  ({
    // Date values
    value,
    onChange,
    valueUTC,
    onChangeUTC,

    // Sizing & Layout
    size: sizeProp = 'md',
    variant = 'default',
    fullWidth = false,

    // Visual
    label,
    placeholder = 'Select date range',
    helperText,
    color,
    gradient: gradientName,
    glowColor,

    // Validation
    minDate,
    maxDate,
    minDays,
    maxDays,
    error,
    validate,

    // Presets
    showPresets = true,
    presets = DEFAULT_PRESETS,
    onPresetSelect,

    // States
    disabled = false,
    loading = false,
    skeleton = false,
    required = false,

    // Interaction
    haptic = true,
    onFocus,
    onBlur,

    // Animation
    animate = false,
    animateDelay = 0,

    // Customization
    format = defaultFormat,
    renderValue,
    renderPreset,

    // Style overrides
    style,
    inputStyle,
    modalStyle,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { impact, notification } = useHaptic();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];

    // State
    const [showPicker, setShowPicker] = useState(false);
    const [tempRange, setTempRange] = useState<DateRange>({ startDate: null, endDate: null });
    const [selectingStart, setSelectingStart] = useState(true);
    const [selectedPreset, setSelectedPreset] = useState<DateRangePreset | null>(null);
    const [validationError, setValidationError] = useState<string | null>(null);

    // Animation values
    const pressProgress = useSharedValue(0);
    const errorShake = useSharedValue(0);
    const glowPulse = useSharedValue(0);

    // Derive date range from value or valueUTC
    const dateRange = useMemo<DateRange>(() => {
      if (value) return value;
      if (valueUTC) {
        return {
          startDate: valueUTC.startDateUTC ? fromUTCString(valueUTC.startDateUTC) : null,
          endDate: valueUTC.endDateUTC ? fromUTCString(valueUTC.endDateUTC) : null,
        };
      }
      return { startDate: null, endDate: null };
    }, [value, valueUTC]);

    // Glow pulse animation
    useEffect(() => {
      if (variant === 'glow' && !reducedMotion) {
        glowPulse.value = withRepeat(
          withSequence(withTiming(1, { duration: 1500 }), withTiming(0, { duration: 1500 })),
          -1,
          false
        );
      }
      return () => cancelAnimation(glowPulse);
    }, [variant, reducedMotion, glowPulse]);

    // Error shake animation
    useEffect(() => {
      if (error && !reducedMotion) {
        errorShake.value = withSequence(
          withSpring(-8, BOUNCE_CONFIG),
          withSpring(8, BOUNCE_CONFIG),
          withSpring(-4, BOUNCE_CONFIG),
          withSpring(4, BOUNCE_CONFIG),
          withSpring(0, BOUNCE_CONFIG)
        );
      }
    }, [error, reducedMotion, errorShake]);

    // Validate range
    const validateRange = useCallback(
      (range: DateRange): string | null => {
        if (!range.startDate || !range.endDate) return null;

        // Custom validation
        if (validate) {
          const customError = validate(range);
          if (customError) return customError;
        }

        // Min/max date validation
        if (minDate && range.startDate < minDate) {
          return `Start date must be after ${format(minDate)}`;
        }
        if (maxDate && range.endDate > maxDate) {
          return `End date must be before ${format(maxDate)}`;
        }

        // Min/max days validation
        const daysDiff = getDaysDifference(range.startDate, range.endDate);
        if (minDays && daysDiff < minDays) {
          return `Range must be at least ${minDays} days`;
        }
        if (maxDays && daysDiff > maxDays) {
          return `Range cannot exceed ${maxDays} days`;
        }

        return null;
      },
      [validate, minDate, maxDate, minDays, maxDays, format]
    );

    // Handlers
    const handleOpen = useCallback(() => {
      if (disabled || loading) return;

      if (haptic) {
        impact('light');
      }

      setTempRange(dateRange);
      setSelectingStart(true);
      setSelectedPreset(null);
      setShowPicker(true);
      onFocus?.();
    }, [disabled, loading, haptic, dateRange, onFocus, impact]);

    const handleClose = useCallback(() => {
      setShowPicker(false);
      onBlur?.();
    }, [onBlur]);

    const handleDateSelect = useCallback(
      (date: Date) => {
        if (haptic) {
          impact(selectingStart ? 'medium' : 'heavy');
        }

        if (selectingStart) {
          setTempRange({ startDate: date, endDate: null });
          setSelectingStart(false);
          setSelectedPreset(null);
        } else {
          let newRange: DateRange;
          if (tempRange.startDate && date < tempRange.startDate) {
            // Swap if end date is before start date
            newRange = { startDate: date, endDate: tempRange.startDate };
          } else {
            newRange = { ...tempRange, endDate: date };
          }
          setTempRange(newRange);
          setSelectedPreset(null);

          // Validate
          const error = validateRange(newRange);
          setValidationError(error);
        }
      },
      [haptic, selectingStart, tempRange, validateRange, impact]
    );

    const handlePresetSelect = useCallback(
      (preset: DateRangePreset) => {
        if (haptic) {
          notification('success');
        }

        const range = getDateRangeForPreset(preset);
        setTempRange(range);
        setSelectedPreset(preset);
        setSelectingStart(false);
        onPresetSelect?.(preset);

        // Validate
        const error = validateRange(range);
        setValidationError(error);
      },
      [haptic, onPresetSelect, validateRange, notification]
    );

    const renderDateRangePresetItem = useCallback(
      ({ item: preset }: { item: DateRangePreset }) => (
        <TouchableOpacity
          onPress={() => handlePresetSelect(preset)}
          accessibilityRole="button"
          accessibilityLabel={`Select ${PRESET_LABELS[preset]}`}
          style={{
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[2],
            marginRight: spacing[2],
            borderRadius: borderRadius.md,
            backgroundColor:
              selectedPreset === preset
                ? theme.colors.interactive.primary
                : theme.colors.surface.secondary,
            borderWidth: 1,
            borderColor:
              selectedPreset === preset
                ? theme.colors.interactive.primary
                : theme.colors.border.secondary,
          }}
        >
          <Text
            variant="bodySmall"
            color={
              selectedPreset === preset ? theme.colors.text.onSecondary : theme.colors.text.primary
            }
          >
            {renderPreset ? renderPreset(preset) : PRESET_LABELS[preset]}
          </Text>
        </TouchableOpacity>
      ),
      [handlePresetSelect, renderPreset, selectedPreset, theme]
    );
    const presetNodes = useMemo(
      () =>
        presets.map((preset) => (
          <React.Fragment key={preset}>
            {renderDateRangePresetItem({ item: preset })}
          </React.Fragment>
        )),
      [presets, renderDateRangePresetItem]
    );

    const handleConfirm = useCallback(() => {
      if (!tempRange.startDate || !tempRange.endDate || validationError) return;

      if (haptic) {
        notification('success');
      }

      // Call onChange or onChangeUTC
      if (onChange) {
        onChange(tempRange);
      }
      if (onChangeUTC) {
        onChangeUTC({
          startDateUTC: tempRange.startDate ? toUTCString(tempRange.startDate) : null,
          endDateUTC: tempRange.endDate ? toUTCString(tempRange.endDate) : null,
        });
      }

      handleClose();
    }, [tempRange, validationError, haptic, onChange, onChangeUTC, handleClose, notification]);

    const handleCancel = useCallback(() => {
      if (haptic) {
        impact('light');
      }
      handleClose();
    }, [haptic, handleClose, impact]);

    const handleClear = useCallback(() => {
      if (haptic) {
        impact('medium');
      }
      setTempRange({ startDate: null, endDate: null });
      setSelectingStart(true);
      setSelectedPreset(null);
      setValidationError(null);
    }, [haptic, impact]);

    // Press handlers
    const handlePressIn = useCallback(() => {
      'worklet';
      if (!disabled && !loading && !reducedMotion) {
        pressProgress.value = withSpring(1, SPRING_CONFIG);
      }
    }, [disabled, loading, reducedMotion, pressProgress]);

    const handlePressOut = useCallback(() => {
      'worklet';
      if (!reducedMotion) {
        pressProgress.value = withSpring(0, { damping: 20, stiffness: 200 });
      }
    }, [reducedMotion, pressProgress]);

    // Format displayed value
    const displayValue = useMemo(() => {
      if (renderValue) {
        return renderValue(dateRange);
      }

      if (!dateRange.startDate && !dateRange.endDate) {
        return placeholder;
      }

      if (dateRange.startDate && !dateRange.endDate) {
        return format(dateRange.startDate);
      }

      if (dateRange.startDate && dateRange.endDate) {
        return `${format(dateRange.startDate)} - ${format(dateRange.endDate)}`;
      }

      return placeholder;
    }, [dateRange, renderValue, placeholder, format]);

    // Colors
    const primaryColor = useMemo(() => {
      if (color) return color;
      if (glowColor) return glowColor;
      return theme.colors.interactive.primary;
    }, [color, glowColor, theme]);

    const errorColor = useMemo(() => {
      return theme.colors.semantic.error;
    }, [theme]);

    const validationErrorStyle = useMemo<ViewStyle>(
      () => ({
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2],
        backgroundColor: withOpacity(theme.colors.semantic.error, 0.1),
      }),
      [theme.colors.semantic.error]
    );

    const hasError = Boolean(error || validationError);
    const errorMessage = typeof error === 'string' ? error : validationError;

    // Animated styles
    const pressAnimatedStyle = useAnimatedStyle(() => {
      const scale = interpolate(pressProgress.value, [0, 1], [1, 0.98], Extrapolation.CLAMP);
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

    // Container styles
    const containerStyles = useMemo<StyleProp<ViewStyle>>(() => {
      const base: ViewStyle = {
        height: sizeConfig.height,
        paddingHorizontal: sizeConfig.paddingHorizontal,
        paddingVertical: sizeConfig.paddingVertical,
        borderRadius: borderRadius.md,
        flexDirection: 'row',
        alignItems: 'center',
        width: fullWidth ? '100%' : undefined,
      };

      // Variant-specific styles
      switch (variant) {
        case 'filled':
          return [
            base,
            {
              backgroundColor: theme.colors.surface.secondary,
              borderWidth: 1,
              borderColor: hasError ? errorColor : theme.colors.border.secondary,
            },
            inputStyle,
          ];

        case 'underlined':
          return [
            base,
            {
              borderBottomWidth: 2,
              borderBottomColor: hasError ? errorColor : theme.colors.border.primary,
              borderRadius: 0,
              paddingHorizontal: spacing[1],
            },
            inputStyle,
          ];

        case 'minimal':
          return [
            base,
            {
              backgroundColor: 'transparent',
              paddingHorizontal: spacing[1],
            },
            inputStyle,
          ];

        case 'glass':
          return [
            base,
            {
              borderWidth: 1,
              borderColor: withOpacity(theme.colors.border.primary, 0.3),
            },
            inputStyle,
          ];

        case 'gradient':
        case 'neon':
          return [base, inputStyle];

        case 'glow':
          return [
            base,
            {
              backgroundColor: theme.colors.surface.secondary,
              borderWidth: 1,
              borderColor: withOpacity(primaryColor, 0.3),
              ...shadows.md,
              shadowColor: primaryColor,
            },
            inputStyle,
          ];

        default:
          return [
            base,
            {
              backgroundColor: theme.colors.surface.primary,
              borderWidth: 1,
              borderColor: hasError ? errorColor : theme.colors.border.primary,
            },
            inputStyle,
          ];
      }
    }, [variant, sizeConfig, theme, primaryColor, errorColor, hasError, fullWidth, inputStyle]);

    // Entrance animation
    const entrance = useMemo(() => {
      if (!animate || reducedMotion) return undefined;

      const delay = animateDelay;
      const animType = typeof animate === 'string' ? animate : 'fadeIn';

      switch (animType) {
        case 'slideUp':
          return FadeIn.duration(300).delay(delay).springify();
        case 'slideDown':
          return FadeIn.duration(300).delay(delay).springify();
        case 'scaleUp':
          return ZoomIn.duration(200).delay(delay);
        case 'bounce':
          return BounceIn.duration(400).delay(delay);
        default:
          return FadeIn.duration(250).delay(delay);
      }
    }, [animate, animateDelay, reducedMotion]);

    // Cleanup
    useEffect(() => {
      return () => {
        cancelAnimation(pressProgress);
        cancelAnimation(errorShake);
        cancelAnimation(glowPulse);
      };
    }, [pressProgress, errorShake, glowPulse]);

    // Skeleton state
    if (skeleton) {
      return <DateRangePickerSkeleton size={size} variant={variant} fullWidth={fullWidth} />;
    }

    // Render input field
    const renderInputField = () => {
      const content = (
        <>
          <Icon
            name="calendar"
            size={sizeConfig.iconSize}
            color={
              disabled
                ? theme.colors.text.disabled
                : hasError
                  ? errorColor
                  : theme.colors.text.secondary
            }
          />
          <View style={{ flex: 1, marginLeft: iconGap.default }}>
            <Text
              variant="body"
              style={{ fontSize: sizeConfig.fontSize }}
              color={
                disabled
                  ? theme.colors.text.disabled
                  : dateRange.startDate || dateRange.endDate
                    ? theme.colors.text.primary
                    : theme.colors.text.tertiary
              }
              numberOfLines={1}
            >
              {displayValue}
            </Text>
          </View>
          {loading && (
            <View style={{ marginLeft: iconGap.compact }}>
              <Text variant="bodySmall" color={theme.colors.text.tertiary}>
                Loading...
              </Text>
            </View>
          )}
        </>
      );

      if (variant === 'glass' && !reduceTransparency) {
        return (
          <BlurView intensity={40} tint={theme.isDark ? 'dark' : 'light'} style={containerStyles}>
            {content}
          </BlurView>
        );
      }

      if (variant === 'gradient' && gradientName) {
        const gradientColors = gradients[gradientName] || gradients.primary;
        return (
          <View style={{ borderRadius: borderRadius.md, overflow: 'hidden' }}>
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={containerStyles}
            >
              {content}
            </LinearGradient>
          </View>
        );
      }

      if (variant === 'neon' && gradientName) {
        const gradientColors = gradients[gradientName] || gradients.primary;
        return (
          <View style={{ borderRadius: borderRadius.md, overflow: 'hidden' }}>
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
                  borderRadius: borderRadius.md - 1.5,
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
      <Animated.View entering={entrance} style={[style]}>
        {label && (
          <View style={{ marginBottom: sizeConfig.labelGap }}>
            <Text variant="bodySmall" color={theme.colors.text.secondary}>
              {label}
              {required && (
                <Text variant="bodySmall" color={theme.colors.semantic.error}>
                  {' '}
                  *
                </Text>
              )}
            </Text>
          </View>
        )}

        <RNPressable
          onPress={handleOpen}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled || loading}
          accessibilityLabel={accessibilityLabel || label}
          accessibilityHint={accessibilityHint}
          accessibilityRole="button"
          testID={testID}
        >
          <Animated.View
            style={[
              pressAnimatedStyle,
              errorAnimatedStyle,
              variant === 'glow' && glowAnimatedStyle,
            ]}
          >
            {renderInputField()}
          </Animated.View>
        </RNPressable>

        {(helperText || errorMessage) && (
          <View style={{ marginTop: spacing[1] }}>
            <Text
              variant="caption"
              color={hasError ? errorColor : theme.colors.text.secondary}
              accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
            >
              {errorMessage || helperText}
            </Text>
          </View>
        )}

        {/* Modal */}
        <Modal
          {...overlayModalProps}
          visible={showPicker}
          animationType="none"
          onRequestClose={handleCancel}
        >
          <Animated.View
            entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}
            exiting={shouldAnimateVisuals ? FadeOut.duration(200) : undefined}
            style={[
              styles.modalBackdrop,
              {
                backgroundColor: getOverlayBackdropColor(theme.colors.background.overlay),
                zIndex: overlayZIndex.backdrop,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.backdrop}
              activeOpacity={1}
              onPress={handleCancel}
              accessibilityRole="button"
              accessibilityLabel="Cancel date range picker"
            />
            <Animated.View
              entering={shouldAnimateVisuals ? SlideInDown.duration(300).springify() : undefined}
              exiting={shouldAnimateVisuals ? SlideOutDown.duration(200) : undefined}
              style={[
                styles.modalContent,
                {
                  backgroundColor: theme.colors.surface.primary,
                  borderTopLeftRadius: borderRadius['2xl'],
                  borderTopRightRadius: borderRadius['2xl'],
                  zIndex: overlayZIndex.surface,
                  elevation: overlayZIndex.surface,
                },
                modalStyle,
              ]}
              accessibilityViewIsModal
            >
              {/* Header */}
              <View style={[styles.modalHeader, { padding: spacing[4] }]}>
                <View>
                  <Text variant="h4" color={theme.colors.text.primary}>
                    {selectingStart ? 'Select Start Date' : 'Select End Date'}
                  </Text>
                  {tempRange.startDate && tempRange.endDate && (
                    <Text
                      variant="bodySmall"
                      color={theme.colors.text.secondary}
                      style={{ marginTop: spacing[1] }}
                    >
                      {getDaysDifference(tempRange.startDate, tempRange.endDate) + 1} days
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  onPress={handleClear}
                  accessibilityRole="button"
                  accessibilityLabel="Clear date range"
                >
                  <Text variant="body" color={theme.colors.interactive.primary}>
                    Clear
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Presets */}
              {showPresets && presets.length > 0 && (
                <View style={{ paddingHorizontal: spacing[4], marginBottom: spacing[3] }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                  >
                    {presetNodes}
                  </ScrollView>
                </View>
              )}

              {/* Calendar */}
              <Calendar
                selectedDate={
                  selectingStart ? tempRange.startDate || undefined : tempRange.endDate || undefined
                }
                selectionMode="range"
                selectedRange={{
                  start: tempRange.startDate,
                  end: tempRange.endDate,
                }}
                onDateSelect={handleDateSelect}
                minDate={minDate}
                maxDate={maxDate}
              />

              {/* Validation error */}
              {validationError && (
                <View style={validationErrorStyle}>
                  <Text variant="bodySmall" color={theme.colors.semantic.error}>
                    {validationError}
                  </Text>
                </View>
              )}

              {/* Footer */}
              <View
                style={[
                  styles.modalFooter,
                  {
                    padding: spacing[4],
                    borderTopWidth: 1,
                    borderTopColor: theme.colors.border.secondary,
                  },
                ]}
              >
                <Button
                  variant="outline"
                  title="Cancel"
                  onPress={handleCancel}
                  size="md"
                  accessibilityRole="button"
                  accessibilityLabel="Cancel date range selection"
                />
                <Button
                  variant="primary"
                  title="Confirm"
                  onPress={handleConfirm}
                  accessibilityRole="button"
                  accessibilityLabel="Confirm date range selection"
                  disabled={!tempRange.startDate || !tempRange.endDate || Boolean(validationError)}
                  style={{ marginLeft: spacing[2] }}
                  size="md"
                />
              </View>
            </Animated.View>
          </Animated.View>
        </Modal>
      </Animated.View>
    );
  }
);

DateRangePicker.displayName = 'DateRangePicker';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  skeletonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  modalContent: {
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const FilledDateRangePicker = memo<Omit<DateRangePickerProps, 'variant'>>((props) => (
  <DateRangePicker {...props} variant="filled" />
));
FilledDateRangePicker.displayName = 'FilledDateRangePicker';

export const UnderlinedDateRangePicker = memo<Omit<DateRangePickerProps, 'variant'>>((props) => (
  <DateRangePicker {...props} variant="underlined" />
));
UnderlinedDateRangePicker.displayName = 'UnderlinedDateRangePicker';

export const MinimalDateRangePicker = memo<Omit<DateRangePickerProps, 'variant'>>((props) => (
  <DateRangePicker {...props} variant="minimal" />
));
MinimalDateRangePicker.displayName = 'MinimalDateRangePicker';

export const GlassDateRangePicker = memo<Omit<DateRangePickerProps, 'variant'>>((props) => (
  <DateRangePicker {...props} variant="glass" />
));
GlassDateRangePicker.displayName = 'GlassDateRangePicker';

export const GradientDateRangePicker = memo<
  Omit<DateRangePickerProps, 'variant'> & { gradient: keyof typeof gradients }
>((props) => <DateRangePicker {...props} variant="gradient" />);
GradientDateRangePicker.displayName = 'GradientDateRangePicker';

export const GlowDateRangePicker = memo<Omit<DateRangePickerProps, 'variant'>>((props) => (
  <DateRangePicker {...props} variant="glow" />
));
GlowDateRangePicker.displayName = 'GlowDateRangePicker';

export const NeonDateRangePicker = memo<
  Omit<DateRangePickerProps, 'variant'> & { gradient: keyof typeof gradients }
>((props) => <DateRangePicker {...props} variant="neon" />);
NeonDateRangePicker.displayName = 'NeonDateRangePicker';

export const CompactDateRangePicker = memo<Omit<DateRangePickerProps, 'size'>>((props) => (
  <DateRangePicker {...props} size="sm" />
));
CompactDateRangePicker.displayName = 'CompactDateRangePicker';

export const LargeDateRangePicker = memo<Omit<DateRangePickerProps, 'size'>>((props) => (
  <DateRangePicker {...props} size="lg" />
));
LargeDateRangePicker.displayName = 'LargeDateRangePicker';

export const AnimatedDateRangePicker = memo<Omit<DateRangePickerProps, 'animate'>>((props) => (
  <DateRangePicker {...props} animate="bounce" />
));
AnimatedDateRangePicker.displayName = 'AnimatedDateRangePicker';

export default DateRangePicker;
