/**
 * FormSwitch - Form switch/toggle component
 *
 * Boolean toggle switch with validation support and accessibility.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.2.0
 * @updated 2026-03-08
 */

import React, { useCallback, useRef, useEffect } from 'react';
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
export type SwitchSize = 'small' | 'medium' | 'large';

export interface SwitchProps {
  name?: string;
  label?: string | React.ReactNode;
  description?: string;
  value?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  size?: SwitchSize;
  labelPosition?: 'left' | 'right';
  onChange?: (value: boolean) => void;
  onBlur?: () => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  switchStyle?: ViewStyle;
  labelStyle?: TextStyle;
  descriptionStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * FormSwitch Component
 */
export function FormSwitch({
  name,
  label,
  description,
  value: valueProp,
  disabled = false,
  required = false,
  error: errorProp,
  size = 'medium',
  labelPosition = 'left',
  onChange: onChangeProp,
  onBlur: onBlurProp,
  style: legacyContainerStyle,
  containerStyle,
  switchStyle,
  labelStyle,
  descriptionStyle,
  accessibilityLabel,
  accessibilityHint,
}: SwitchProps) {
  const { theme } = useTheme();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const { selection } = useHaptic();

  const fieldProps = name ? useField(name) : null;
  const value = Boolean(valueProp ?? fieldProps?.field.value ?? false);
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;

  const progress = useRef(new Animated.Value(value ? 1 : 0)).current;

  const getSizeDimensions = () => {
    switch (size) {
      case 'small':
        return {
          width: 40,
          height: 24,
          thumbSize: 18,
          padding: 3,
        };
      case 'large':
        return {
          width: 60,
          height: 36,
          thumbSize: 28,
          padding: 4,
        };
      default:
        return {
          width: 52,
          height: 32,
          thumbSize: 24,
          padding: 4,
        };
    }
  };

  const dimensions = getSizeDimensions();
  const translateXRange = dimensions.width - dimensions.thumbSize - dimensions.padding * 2;

  useEffect(() => {
    if (reduceMotion || screenReader) {
      progress.setValue(value ? 1 : 0);
      return;
    }

    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: Math.max(100, theme.animations.durations.fast),
      useNativeDriver: false,
    }).start();
  }, [progress, reduceMotion, screenReader, theme.animations.durations.fast, value]);

  const handleBlur = useCallback(() => {
    if (onBlurProp) {
      onBlurProp();
    } else if (fieldProps) {
      fieldProps.field.onBlur();
    }
  }, [fieldProps, onBlurProp]);

  const handlePress = useCallback(() => {
    if (disabled) return;

    if (!screenReader) {
      selection();
    }

    const newValue = !value;

    if (onChangeProp) {
      onChangeProp(newValue);
    } else if (fieldProps) {
      fieldProps.field.onChange(newValue);
    }

    handleBlur();
  }, [disabled, fieldProps, handleBlur, onChangeProp, screenReader, selection, value]);

  const showError = !!error && (isBoundToField ? touched : true);
  const animatedBackgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.border.primary, theme.colors.interactive.primary],
  });

  const animatedTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [dimensions.padding, translateXRange + dimensions.padding],
  });

  const renderLabel = () => {
    if (!label && !description) return null;

    return (
      <View
        style={[
          styles.labelContainer,
          { marginRight: labelPosition === 'left' ? theme.spacing[3] : 0 },
          { marginLeft: labelPosition === 'right' ? theme.spacing[3] : 0 },
        ]}
        accessible={false}
      >
        {label ? (
          typeof label === 'string' ? (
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
          )
        ) : null}
        {description ? (
          <Text
            variant="caption"
            color={disabled ? theme.colors.text.disabled : theme.colors.text.secondary}
            style={[{ marginTop: theme.spacing[1] }, descriptionStyle]}
          >
            {description}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <View style={[{ marginBottom: theme.spacing[4] }, legacyContainerStyle, containerStyle]}>
      <Pressable
        style={({ pressed }) => [
          styles.content,
          labelPosition === 'right' && styles.contentReverse,
          {
            minHeight: touchTargets.minimum,
            paddingHorizontal: theme.spacing[2],
            paddingVertical: theme.spacing[2],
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
        accessibilityLabel={accessibilityLabel || (typeof label === 'string' ? label : 'Switch')}
        accessibilityHint={accessibilityHint || description}
        accessibilityRole="switch"
        accessibilityState={{
          checked: value,
          disabled,
        }}
      >
        {labelPosition === 'left' ? renderLabel() : null}

        <Animated.View
          style={[
            styles.switch,
            {
              width: dimensions.width,
              height: dimensions.height,
              borderRadius: dimensions.height / 2,
              backgroundColor: animatedBackgroundColor,
            },
            disabled && { opacity: semanticOpacity.disabled },
            showError && {
              borderWidth: borderWidth.thin,
              borderColor: theme.colors.border.error,
            },
            switchStyle,
          ]}
          accessible={false}
        >
          <Animated.View
            style={[
              styles.thumb,
              {
                width: dimensions.thumbSize,
                height: dimensions.thumbSize,
                borderRadius: dimensions.thumbSize / 2,
                backgroundColor: theme.colors.surface.primary,
                transform: [{ translateX: animatedTranslateX }],
                shadowColor: theme.colors.background.overlay,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
          />
        </Animated.View>

        {labelPosition === 'right' ? renderLabel() : null}
      </Pressable>

      {showError ? (
        <Text
          variant="caption"
          color={theme.colors.semantic.error}
          style={{ marginTop: theme.spacing[1] }}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {typeof error === 'string' ? error : 'Invalid value'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contentReverse: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
  },
  switch: {
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumb: {
    position: 'absolute',
  },
  labelContainer: {
    flex: 1,
  },
});
