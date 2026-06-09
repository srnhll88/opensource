/**
 * Design System V2 - NumberInput / Stepper Component
 *
 * Numeric input with increment/decrement controls.
 *
 * Features:
 * - +/- buttons with long-press repeat
 * - Configurable min, max, step
 * - Haptic feedback
 * - Direct text input with validation
 * - Multiple sizes (sm, md, lg)
 * - Multiple variants (outlined, filled, compact)
 * - Disabled state
 * - Theme-aware styling
 * - Full accessibility
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { View, TextInput, Pressable, StyleSheet, ViewStyle, Platform } from 'react-native';
import Reanimated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type NumberInputSize = 'sm' | 'md' | 'lg';
export type NumberInputVariant = 'outlined' | 'filled' | 'compact';

export interface NumberInputProps {
  /** Current value */
  value: number;
  /** Called when value changes */
  onChange: (value: number) => void;
  /** Minimum allowed value */
  min?: number;
  /** Maximum allowed value */
  max?: number;
  /** Step increment/decrement amount */
  step?: number;
  /** Number of decimal places */
  precision?: number;
  /** Label text */
  label?: string;
  /** Helper text below input */
  helperText?: string;
  /** Size variant */
  size?: NumberInputSize;
  /** Visual variant */
  variant?: NumberInputVariant;
  /** Disabled state */
  disabled?: boolean;
  /** Error state */
  error?: boolean | string;
  /** Allow direct text input */
  editable?: boolean;
  /** Unit suffix (e.g., "kg", "%") */
  suffix?: string;
  /** Unit prefix (e.g., "$") */
  prefix?: string;
  /** Format display value */
  formatValue?: (value: number) => string;
  /** Container style override */
  style?: ViewStyle;
}

// ============================================================================
// SIZE CONFIG
// ============================================================================

const SIZE_CONFIG = {
  sm: { height: 32, buttonSize: 28, fontSize: 14, iconSize: 14, gap: spacing[1] },
  md: { height: spacing[10], buttonSize: 36, fontSize: 16, iconSize: 18, gap: spacing[2] },
  lg: { height: spacing[12], buttonSize: 44, fontSize: 18, iconSize: 20, gap: spacing[2] },
};

// ============================================================================
// STEPPER BUTTON
// ============================================================================

interface StepperButtonProps {
  icon: 'plus' | 'minus';
  onPress: () => void;
  disabled: boolean;
  size: NumberInputSize;
  variant: NumberInputVariant;
  shouldAnimateVisuals: boolean;
}

const StepperButton: React.FC<StepperButtonProps> = React.memo(
  ({ icon, onPress, disabled, size, variant, shouldAnimateVisuals }) => {
    const { theme } = useTheme();
    const { trigger } = useHaptic();
    const scale = useSharedValue(1);
    const repeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const repeatDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const config = SIZE_CONFIG[size];

    const handlePressIn = useCallback(() => {
      if (disabled) return;
      scale.value = shouldAnimateVisuals ? withSpring(0.9, { damping: 15 }) : 1;
      trigger('light');
      onPress();

      if (repeatDelayRef.current) {
        clearTimeout(repeatDelayRef.current);
      }
      if (repeatRef.current) {
        clearInterval(repeatRef.current);
      }

      repeatDelayRef.current = setTimeout(() => {
        repeatRef.current = setInterval(() => {
          onPress();
        }, 120);
      }, 400);
    }, [disabled, onPress, trigger, scale, shouldAnimateVisuals]);

    const handlePressOut = useCallback(() => {
      scale.value = shouldAnimateVisuals ? withSpring(1, { damping: 15 }) : 1;
      if (repeatDelayRef.current) {
        clearTimeout(repeatDelayRef.current);
        repeatDelayRef.current = null;
      }
      if (repeatRef.current) {
        clearInterval(repeatRef.current);
        repeatRef.current = null;
      }
    }, [scale, shouldAnimateVisuals]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (repeatRef.current) clearInterval(repeatRef.current);
        if (repeatDelayRef.current) clearTimeout(repeatDelayRef.current);
      };
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const buttonStyle: ViewStyle =
      variant === 'compact'
        ? {
            width: config.buttonSize,
            height: config.buttonSize,
            borderRadius: config.buttonSize / 2,
            backgroundColor: disabled
              ? theme.colors.surface.disabled
              : theme.colors.surface.secondary,
          }
        : {
            width: config.buttonSize,
            height: config.buttonSize,
            borderRadius: borderRadius.md,
            backgroundColor: disabled
              ? theme.colors.surface.disabled
              : theme.colors.interactive.primary,
          };

    const iconColor =
      variant === 'compact'
        ? disabled
          ? theme.colors.text.disabled
          : theme.colors.text.primary
        : disabled
          ? theme.colors.text.disabled
          : theme.colors.text.onSecondary;

    return (
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={icon === 'plus' ? 'Increment' : 'Decrement'}
        accessibilityHint={icon === 'plus' ? 'Increase the value' : 'Decrease the value'}
        accessibilityState={{ disabled }}
        hitSlop={8}
      >
        <Reanimated.View style={[styles.button, buttonStyle, animatedStyle]}>
          <Icon name={icon} size={config.iconSize} color={iconColor} />
        </Reanimated.View>
      </Pressable>
    );
  }
);

