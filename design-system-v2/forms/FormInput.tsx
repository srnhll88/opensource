/**
 * FormInput - Enhanced form input component
 *
 * Fully integrated form input with validation, error states, success states,
 * accessibility, and platform-specific optimizations.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.1.0
 * @updated 2025-12-02
 */

import React, { useState, useRef, useCallback, forwardRef, useEffect } from 'react';
import {
  TextInput,
  View,
  StyleSheet,
  Platform,
  TextInputProps,
  ViewStyle,
  TextStyle,
  Animated,
  Pressable,
  ActivityIndicator,
  KeyboardTypeOptions,
  NativeSyntheticEvent,
  TextInputFocusEventData,
} from 'react-native';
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
export type InputType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'phone'
  | 'url'
  | 'search'
  | 'decimal';

export type InputSize = 'small' | 'medium' | 'large';
export type InputVariant = 'outlined' | 'filled' | 'underlined';

export interface FormInputProps extends Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur' | 'onFocus' | 'style'
> {
  name?: string;
  type?: InputType;
  label?: string;
  hint?: string;
  helperText?: string;
  error?: boolean | string;
  success?: boolean;
  disabled?: boolean;
  required?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  prefix?: string;
  suffix?: string;
  clearable?: boolean;
  secure?: boolean;
  showPasswordToggle?: boolean;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  size?: InputSize;
  variant?: InputVariant;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  value?: string;
  secureTextEntry?: boolean;
  onChangeText?: (text: string) => void;
  onBlur?: (e: NativeSyntheticEvent<TextInputFocusEventData>) => void;
  onFocus?: (e: NativeSyntheticEvent<TextInputFocusEventData>) => void;
  onClear?: () => void;
  formatter?: (value: string) => string;
  parser?: (value: string) => any;
}

/**
 * FormInput Component
 */
