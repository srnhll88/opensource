/**
 * FormCheckbox - Form checkbox component
 *
 * Checkbox with validation, custom styling, and accessibility support.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.2.0
 * @updated 2026-03-08
 */

import React, { useCallback } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, TextStyle, Animated } from 'react-native';
import { Text } from '../components/Text';
import { Icon } from '../components/Icon';
import { useField } from './FormField';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { borderWidth, touchTargets } from '../tokens';
import { semanticOpacity } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// Types
export type CheckboxSize = 'small' | 'medium' | 'large';

export interface CheckboxProps {
  name?: string;
  label?: string | React.ReactNode;
  value?: boolean | string | number;
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  size?: CheckboxSize;
  labelPosition?: 'left' | 'right';
  onChange?: (checked: boolean, value?: any) => void;
  onBlur?: () => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  checkboxStyle?: ViewStyle;
  labelStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * FormCheckbox Component
 */
export function FormCheckbox({
  name,
  label,
  value,
  checked: checkedProp,
  indeterminate = false,
  disabled = false,
  required = false,
  error: errorProp,
  size = 'medium',
  labelPosition = 'right',
  onChange: onChangeProp,
  onBlur: onBlurProp,
  style: legacyContainerStyle,
  containerStyle,
  checkboxStyle,
  labelStyle,
  accessibilityLabel,
  accessibilityHint,
}: CheckboxProps) {
  const { theme } = useTheme();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const { selection } = useHaptic();

  // Form field integration
  const fieldProps = name ? useField(name) : null;

  // Determine checked state
  const fieldValue = fieldProps?.field.value;
  const isChecked =
    checkedProp !== undefined
      ? checkedProp
      : fieldProps
        ? Array.isArray(fieldValue)
          ? fieldValue.includes(value)
          : fieldValue === true || fieldValue === value
        : false;

  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;

  const [scaleAnim] = React.useState(new Animated.Value(1));

  const handleBlur = useCallback(() => {
    if (onBlurProp) {
      onBlurProp();
    } else if (fieldProps) {
      fieldProps.field.onBlur();
    }
  }, [fieldProps, onBlurProp]);

  const animatePress = useCallback(() => {
    if (reduceMotion || screenReader) {
      scaleAnim.setValue(1);
      return;
    }

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.96,
        duration: Math.max(80, Math.round(theme.animations.durations.fast / 2)),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: Math.max(80, Math.round(theme.animations.durations.fast / 2)),
        useNativeDriver: true,
      }),
    ]).start();
  }, [reduceMotion, scaleAnim, screenReader, theme.animations.durations.fast]);

  const handlePress = useCallback(() => {
    if (disabled) return;

    if (!screenReader) {
      selection();
    }

    animatePress();

    const newChecked = !isChecked;

    if (onChangeProp) {
      onChangeProp(newChecked, value);
    } else if (fieldProps) {
      if (Array.isArray(fieldValue)) {
        const newValue = newChecked
          ? [...fieldValue, value]
          : fieldValue.filter((v) => v !== value);
        fieldProps.field.onChange(newValue);
      } else if (value !== undefined) {
        fieldProps.field.onChange(newChecked ? value : null);
      } else {
        fieldProps.field.onChange(newChecked);
      }
    }

    handleBlur();
  }, [
    animatePress,
    disabled,
    fieldProps,
    fieldValue,
    handleBlur,
    isChecked,
    onChangeProp,
    screenReader,
    selection,
    value,
  ]);

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          boxSize: 18,
          iconSize: 'xs' as const,
          borderRadius: theme.borderRadius.xs,
        };
      case 'large':
        return {
          boxSize: 26,
          iconSize: 'md' as const,
          borderRadius: theme.borderRadius.sm,
        };
      default:
        return {
          boxSize: 22,
          iconSize: 'sm' as const,
          borderRadius: theme.borderRadius.xs,
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const showError = !!error && (isBoundToField ? touched : true);

  const borderColor =
    isChecked || indeterminate
      ? theme.colors.interactive.primary
      : showError
        ? theme.colors.border.error
        : theme.colors.border.primary;

  const backgroundColor =
    isChecked || indeterminate ? theme.colors.interactive.primary : 'transparent';

  return (
    <View style={[{ marginBottom: theme.spacing[3] }, legacyContainerStyle, containerStyle]}>
      <Pressable
        style={({ pressed }) => [
          styles.container,
          labelPosition === 'left' && styles.containerReverse,
          {
            minHeight: touchTargets.minimum,
            paddingVertical: theme.spacing[2],
            paddingHorizontal: theme.spacing[2],
            borderRadius: theme.borderRadius.lg,
            backgroundColor: disabled
              ? 'transparent'
              : pressed
                ? withOpacity(theme.colors.interactive.primary, 0.06)
                : 'transparent',
          },
        ]}
        onPress={handlePress}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel || (typeof label === 'string' ? label : 'Checkbox')}
        accessibilityHint={accessibilityHint}
        accessibilityRole="checkbox"
        accessibilityState={{
          checked: indeterminate ? ('mixed' as const) : isChecked,
          disabled,
        }}
      >
        <Animated.View
          style={[
            styles.checkbox,
            {
              width: sizeStyles.boxSize,
              height: sizeStyles.boxSize,
              borderRadius: sizeStyles.borderRadius,
              borderWidth: borderWidth.regular,
              borderColor,
              backgroundColor,
              transform: [{ scale: scaleAnim }],
            },
            disabled && { opacity: semanticOpacity.disabled },
            checkboxStyle,
          ]}
          accessible={false}
        >
          {indeterminate ? (
            <View
              style={[
                styles.indeterminate,
                {
                  backgroundColor: theme.colors.primary.contrast,
                  width: Math.max(10, sizeStyles.boxSize - 8),
                  height: 2,
                  borderRadius: theme.borderRadius.full,
                },
              ]}
            />
          ) : isChecked ? (
            <Icon name="check" size={sizeStyles.iconSize} color={theme.colors.primary.contrast} />
          ) : null}
        </Animated.View>

        {label ? (
          <View
            style={[
              styles.labelContainer,
              { marginLeft: labelPosition === 'right' ? theme.spacing[3] : 0 },
              { marginRight: labelPosition === 'left' ? theme.spacing[3] : 0 },
            ]}
            accessible={false}
          >
            {typeof label === 'string' ? (
              <Text
                variant="body"
                color={
                  disabled
                    ? theme.colors.text.disabled
                    : showError
                      ? theme.colors.semantic.error
                      : theme.colors.text.primary
                }
                style={labelStyle}
              >
                {label}
                {required ? <Text color={theme.colors.semantic.error}> *</Text> : null}
              </Text>
            ) : (
              label
            )}
          </View>
        ) : null}
      </Pressable>

      {showError ? (
        <Text
          variant="caption"
          color={theme.colors.semantic.error}
          style={{ marginTop: theme.spacing[1] }}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {typeof error === 'string' ? error : 'Please review this selection'}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Checkbox Group Component
 */
export interface CheckboxGroupProps {
  name?: string;
  label?: string;
  options: Array<{
    label: string;
    value: any;
    disabled?: boolean;
  }>;
  value?: any[];
  orientation?: 'horizontal' | 'vertical';
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  onChange?: (values: any[]) => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
  optionStyle?: ViewStyle;
}

export function CheckboxGroup({
  name,
  label,
  options,
  value: valueProp,
  orientation = 'vertical',
  disabled = false,
  required = false,
  error: errorProp,
  onChange: onChangeProp,
  style: legacyContainerStyle,
  containerStyle,
  labelStyle,
  optionStyle,
}: CheckboxGroupProps) {
  const { theme } = useTheme();
  const fieldProps = name ? useField(name) : null;
  const value = valueProp ?? fieldProps?.field.value ?? [];
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;

  const handleChange = useCallback(
    (optionValue: any, checked: boolean) => {
      const newValue = checked
        ? [...value, optionValue]
        : value.filter((v: any) => v !== optionValue);

      if (onChangeProp) {
        onChangeProp(newValue);
      } else if (fieldProps) {
        fieldProps.field.onChange(newValue);
      }
    },
    [fieldProps, onChangeProp, value]
  );

  const showError = !!error && (isBoundToField ? touched : true);

  return (
    <View style={[{ marginBottom: theme.spacing[4] }, legacyContainerStyle, containerStyle]}>
      {label ? (
        <Text
          variant="label"
          color={theme.colors.text.primary}
          style={[{ marginBottom: theme.spacing[2] }, labelStyle]}
        >
          {label}
          {required ? <Text color={theme.colors.semantic.error}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[orientation === 'horizontal' && styles.groupOptionsHorizontal]}
        accessibilityRole="none"
      >
        {options.map((option, index) => (
          <View
            key={`${String(option.value)}-${index}`}
            style={[
              { marginBottom: theme.spacing[1] },
              orientation === 'horizontal' && { marginRight: theme.spacing[4] },
              optionStyle,
            ]}
          >
            <FormCheckbox
              label={option.label}
              value={option.value}
              checked={value.includes(option.value)}
              disabled={disabled || option.disabled}
              onChange={(checked) => handleChange(option.value, checked)}
            />
          </View>
        ))}
      </View>

      {showError ? (
        <Text
          variant="caption"
          color={theme.colors.semantic.error}
          style={{ marginTop: theme.spacing[1] }}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {typeof error === 'string' ? error : 'Please select an option'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  containerReverse: {
    flexDirection: 'row-reverse',
    justifyContent: 'flex-end',
  },
  checkbox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  indeterminate: {},
  labelContainer: {
    flex: 1,
  },
  groupOptionsHorizontal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