StepperButton.displayName = 'StepperButton';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision = 0,
  label,
  helperText,
  size = 'md',
  variant = 'outlined',
  disabled = false,
  error,
  editable = true,
  suffix,
  prefix,
  formatValue,
  style,
}) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const config = SIZE_CONFIG[size];
  const [inputText, setInputText] = useState(value.toFixed(precision));
  const [isFocused, setIsFocused] = useState(false);

  // Sync input text with value prop
  useEffect(() => {
    if (!isFocused) {
      setInputText(value.toFixed(precision));
    }
  }, [value, precision, isFocused]);

  const clamp = useCallback(
    (v: number): number => {
      return Math.min(Math.max(v, min), max);
    },
    [min, max]
  );

  const handleIncrement = useCallback(() => {
    const newValue = clamp(parseFloat((value + step).toFixed(precision)));
    onChange(newValue);
  }, [value, step, precision, clamp, onChange]);

  const handleDecrement = useCallback(() => {
    const newValue = clamp(parseFloat((value - step).toFixed(precision)));
    onChange(newValue);
  }, [value, step, precision, clamp, onChange]);

  const handleTextChange = useCallback((text: string) => {
    setInputText(text);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    const parsed = parseFloat(inputText);
    if (!isNaN(parsed)) {
      const clamped = clamp(parseFloat(parsed.toFixed(precision)));
      onChange(clamped);
      setInputText(clamped.toFixed(precision));
    } else {
      setInputText(value.toFixed(precision));
    }
  }, [inputText, clamp, precision, onChange, value]);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const isMinDisabled = disabled || value <= min;
  const isMaxDisabled = disabled || value >= max;

  const hasError = Boolean(error);
  const errorMessage = typeof error === 'string' ? error : undefined;

  const displayValue = formatValue ? formatValue(value) : value.toFixed(precision);

  // Container style based on variant
  const containerVariantStyle: ViewStyle = useMemo(() => {
    switch (variant) {
      case 'filled':
        return {
          backgroundColor: theme.colors.surface.secondary,
          borderWidth: 0,
          borderRadius: borderRadius.lg,
          paddingHorizontal: spacing[2],
        };
      case 'compact':
        return {
          backgroundColor: 'transparent',
          borderWidth: 0,
        };
      case 'outlined':
      default:
        return {
          backgroundColor: theme.colors.surface.primary,
          borderWidth: 1,
          borderColor: hasError
            ? theme.colors.semantic.error
            : isFocused
              ? theme.colors.interactive.primary
              : theme.colors.border.primary,
          borderRadius: borderRadius.lg,
          paddingHorizontal: spacing[2],
        };
    }
  }, [variant, theme, hasError, isFocused]);

  return (
    <View style={[styles.wrapper, style]}>
      {/* Label */}
      {label && (
        <Text
          variant="label"
          color={theme.colors.text.primary}
          style={{ marginBottom: spacing[1.5] }}
        >
          {label}
        </Text>
      )}

      {/* Input Row */}
      <View
        style={[
          styles.container,
          { minHeight: config.height, gap: config.gap },
          containerVariantStyle,
          disabled && { opacity: 0.5 },
        ]}
      >
        {/* Decrement */}
        <StepperButton
          icon="minus"
          onPress={handleDecrement}
          disabled={isMinDisabled}
          size={size}
          variant={variant}
          shouldAnimateVisuals={shouldAnimateVisuals}
        />

        {/* Value */}
        <View style={styles.valueContainer}>
          {prefix && (
            <Text size={config.fontSize} color={theme.colors.text.tertiary}>
              {prefix}
            </Text>
          )}
          {editable ? (
            <TextInput
              value={isFocused ? inputText : displayValue}
              onChangeText={handleTextChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              keyboardType="numeric"
              editable={!disabled}
              style={[
                styles.input,
                {
                  fontSize: config.fontSize,
                  color: theme.colors.text.primary,
                  lineHeight: Math.round(config.fontSize * 1.35),
                  textAlignVertical: 'center',
                },
              ]}
              textAlign="center"
              selectTextOnFocus
              accessibilityLabel={label || 'Number input'}
              accessibilityHint={errorMessage || helperText}
              accessibilityValue={{ min, max, now: value }}
            />
          ) : (
            <Text
              size={config.fontSize}
              weight="medium"
              color={theme.colors.text.primary}
              align="center"
            >
              {displayValue}
            </Text>
          )}
          {suffix && (
            <Text size={config.fontSize} color={theme.colors.text.tertiary}>
              {suffix}
            </Text>
          )}
        </View>

        {/* Increment */}
        <StepperButton
          icon="plus"
          onPress={handleIncrement}
          disabled={isMaxDisabled}
          size={size}
          variant={variant}
          shouldAnimateVisuals={shouldAnimateVisuals}
        />
      </View>

      {/* Helper/Error Text */}
      {(hasError || helperText) && (
        <Text
          variant="caption"
          color={hasError ? theme.colors.semantic.error : theme.colors.text.secondary}
          style={{ marginTop: spacing[1] }}
          accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
        >
          {errorMessage || helperText}
        </Text>
      )}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing[4],
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
  },
  input: {
    flex: 1,
    paddingVertical: spacing[1],
    minWidth: spacing[10],
  },
});

export default NumberInput;