export const FormInput = forwardRef<TextInput, FormInputProps>(
  (
    {
      name,
      type = 'text',
      label,
      hint,
      helperText,
      error: errorProp,
      success = false,
      disabled = false,
      required = false,
      loading = false,
      leftIcon,
      rightIcon,
      prefix,
      suffix,
      clearable = false,
      secure = false,
      showPasswordToggle = false,
      style: legacyContainerStyle,
      containerStyle,
      inputStyle,
      labelStyle,
      errorStyle,
      size = 'medium',
      variant = 'outlined',
      value: valueProp,
      secureTextEntry = false,
      onChangeText: onChangeTextProp,
      onBlur: onBlurProp,
      onFocus: onFocusProp,
      onClear,
      formatter,
      parser,
      ...textInputProps
    },
    ref
  ) => {
    // Form field integration
    const fieldProps = name ? useField(name) : null;
    const value = valueProp ?? fieldProps?.field.value ?? '';
    const error = errorProp ?? fieldProps?.meta.error;
    const touched = fieldProps?.meta.touched ?? false;

    // Theme
    const { theme } = useTheme();
    const { screenReader } = useAccessibilitySnapshot();
    const { light } = useHaptic();

    // State
    const [isFocused, setIsFocused] = useState(false);
    const [isSecure, setIsSecure] = useState(secure || secureTextEntry || type === 'password');
    const borderColorAnim = useRef(new Animated.Value(0)).current;
    const inputRef = useRef<TextInput>(null);

    // Merge ref
    React.useImperativeHandle(ref, () => inputRef.current as TextInput);

    useEffect(() => {
      setIsSecure(secure || secureTextEntry || type === 'password');
    }, [secure, secureTextEntry, type]);

    // Get keyboard type based on input type
    const getKeyboardType = (): KeyboardTypeOptions => {
      switch (type) {
        case 'email':
          return 'email-address';
        case 'phone':
          return 'phone-pad';
        case 'number':
          return 'number-pad';
        case 'decimal':
          return Platform.OS === 'ios' ? 'decimal-pad' : 'numeric';
        case 'url':
          return 'url';
        default:
          return 'default';
      }
    };

    // Get auto capitalize
    const getAutoCapitalize = () => {
      switch (type) {
        case 'email':
        case 'url':
          return 'none';
        default:
          return textInputProps.autoCapitalize || 'sentences';
      }
    };

    // Handle change text
    const handleChangeText = useCallback(
      (text: string) => {
        let processedValue = text;

        if (formatter) {
          processedValue = formatter(text);
        }

        if (parser) {
          processedValue = parser(processedValue);
        }

        if (fieldProps) {
          fieldProps.field.onChange(processedValue);
        }
        onChangeTextProp?.(processedValue);
      },
      [onChangeTextProp, fieldProps, formatter, parser]
    );

    // Handle focus
    const handleFocus = useCallback(
      (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
        setIsFocused(true);
        Animated.timing(borderColorAnim, {
          toValue: 1,
          duration: theme.animations.durations.fast,
          useNativeDriver: false,
        }).start();

        fieldProps?.field.onFocus?.();
        onFocusProp?.(e);
      },
      [borderColorAnim, fieldProps, onFocusProp, theme]
    );

    // Handle blur
    const handleBlur = useCallback(
      (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
        setIsFocused(false);
        Animated.timing(borderColorAnim, {
          toValue: 0,
          duration: theme.animations.durations.fast,
          useNativeDriver: false,
        }).start();

        if (fieldProps) {
          fieldProps.field.onBlur();
        }
        onBlurProp?.(e);
      },
      [borderColorAnim, onBlurProp, fieldProps, theme]
    );

    // Handle clear
    const handleClear = useCallback(() => {
      if (!screenReader) {
        light();
      }
      handleChangeText('');
      onClear?.();
    }, [handleChangeText, light, onClear, screenReader]);

    // Toggle password visibility
    const togglePasswordVisibility = useCallback(() => {
      if (!screenReader) {
        light();
      }
      setIsSecure(!isSecure);
    }, [isSecure, light, screenReader]);

    // Get size styles using theme tokens
    const getSizeStyles = () => {
      switch (size) {
        case 'small':
          return {
            minHeight: theme.touchTargets.minimum,
            fontSize: theme.typography.sizes.sm,
            paddingHorizontal: theme.spacing[3],
          };
        case 'large':
          return {
            minHeight: theme.touchTargets.spacious,
            fontSize: theme.typography.sizes.lg,
            paddingHorizontal: theme.spacing[5],
          };
        default:
          return {
            minHeight: theme.touchTargets.comfortable,
            fontSize: theme.typography.sizes.base,
            paddingHorizontal: theme.spacing[4],
          };
      }
    };

    // Get variant styles using theme tokens
    const getVariantStyles = (): ViewStyle => {
      switch (variant) {
        case 'filled':
          return {
            backgroundColor: disabled
              ? theme.colors.surface.tertiary
              : theme.colors.surface.secondary,
            borderWidth: borderWidth.none,
            borderRadius: theme.borderRadius.lg,
          };
        case 'underlined':
          return {
            backgroundColor: 'transparent',
            borderWidth: borderWidth.none,
            borderBottomWidth: borderWidth.thin,
            borderRadius: 0,
          };
        default: // outlined
          return {
            backgroundColor: theme.colors.surface.primary,
            borderWidth: borderWidth.thin,
            borderRadius: theme.borderRadius.lg,
          };
      }
    };

    const isBoundToField = !!fieldProps;
    const showError = !!error && (isBoundToField ? touched : true);
    const displayHint = hint ?? helperText;
    const supportsPasswordToggle = type === 'password' || secure || secureTextEntry;

    // Get border color using theme tokens
    const getBorderColor = () => {
      if (showError) return theme.colors.border.error;
      if (success) return theme.colors.semantic.success;
      if (isFocused) return theme.colors.border.focus;
      return theme.colors.border.primary;
    };

    const sizeStyles = getSizeStyles();
    const variantStyles = getVariantStyles();
    const borderColor = getBorderColor();

    // Animated border color
    const animatedBorderColor = borderColorAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [theme.colors.border.primary, borderColor],
    });

    return (
      <View
        style={[
          styles.container,
          { marginBottom: theme.spacing[4] },
          legacyContainerStyle,
          containerStyle,
        ]}
      >
        {/* Label */}
        {label && (
          <Text
            variant="label"
            color={theme.colors.text.primary}
            style={[{ marginBottom: theme.spacing[2] }, labelStyle]}
          >
            {label}
            {required && <Text color={theme.colors.semantic.error}> *</Text>}
          </Text>
        )}

        {/* Hint */}
        {displayHint && !showError && (
          <Text
            variant="caption"
            color={theme.colors.text.secondary}
            style={{ marginBottom: theme.spacing[2] }}
          >
            {displayHint}
          </Text>
        )}

        {/* Input Container */}
        <Animated.View
          style={[
            styles.inputContainer,
            variantStyles,
            {
              borderColor: variant === 'outlined' ? animatedBorderColor : undefined,
              borderBottomColor: variant === 'underlined' ? animatedBorderColor : undefined,
            },
            disabled && { opacity: semanticOpacity.disabled },
          ]}
        >
          {/* Left Icon */}
          {leftIcon && (
            <View style={{ marginLeft: theme.spacing[3], marginRight: theme.spacing[2] }}>
              {leftIcon}
            </View>
          )}

          {/* Prefix */}
          {prefix && (
            <Text
              variant="body"
              color={disabled ? theme.colors.text.disabled : theme.colors.text.secondary}
              style={{ marginLeft: theme.spacing[3], marginRight: theme.spacing[1] }}
            >
              {prefix}
            </Text>
          )}

          {/* Text Input */}
          <TextInput
            ref={inputRef}
            value={String(value || '')}
            onChangeText={handleChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            editable={!disabled && !loading}
            secureTextEntry={isSecure}
            keyboardType={getKeyboardType()}
            autoCapitalize={getAutoCapitalize()}
            style={[
              styles.input,
              {
                minHeight: sizeStyles.minHeight,
                fontSize: sizeStyles.fontSize,
                paddingHorizontal: sizeStyles.paddingHorizontal,
                color: disabled ? theme.colors.text.disabled : theme.colors.text.primary,
                fontFamily: theme.typography.families.sans,
              },
              inputStyle,
            ]}
            placeholderTextColor={theme.colors.text.tertiary}
            selectionColor={theme.colors.interactive.primary}
            {...textInputProps}
          />

          {/* Suffix */}
          {suffix && (
            <Text
              variant="body"
              color={disabled ? theme.colors.text.disabled : theme.colors.text.secondary}
              style={{ marginRight: theme.spacing[3], marginLeft: theme.spacing[1] }}
            >
              {suffix}
            </Text>
          )}

          {/* Loading */}
          {loading && (
            <ActivityIndicator
              size="small"
              color={theme.colors.interactive.primary}
              style={{ marginRight: theme.spacing[3], marginLeft: theme.spacing[2] }}
            />
          )}

          {/* Clear Button */}
          {clearable && value && !loading && !disabled && (
            <Pressable
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Clear input"
              style={({ pressed }) => [
                styles.iconAction,
                {
                  marginRight: theme.spacing[3],
                  marginLeft: theme.spacing[2],
                  backgroundColor: pressed
                    ? withOpacity(theme.colors.interactive.primary, 0.08)
                    : 'transparent',
                },
              ]}
            >
              <Icon name="x-circle" size="sm" color={theme.colors.text.tertiary} />
            </Pressable>
          )}

          {/* Password Toggle */}
          {showPasswordToggle && supportsPasswordToggle && !loading && (
            <Pressable
              onPress={togglePasswordVisibility}
              accessibilityRole="button"
              accessibilityLabel={isSecure ? 'Show password' : 'Hide password'}
              style={({ pressed }) => [
                styles.iconAction,
                {
                  marginRight: theme.spacing[3],
                  marginLeft: theme.spacing[2],
                  backgroundColor: pressed
                    ? withOpacity(theme.colors.interactive.primary, 0.08)
                    : 'transparent',
                },
              ]}
            >
              <Icon
                name={isSecure ? 'eye' : 'eye-off'}
                size="sm"
                color={theme.colors.text.tertiary}
              />
            </Pressable>
          )}

          {/* Right Icon */}
          {rightIcon && !clearable && !loading && !showPasswordToggle && (
            <View style={{ marginRight: theme.spacing[3], marginLeft: theme.spacing[2] }}>
              {rightIcon}
            </View>
          )}
        </Animated.View>

        {/* Error Message */}
        {showError && (
          <Text
            variant="caption"
            color={theme.colors.semantic.error}
            style={[{ marginTop: theme.spacing[1] }, errorStyle]}
          >
            {typeof error === 'string' ? error : 'Invalid input'}
          </Text>
        )}
      </View>
    );
  }
);

FormInput.displayName = 'FormInput';

// Styles - Only layout, no colors or dimensions
const styles = StyleSheet.create({
  container: {},
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  iconAction: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: touchTargets.minimum / 2,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
      },
    }),
  },
});
