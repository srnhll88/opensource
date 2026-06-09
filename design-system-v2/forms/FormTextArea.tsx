/**
 * FormTextArea - Form textarea component
 *
 * Multi-line text input with auto-grow, character count, and validation.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.2.0
 * @updated 2026-03-08
 */

import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  TextInput,
  View,
  StyleSheet,
  Platform,
  TextInputProps,
  ViewStyle,
  TextStyle,
  Animated,
  NativeSyntheticEvent,
  TextInputContentSizeChangeEventData,
  TextInputFocusEventData,
} from 'react-native';
import { Text } from '../components/Text';
import { useField } from './FormField';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { borderWidth, touchTargets } from '../tokens';
import { semanticOpacity } from '../tokens';

// Types
export type TextAreaVariant = 'outlined' | 'filled' | 'underlined';

export interface FormTextAreaProps extends Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur' | 'onFocus' | 'multiline' | 'style'
> {
  name?: string;
  label?: string;
  hint?: string;
  helperText?: string;
  error?: boolean | string;
  disabled?: boolean;
  required?: boolean;
  minHeight?: number;
  maxHeight?: number;
  autoGrow?: boolean;
  showCharacterCount?: boolean;
  maxLength?: number;
  rows?: number;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  textAreaStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  characterCountStyle?: TextStyle;
  variant?: TextAreaVariant;
  value?: string;
  onChangeText?: (text: string) => void;
  onBlur?: (e: NativeSyntheticEvent<TextInputFocusEventData>) => void;
  onFocus?: (e: NativeSyntheticEvent<TextInputFocusEventData>) => void;
  onContentSizeChange?: (e: NativeSyntheticEvent<TextInputContentSizeChangeEventData>) => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * FormTextArea Component
 */
export function FormTextArea({
  name,
  label,
  hint,
  helperText,
  error: errorProp,
  disabled = false,
  required = false,
  minHeight = 120,
  maxHeight = 320,
  autoGrow = true,
  showCharacterCount = false,
  maxLength,
  rows = 4,
  style: legacyContainerStyle,
  containerStyle,
  textAreaStyle,
  labelStyle,
  errorStyle,
  characterCountStyle,
  variant = 'outlined',
  value: valueProp,
  onChangeText: onChangeTextProp,
  onBlur: onBlurProp,
  onFocus: onFocusProp,
  onContentSizeChange: onContentSizeChangeProp,
  accessibilityLabel,
  accessibilityHint,
  ...textInputProps
}: FormTextAreaProps) {
  const { theme } = useTheme();
  const { fontScale } = useAccessibilitySnapshot();

  const fieldProps = name ? useField(name) : null;
  const value = String(valueProp ?? fieldProps?.field.value ?? '');
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;
  const showError = !!error && (isBoundToField ? touched : true);
  const displayHint = hint ?? helperText;

  const [isFocused, setIsFocused] = useState(false);
  const borderColorAnim = useRef(new Animated.Value(0)).current;
  const textAreaRef = useRef<TextInput>(null);

  const lineHeight = Math.round(theme.typography.sizes.base * theme.typography.lineHeights.normal);
  const resolvedMinHeight = useMemo(() => {
    const computed = rows * lineHeight + theme.spacing[4] * 2;
    return Math.max(minHeight, computed, touchTargets.minimum * 2);
  }, [lineHeight, minHeight, rows, theme.spacing]);

  const [height, setHeight] = useState(resolvedMinHeight);

  const handleContentSizeChange = useCallback(
    (e: NativeSyntheticEvent<TextInputContentSizeChangeEventData>) => {
      if (autoGrow) {
        const contentHeight = e.nativeEvent.contentSize.height + theme.spacing[3] * 2;
        const nextHeight = Math.max(resolvedMinHeight, Math.min(contentHeight, maxHeight));
        setHeight(nextHeight);
      }

      onContentSizeChangeProp?.(e);
    },
    [autoGrow, maxHeight, onContentSizeChangeProp, resolvedMinHeight, theme.spacing]
  );

  const handleChangeText = useCallback(
    (text: string) => {
      const nextValue = maxLength ? text.slice(0, maxLength) : text;

      if (fieldProps) {
        fieldProps.field.onChange(nextValue);
      }

      onChangeTextProp?.(nextValue);
    },
    [fieldProps, maxLength, onChangeTextProp]
  );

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
    [borderColorAnim, fieldProps, onFocusProp, theme.animations.durations.fast]
  );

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
    [borderColorAnim, fieldProps, onBlurProp, theme.animations.durations.fast]
  );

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
      default:
        return {
          backgroundColor: theme.colors.surface.primary,
          borderWidth: borderWidth.thin,
          borderRadius: theme.borderRadius.lg,
        };
    }
  };

  const getBorderColor = () => {
    if (showError) return theme.colors.border.error;
    if (isFocused) return theme.colors.border.focus;
    return theme.colors.border.primary;
  };

  const variantStyles = getVariantStyles();
  const borderColor = getBorderColor();

  const animatedBorderColor = borderColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.border.primary, borderColor],
  });

  const characterCount = value.length;
  const remainingCharacters = maxLength ? maxLength - characterCount : null;
  const showCounter = showCharacterCount || Boolean(maxLength);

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

      {displayHint && !showError ? (
        <Text
          variant="caption"
          color={theme.colors.text.secondary}
          style={{ marginBottom: theme.spacing[2] }}
        >
          {displayHint}
        </Text>
      ) : null}

      <Animated.View
        style={[
          styles.textAreaContainer,
          variantStyles,
          {
            minHeight: resolvedMinHeight,
            height: autoGrow ? height : resolvedMinHeight,
            borderColor: variant === 'outlined' ? animatedBorderColor : undefined,
            borderBottomColor: variant === 'underlined' ? animatedBorderColor : undefined,
            paddingHorizontal: theme.spacing[3],
            paddingVertical: theme.spacing[3],
          },
          disabled && { opacity: semanticOpacity.disabled },
        ]}
      >
        <TextInput
          ref={textAreaRef}
          value={value}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onContentSizeChange={handleContentSizeChange}
          editable={!disabled}
          multiline
          maxLength={maxLength}
          textAlignVertical="top"
          style={[
            styles.textArea,
            {
              minHeight: resolvedMinHeight - theme.spacing[3] * 2,
              maxHeight: maxHeight - theme.spacing[3] * 2,
              fontSize: theme.typography.sizes.base,
              lineHeight,
              color: disabled ? theme.colors.text.disabled : theme.colors.text.primary,
              fontFamily: theme.typography.families.sans,
            },
            textAreaStyle,
          ]}
          placeholderTextColor={theme.colors.text.tertiary}
          selectionColor={theme.colors.interactive.primary}
          accessibilityLabel={accessibilityLabel || label}
          accessibilityHint={accessibilityHint || displayHint}
          accessibilityRole="text"
          accessibilityState={{
            disabled,
          }}
          {...textInputProps}
        />
      </Animated.View>

      <View style={[styles.footer, { marginTop: theme.spacing[1] }]}>
        {showError ? (
          <Text
            variant="caption"
            color={theme.colors.semantic.error}
            style={[styles.error, errorStyle]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {typeof error === 'string' ? error : 'Invalid input'}
          </Text>
        ) : (
          <View style={styles.error} />
        )}

        {showCounter ? (
          <Text
            variant="caption"
            color={
              remainingCharacters !== null && remainingCharacters <= 10
                ? theme.colors.semantic.error
                : theme.colors.text.tertiary
            }
            style={[styles.characterCount, characterCountStyle]}
          >
            {maxLength ? `${characterCount}/${maxLength}` : `${characterCount} characters`}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  textAreaContainer: {
    overflow: 'hidden',
  },
  textArea: {
    padding: 0,
    ...Platform.select({
      android: {
        textAlignVertical: 'top',
      },
      web: {
        outlineStyle: 'none' as any,
      },
    }),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  error: {
    flex: 1,
    paddingRight: 8,
  },
  characterCount: {
    minWidth: 72,
    textAlign: 'right',
  },
});
