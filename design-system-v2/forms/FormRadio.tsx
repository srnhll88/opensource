/**
 * FormRadio - Form radio group component
 *
 * Radio button group with validation, keyboard navigation, and accessibility.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.2.0
 * @updated 2026-03-08
 */

import React, { useCallback } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, TextStyle, Animated } from 'react-native';
import { Text } from '../components/Text';
import { useField } from './FormField';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { borderWidth, touchTargets } from '../tokens';
import { semanticOpacity } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// Types
export type RadioSize = 'small' | 'medium' | 'large';

export interface RadioOption<T = any> {
  label: string;
  value: T;
  description?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface RadioGroupProps<T = any> {
  name?: string;
  label?: string;
  options: RadioOption<T>[];
  value?: T;
  orientation?: 'horizontal' | 'vertical';
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  size?: RadioSize;
  onChange?: (value: T) => void;
  onBlur?: () => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
  optionStyle?: ViewStyle;
  radioStyle?: ViewStyle;
  renderOption?: (option: RadioOption<T>, isSelected: boolean) => React.ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

interface RadioButtonProps<T = any> {
  option: RadioOption<T>;
  selected: boolean;
  size?: RadioSize;
  disabled?: boolean;
  onPress: () => void;
  renderOption?: (option: RadioOption<T>, isSelected: boolean) => React.ReactNode;
  optionStyle?: ViewStyle;
  radioStyle?: ViewStyle;
}

function RadioButton<T = any>({
  option,
  selected,
  size = 'medium',
  disabled,
  onPress,
  renderOption,
  optionStyle,
  radioStyle,
}: RadioButtonProps<T>) {
  const { theme } = useTheme();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const [scaleAnim] = React.useState(new Animated.Value(1));

  const handlePress = useCallback(() => {
    if (disabled || option.disabled) return;

    if (!screenReader) {
      selection();
    }

    if (!reduceMotion && !screenReader) {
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
    } else {
      scaleAnim.setValue(1);
    }

    onPress();
  }, [
    disabled,
    onPress,
    option.disabled,
    reduceMotion,
    scaleAnim,
    screenReader,
    selection,
    theme.animations.durations.fast,
  ]);

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          outer: { width: 18, height: 18 },
          inner: { width: 8, height: 8 },
        };
      case 'large':
        return {
          outer: { width: 26, height: 26 },
          inner: { width: 12, height: 12 },
        };
      default:
        return {
          outer: { width: 22, height: 22 },
          inner: { width: 10, height: 10 },
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const isDisabled = disabled || option.disabled;

  if (renderOption) {
    return (
      <Pressable
        onPress={handlePress}
        disabled={isDisabled}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled: isDisabled }}
      >
        {renderOption(option, selected)}
      </Pressable>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.radioButton,
        {
          minHeight: touchTargets.minimum,
          paddingVertical: theme.spacing[2],
          paddingHorizontal: theme.spacing[2],
          borderRadius: theme.borderRadius.lg,
          backgroundColor: isDisabled
            ? 'transparent'
            : pressed
              ? withOpacity(theme.colors.interactive.primary, 0.06)
              : 'transparent',
        },
        isDisabled && { opacity: semanticOpacity.disabled },
        optionStyle,
      ]}
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="radio"
      accessibilityState={{
        checked: selected,
        disabled: isDisabled,
      }}
      accessibilityLabel={option.label}
      accessibilityHint={option.description}
    >
      <Animated.View
        style={[
          styles.radio,
          sizeStyles.outer,
          {
            borderWidth: borderWidth.regular,
            borderColor: selected ? theme.colors.interactive.primary : theme.colors.border.primary,
            borderRadius: theme.borderRadius.full,
            transform: [{ scale: scaleAnim }],
            backgroundColor: selected
              ? withOpacity(theme.colors.interactive.primary, 0.08)
              : 'transparent',
          },
          radioStyle,
        ]}
        accessible={false}
      >
        {selected ? (
          <View
            style={[
              styles.radioInner,
              sizeStyles.inner,
              {
                backgroundColor: theme.colors.interactive.primary,
                borderRadius: theme.borderRadius.full,
              },
            ]}
          />
        ) : null}
      </Animated.View>

