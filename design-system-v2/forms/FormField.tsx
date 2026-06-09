/**
 * Design System V2 - FormField Component
 *
 * Premium form field wrapper with animated validation feedback.
 *
 * Features:
 * - Shake animation on error
 * - Glow effect for validation states
 * - Pulse animation on focus
 * - Validation icons (checkmark, X, spinner)
 * - Animated error messages
 * - Label and hint support
 * - Required field indicator
 * - Full accessibility support
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import { logger } from '../../shared/logger';

const log = logger.child('FormField');

import React, {
  ReactElement,
  cloneElement,
  useCallback,
  useMemo,
  Children,
  useState,
  useEffect,
} from 'react';
import { View, StyleSheet, ViewStyle, TextStyle, AccessibilityRole } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutUp,
  Layout,
} from 'react-native-reanimated';
import { useFormContext } from './FormProvider';
import { Text } from '../components/Text';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { semanticOpacity } from '../tokens';
import {
  ShakeAnimation,
  GlowAnimation,
  PulseAnimation,
  ValidationIcon,
  ValidationState,
  useFormAnimation,
} from './animations/FormAnimations';

// ============================================================================
// TYPES
// ============================================================================

export interface FieldProps {
  /** Field name (must match form values key) */
  name: string;
  /** Field label */
  label?: string;
  /** Help text below label */
  hint?: string;
  /** Mark as required */
  required?: boolean;
  /** Disable field */
  disabled?: boolean;
  /** Show error message */
  showError?: boolean;
  /** Error message position */
  errorPosition?: 'bottom' | 'inline' | 'tooltip';
  /** Container style */
  style?: ViewStyle;
  /** Label style */
  labelStyle?: TextStyle;
  /** Hint style */
  hintStyle?: TextStyle;
  /** Error style */
  errorStyle?: TextStyle;
  /** Spacing between elements */
  spacing?: number;
  /** Child input component */
  children: ReactElement;
  /** Validate on mount */
  validateOnMount?: boolean;
  /** Validate on change */
  validateOnChange?: boolean;
  /** Validate on blur */
  validateOnBlur?: boolean;
  /** Value transformers */
  transform?: {
    input?: (value: any) => any;
    output?: (value: any) => any;
  };
  /** Accessibility label */
  accessibilityLabel?: string;
  /** Accessibility hint */
  accessibilityHint?: string;
  /** Accessibility role */
  accessibilityRole?: AccessibilityRole;
  // Animation options
  /** Enable shake animation on error */
  shakeOnError?: boolean;
  /** Enable glow feedback */
  glowFeedback?: boolean;
  /** Enable pulse on focus */
  pulseOnFocus?: boolean;
  /** Show validation icon */
  showValidationIcon?: boolean;
  /** Animate error message */
  animateError?: boolean;
}

// ============================================================================
// ANIMATED ERROR COMPONENT
// ============================================================================

interface AnimatedErrorProps {
  error?: string;
  style?: TextStyle;
  accessibilityRole?: AccessibilityRole;
}

const AnimatedError: React.FC<AnimatedErrorProps> = ({
  error,
  style,
  accessibilityRole = 'alert',
}) => {
  const { theme } = useTheme();

  if (!error) return null;

  return (
    <Animated.View
      entering={SlideInDown.springify().damping(15).stiffness(150)}
      exiting={SlideOutUp.duration(150)}
      layout={Layout.springify()}
    >
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing[1],
          },
        ]}
      >
        <Text
          size="sm"
          style={[{ color: theme.colors.semantic.error }, style]}
          accessibilityRole={accessibilityRole}
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      </View>
    </Animated.View>
  );
};

// ============================================================================
// FORM FIELD COMPONENT
// ============================================================================

