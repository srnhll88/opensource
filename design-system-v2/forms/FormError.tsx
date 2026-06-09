/**
 * FormError - Error display component
 *
 * Displays field and form-level errors with accessible error announcements.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.2.0
 * @updated 2026-03-08
 */

import React, { useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Animated,
  AccessibilityRole,
  Pressable,
} from 'react-native';
import { Text } from '../components/Text';
import { Icon } from '../components/Icon';
import { useTheme } from '../theme';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { borderWidth, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// Types
export type ErrorVariant = 'default' | 'inline' | 'toast' | 'banner';

export interface ErrorProps {
  error?: string | string[] | null;
  errors?: string[];
  style?: TextStyle | ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
  showIcon?: boolean;
  animate?: boolean;
  announceErrors?: boolean;
  accessibilityRole?: AccessibilityRole;
  variant?: ErrorVariant;
}

/**
 * FormError Component
 */
export function FormError({
  error,
  errors,
  style,
  textStyle,
  icon,
  showIcon = true,
  animate = true,
  announceErrors = true,
  accessibilityRole = 'alert',
  variant = 'default',
}: ErrorProps) {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { warning } = useHaptic();

  const allErrors = useMemo(() => {
    const errorList: string[] = [];

    if (error) {
      if (Array.isArray(error)) {
        errorList.push(...error.filter(Boolean));
      } else {
        errorList.push(error);
      }
    }

    if (errors) {
      errorList.push(...errors.filter(Boolean));
    }

    return Array.from(new Set(errorList.map((item) => String(item || '').trim()).filter(Boolean)));
  }, [error, errors]);

  const fadeAnim = React.useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateYAnim = React.useRef(new Animated.Value(reduceMotion ? 0 : -4)).current;
  const previousCount = React.useRef(0);

  useEffect(() => {
    if (allErrors.length === 0) {
      previousCount.current = 0;
      fadeAnim.setValue(reduceMotion ? 1 : 0);
      translateYAnim.setValue(reduceMotion ? 0 : -4);
      return;
    }

    if (!reduceMotion && animate) {
      fadeAnim.setValue(0);
      translateYAnim.setValue(-4);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: theme.animations.durations.fast,
          useNativeDriver: true,
        }),
        Animated.timing(translateYAnim, {
          toValue: 0,
          duration: theme.animations.durations.fast,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(1);
      translateYAnim.setValue(0);
    }

    if (announceErrors && allErrors.length > 0 && previousCount.current !== allErrors.length) {
      if (!screenReader) {
        warning();
      }
      announceAccessibility(allErrors.join('. '), { queue: true });
    }

    previousCount.current = allErrors.length;
  }, [
    allErrors,
    announceErrors,
    animate,
    fadeAnim,
    reduceMotion,
    screenReader,
    theme.animations.durations.fast,
    translateYAnim,
    warning,
  ]);

  if (allErrors.length === 0) {
    return null;
  }

  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case 'inline':
        return {
          backgroundColor: 'transparent',
          paddingHorizontal: 0,
          paddingVertical: 0,
        };
      case 'toast':
        return {
          position: 'absolute',
          bottom: theme.spacing[5],
          left: theme.spacing[5],
          right: theme.spacing[5],
          backgroundColor: theme.colors.semantic.error,
          borderRadius: theme.borderRadius.lg,
          padding: theme.spacing[3],
          ...theme.shadows.md,
        };
      case 'banner':
        return {
          backgroundColor: withOpacity(theme.colors.semantic.error, 0.08),
          borderLeftWidth: borderWidth.thick,
          borderLeftColor: theme.colors.semantic.error,
          borderRadius: theme.borderRadius.md,
          padding: theme.spacing[3],
          marginVertical: theme.spacing[2],
        };
      default:
        return {
          backgroundColor: withOpacity(theme.colors.semantic.error, 0.06),
          borderRadius: theme.borderRadius.md,
          paddingHorizontal: theme.spacing[3],
          paddingVertical: theme.spacing[2],
        };
    }
  };

  const variantStyles = getVariantStyles();
  const isMultiple = allErrors.length > 1;
  const isToast = variant === 'toast';
  const textColor = isToast ? theme.colors.primary.contrast : theme.colors.semantic.error;

  return (
    <Animated.View
      style={[
        styles.container,
        { marginTop: theme.spacing[1] },
        variantStyles,
        {
          opacity: fadeAnim,
          transform: [{ translateY: translateYAnim }],
        },
        style as any,
      ]}
      accessibilityRole={accessibilityRole}
      accessibilityLiveRegion="polite"
    >
      {showIcon ? (
        <View style={{ marginRight: theme.spacing[2], marginTop: 2 }} accessible={false}>
          {icon || <Icon name="alert-circle" size="sm" color={textColor} />}
        </View>
      ) : null}

      <View style={styles.content}>
        {isMultiple ? (
          <View>
            {allErrors.map((err, index) => (
              <View
                key={`${err}-${index}`}
                style={[
                  styles.errorItem,
                  index < allErrors.length - 1 && { marginBottom: theme.spacing[1] },
                ]}
              >
                <Text variant="caption" color={textColor} style={{ marginRight: theme.spacing[2] }}>
                  •
                </Text>
                <Text variant="caption" color={textColor} style={[styles.errorText, textStyle]}>
                  {err}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text variant="caption" color={textColor} style={[styles.errorText, textStyle]}>
            {allErrors[0]}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

/**
 * FormSummaryError - Display form-level errors
 */
export interface SummaryErrorProps {
  errors: Record<string, string | string[]>;
  title?: string;
  showFieldNames?: boolean;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  errorStyle?: TextStyle;
  onFieldPress?: (fieldName: string) => void;
}

export function FormSummaryError({
  errors,
  title = 'Please correct the following errors:',
  showFieldNames = true,
  style,
  titleStyle,
  errorStyle,
  onFieldPress,
}: SummaryErrorProps) {
  const { theme } = useTheme();
  const errorEntries = Object.entries(errors).filter(([, value]) => value);

  if (errorEntries.length === 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.summaryContainer,
        {
          backgroundColor: withOpacity(theme.colors.semantic.error, 0.06),
          borderWidth: borderWidth.thin,
          borderColor: withOpacity(theme.colors.semantic.error, 0.35),
          borderRadius: theme.borderRadius.lg,
          padding: theme.spacing[3],
          marginBottom: theme.spacing[4],
        },
        style,
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {title ? (
        <Text
          variant="body"
          color={theme.colors.semantic.error}
          style={[{ fontWeight: '600', marginBottom: theme.spacing[2] }, titleStyle]}
        >
          {title}
        </Text>
      ) : null}

      {errorEntries.map(([fieldName, fieldError]) => {
        const errorMessages = Array.isArray(fieldError) ? fieldError : [fieldError];

        return errorMessages.map((message, index) => (
          <Pressable
            key={`${fieldName}-${index}`}
            style={({ pressed }) => [
              styles.summaryItem,
              {
                minHeight: onFieldPress ? touchTargets.minimum : undefined,
                borderRadius: theme.borderRadius.md,
                marginBottom: theme.spacing[1],
                paddingVertical: theme.spacing[1],
                paddingHorizontal: onFieldPress ? theme.spacing[1] : 0,
                backgroundColor:
                  onFieldPress && pressed
                    ? withOpacity(theme.colors.semantic.error, 0.08)
                    : 'transparent',
              },
            ]}
            onPress={() => onFieldPress?.(fieldName)}
            disabled={!onFieldPress}
            accessibilityRole={onFieldPress ? 'button' : undefined}
            accessibilityLabel={showFieldNames ? `${fieldName}: ${message}` : message}
          >
            <Text
              variant="caption"
              color={theme.colors.semantic.error}
              style={{ marginRight: theme.spacing[2] }}
            >
              •
            </Text>
            <Text
              variant="body"
              color={theme.colors.semantic.error}
              style={[styles.errorText, errorStyle]}
            >
              {showFieldNames ? (
                <Text style={{ fontWeight: '600', textTransform: 'capitalize' }}>
                  {fieldName}:{' '}
                </Text>
              ) : null}
              {message}
            </Text>
          </Pressable>
        ));
      })}
    </View>
  );
}

/**
 * InlineError - Simple inline error for custom implementations
 */
export interface InlineErrorProps {
  error?: string;
  style?: TextStyle;
}

export function InlineError({ error, style }: InlineErrorProps) {
  const { theme } = useTheme();

  if (!error) return null;

  return (
    <Text
      variant="caption"
      color={theme.colors.semantic.error}
      style={[{ marginTop: theme.spacing[1] }, style]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {error}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  content: {
    flex: 1,
  },
  errorItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  errorText: {
    flex: 1,
  },
  summaryContainer: {},
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
});