      <View style={[styles.radioContent, { marginLeft: theme.spacing[3] }]} accessible={false}>
        {option.icon ? <View style={{ marginRight: theme.spacing[2] }}>{option.icon}</View> : null}

        <View style={styles.radioText}>
          <Text
            variant="body"
            color={isDisabled ? theme.colors.text.disabled : theme.colors.text.primary}
            style={selected ? styles.selectedLabel : undefined}
          >
            {option.label}
          </Text>

          {option.description ? (
            <Text
              variant="caption"
              color={isDisabled ? theme.colors.text.disabled : theme.colors.text.secondary}
              style={{ marginTop: theme.spacing[1] }}
            >
              {option.description}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/**
 * RadioGroup Component
 */
export function RadioGroup<T = any>({
  name,
  label,
  options,
  value: valueProp,
  orientation = 'vertical',
  disabled = false,
  required = false,
  error: errorProp,
  size = 'medium',
  onChange: onChangeProp,
  onBlur: onBlurProp,
  style: legacyContainerStyle,
  containerStyle,
  labelStyle,
  optionStyle,
  radioStyle,
  renderOption,
  accessibilityLabel,
  accessibilityHint,
}: RadioGroupProps<T>) {
  const { theme } = useTheme();

  const fieldProps = name ? useField(name) : null;
  const value = valueProp ?? fieldProps?.field.value;
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;

  const handleSelect = useCallback(
    (optionValue: T) => {
      if (onChangeProp) {
        onChangeProp(optionValue);
      } else if (fieldProps) {
        fieldProps.field.onChange(optionValue);
      }

      if (onBlurProp) {
        onBlurProp();
      } else if (fieldProps) {
        fieldProps.field.onBlur();
      }
    },
    [fieldProps, onBlurProp, onChangeProp]
  );

  const showError = !!error && (isBoundToField ? touched : true);

  return (
    <View
      style={[{ marginBottom: theme.spacing[4] }, legacyContainerStyle, containerStyle]}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityRole="radiogroup"
    >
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

      <View style={[orientation === 'horizontal' && styles.optionsHorizontal]}>
        {options.map((option, index) => (
          <View
            key={`${String(option.value)}-${index}`}
            style={[
              { marginBottom: theme.spacing[2] },
              orientation === 'horizontal' && { marginRight: theme.spacing[4] },
            ]}
          >
            <RadioButton
              option={option}
              selected={value === option.value}
              size={size}
              disabled={disabled}
              onPress={() => handleSelect(option.value)}
              renderOption={renderOption}
              optionStyle={optionStyle}
              radioStyle={radioStyle}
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

/**
 * Standalone RadioButton for custom implementations
 */
export interface SingleRadioProps<T = any> {
  label: string;
  value: T;
  selected?: boolean;
  description?: string;
  disabled?: boolean;
  size?: RadioSize;
  onChange?: (value: T) => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
}

export function Radio<T = any>({
  label: radioLabel,
  value,
  selected = false,
  description,
  disabled = false,
  size = 'medium',
  onChange,
  style: legacyContainerStyle,
  containerStyle,
}: SingleRadioProps<T>) {
  const handlePress = useCallback(() => {
    if (!disabled && onChange) {
      onChange(value);
    }
  }, [disabled, onChange, value]);

  return (
    <RadioButton
      option={{ label: radioLabel, value, description, disabled }}
      selected={selected}
      size={size}
      disabled={disabled}
      onPress={handlePress}
      optionStyle={legacyContainerStyle || containerStyle}
    />
  );
}

const styles = StyleSheet.create({
  optionsHorizontal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  radioButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radio: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {},
  radioContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioText: {
    flex: 1,
  },
  selectedLabel: {
    fontWeight: '600',
  },
});