export function FormField({
  name,
  label,
  hint,
  required = false,
  disabled = false,
  showError = true,
  errorPosition = 'bottom',
  style,
  labelStyle,
  hintStyle,
  errorStyle,
  spacing,
  children,
  validateOnMount = false,
  validateOnChange = true,
  validateOnBlur = true,
  transform,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'none',
  // Animation options
  shakeOnError = true,
  glowFeedback = true,
  pulseOnFocus = true,
  showValidationIcon = true,
  animateError = true,
}: FieldProps) {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();
  const formContext = useFormContext();
  const [isFocused, setIsFocused] = useState(false);
  const [prevError, setPrevError] = useState<string | undefined>();

  // Use theme spacing if not provided
  const fieldSpacing = spacing ?? theme.spacing[2];

  if (!formContext) {
    throw new Error('FormField must be used within a FormProvider');
  }

  const {
    values = {},
    errors = {},
    touched = {},
    setFieldValue,
    setFieldTouched,
    validateField,
    getFieldMeta,
  } = formContext;

  // Get field state
  const value = values?.[name];
  const error = errors?.[name];
  const isTouched = touched?.[name] || false;
  const meta = getFieldMeta?.(name);
  const isValidating = meta?.validating || false;
  const showFieldError = showError && isTouched && !!error;

  // Use form animation hook
  const {
    shouldShake,
    validationState,
    triggerShake,
    handleValidation,
    handleFocus,
    handleBlur: animationBlur,
    animationProps,
  } = useFormAnimation({
    shakeOnError: shakeOnError && !reduceMotion,
    glowFeedback,
    pulseOnFocus: pulseOnFocus && !reduceMotion,
  });

  // Detect new errors and trigger shake
  useEffect(() => {
    if (error && error !== prevError && isTouched) {
      triggerShake();
    }
    setPrevError(error);
  }, [error, prevError, isTouched, triggerShake]);

  // Update validation state
  useEffect(() => {
    if (isValidating) {
      handleValidation(null, true);
    } else if (isTouched) {
      handleValidation(!error);
    } else {
      handleValidation(null);
    }
  }, [error, isTouched, isValidating, handleValidation]);

  // Get validation state for display
  const getValidationState = (): ValidationState => {
    if (isValidating) return 'validating';
    if (!isTouched) return 'idle';
    if (error) return 'invalid';
    if (value !== undefined && value !== '' && !error) return 'valid';
    return 'idle';
  };

  const currentValidationState = getValidationState();

  // Handle change
  const handleChange = useCallback(
    (newValue: any) => {
      if (!setFieldValue) return;

      const transformedValue = transform?.input ? transform.input(newValue) : newValue;
      setFieldValue(name, transformedValue);

      if (validateOnChange && validateField) {
        validateField(name, transformedValue);
      }
    },
    [name, setFieldValue, validateField, validateOnChange, transform]
  );

  // Handle blur
  const handleBlurEvent = useCallback(() => {
    if (!setFieldTouched) return;

    setFieldTouched(name, true);
    setIsFocused(false);
    animationBlur();

    if (validateOnBlur && validateField) {
      validateField(name);
    }
  }, [name, setFieldTouched, validateField, validateOnBlur, animationBlur]);

  // Handle focus
  const handleFocusEvent = useCallback(() => {
    setIsFocused(true);
    handleFocus();
  }, [handleFocus]);

  // Transform output value
  const outputValue = useMemo(() => {
    return transform?.output ? transform.output(value) : value;
  }, [value, transform]);

  // Clone child element with props
  const enhancedChild = useMemo(() => {
    try {
      const child = Children.only(children) as ReactElement<Record<string, unknown>>;

      if (!child) {
        return null;
      }

      const childProps = (child.props || {}) as Record<string, unknown>;

      const newProps = {
        name,
        value: outputValue,
        onChangeText: handleChange,
        onChange: handleChange,
        onBlur: handleBlurEvent,
        onFocus: handleFocusEvent,
        error: showFieldError ? error : undefined,
        disabled,
        accessibilityLabel: accessibilityLabel || label,
        accessibilityHint: accessibilityHint || hint,
        accessibilityRole:
          childProps['accessibilityRole'] ||
          (accessibilityRole === 'none' ? undefined : accessibilityRole),
        accessibilityState: {
          ...(typeof childProps['accessibilityState'] === 'object' &&
          childProps['accessibilityState'] !== null
            ? (childProps['accessibilityState'] as Record<string, unknown>)
            : {}),
          disabled,
          busy: isValidating,
          invalid: showFieldError || undefined,
        },
        accessibilityValue: {
          ...(typeof childProps['accessibilityValue'] === 'object' &&
          childProps['accessibilityValue'] !== null
            ? (childProps['accessibilityValue'] as Record<string, unknown>)
            : {}),
          text: String(value || ''),
        },
      };

      return cloneElement(child, newProps);
    } catch (err) {
      log.error('FormField: Error cloning child element', err);
      return children;
    }
  }, [
    children,
    name,
    outputValue,
    handleChange,
    handleBlurEvent,
    handleFocusEvent,
    showFieldError,
    disabled,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole,
    label,
    hint,
    value,
    isValidating,
  ]);

  // Label color based on state
  const getLabelColor = () => {
    if (showFieldError) return theme.colors.semantic.error;
    if (disabled) return theme.colors.text.disabled;
    if (isFocused) return theme.colors.interactive.primary;
    return theme.colors.text.primary;
  };

  return (
    <View style={[{ marginBottom: theme.spacing[4] }, style]}>
      {/* Label */}
      {label && (
        <View style={styles.labelContainer}>
          <Text
            size="sm"
            weight="semibold"
            style={[
              {
                marginBottom: theme.spacing[1],
                color: getLabelColor(),
              },
              disabled && { opacity: semanticOpacity.disabled },
              labelStyle,
            ]}
            accessibilityRole="text"
          >
            {label}
            {required && <Text style={{ color: theme.colors.semantic.error }}> *</Text>}
          </Text>
        </View>
      )}

      {/* Hint */}
      {hint && !showFieldError && (
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(200)}
          exiting={reduceMotion ? undefined : FadeOut.duration(150)}
        >
          <Text
            size="sm"
            style={[
              {
                marginBottom: theme.spacing[1],
                color: disabled ? theme.colors.text.disabled : theme.colors.text.secondary,
              },
              disabled && { opacity: semanticOpacity.disabled },
              hintStyle,
            ]}
            accessibilityRole="text"
          >
            {hint}
          </Text>
        </Animated.View>
      )}

      {/* Field with animations */}
      <ShakeAnimation shake={shouldShake} intensity={shakeOnError ? 8 : 0}>
        <GlowAnimation
          state={glowFeedback && !reduceMotion ? currentValidationState : 'idle'}
          borderRadius={theme.borderRadius?.md || 8}
        >
          <PulseAnimation pulse={pulseOnFocus && !reduceMotion && isFocused && !error}>
            <View style={[{ marginTop: fieldSpacing, position: 'relative' }]}>
              {enhancedChild}

              {/* Validation icon (positioned inside field) */}
              {showValidationIcon && currentValidationState !== 'idle' && (
                <View style={styles.validationIcon}>
                  <ValidationIcon state={currentValidationState} size={18} />
                </View>
              )}
            </View>
          </PulseAnimation>
        </GlowAnimation>
      </ShakeAnimation>

      {/* Error message with animation */}
      {showFieldError && errorPosition === 'bottom' && (
        <View style={{ marginTop: theme.spacing[1] }}>
          {animateError && !reduceMotion ? (
            <AnimatedError error={error} style={errorStyle} accessibilityRole="alert" />
          ) : (
            <Text
              size="sm"
              style={[{ color: theme.colors.semantic.error }, errorStyle]}
              accessibilityRole="alert"
            >
              {error}
            </Text>
          )}
        </View>
      )}

      {/* Inline Error */}
      {showFieldError && errorPosition === 'inline' && (
        <View style={styles.inlineError}>
          {animateError && !reduceMotion ? (
            <AnimatedError error={error} style={errorStyle} accessibilityRole="alert" />
          ) : (
            <Text
              size="sm"
              style={[{ color: theme.colors.semantic.error }, errorStyle]}
              accessibilityRole="alert"
            >
              {error}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

// ============================================================================
// USE FIELD HOOK
// ============================================================================

export function useField(name: string) {
  const formContext = useFormContext();

  if (!formContext) {
    throw new Error('useField must be used within a FormProvider');
  }

  const {
    values = {},
    errors = {},
    touched = {},
    setFieldValue,
    setFieldTouched,
    setFieldError,
    validateField,
    getFieldMeta,
  } = formContext;

  const value = values?.[name];
  const error = errors?.[name];
  const isTouched = touched?.[name] || false;
  const meta = getFieldMeta?.(name);
  const isValidating = meta?.validating || false;

  // Animation hook
  const animation = useFormAnimation({
    shakeOnError: true,
    glowFeedback: true,
    pulseOnFocus: true,
  });

  return {
    field: {
      name,
      value,
      onChange: (newValue: any) => setFieldValue(name, newValue),
      onBlur: () => {
        setFieldTouched(name, true);
        animation.handleBlur();
      },
      onFocus: animation.handleFocus,
    },
    meta: {
      ...meta,
      error,
      touched: isTouched,
      validating: isValidating,
    },
    helpers: {
      setValue: (newValue: any) => setFieldValue(name, newValue),
      setTouched: (touched?: boolean) => setFieldTouched(name, touched),
      setError: (error: string | undefined) => setFieldError(name, error),
      validate: () => validateField(name),
    },
    animation,
  };
}

// ============================================================================
// USE FIELD ARRAY HOOK
// ============================================================================

export function useFieldArray<T = any>(name: string) {
  const { field, meta, helpers } = useField(name);
  const items: T[] = field.value || [];

  return {
    fields: items.map((item, index) => ({
      ...item,
      id: `${name}.${index}`,
    })),
    append: (item: T) => {
      helpers.setValue([...items, item]);
    },
    prepend: (item: T) => {
      helpers.setValue([item, ...items]);
    },
    insert: (index: number, item: T) => {
      const newItems = [...items];
      newItems.splice(index, 0, item);
      helpers.setValue(newItems);
    },
    remove: (index: number) => {
      helpers.setValue(items.filter((_, i) => i !== index));
    },
    swap: (indexA: number, indexB: number) => {
      const newItems = [...items];
      const itemA = newItems[indexA];
      const itemB = newItems[indexB];
      if (itemA === undefined || itemB === undefined) {
        return;
      }
      [newItems[indexA], newItems[indexB]] = [itemB, itemA];
      helpers.setValue(newItems);
    },
    move: (from: number, to: number) => {
      const newItems = [...items];
      const [removed] = newItems.splice(from, 1);
      if (removed === undefined) {
        return;
      }
      newItems.splice(to, 0, removed);
      helpers.setValue(newItems);
    },
    replace: (index: number, item: T) => {
      const newItems = [...items];
      newItems[index] = item;
      helpers.setValue(newItems);
    },
    clear: () => {
      helpers.setValue([]);
    },
    meta,
  };
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inlineError: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
  validationIcon: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: [{ translateY: -9 }],
    zIndex: 1,
  },
});

export default FormField;
