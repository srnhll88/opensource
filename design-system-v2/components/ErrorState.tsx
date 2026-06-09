/**
 * ErrorState Component
 *
 * Displays error states with retry functionality
 * Consistent error UI across all screens
 *
 * Features:
 * - Token-compliant dimensions and colors
 * - Entrance animations (FadeIn + ZoomIn)
 * - Subtle icon breathing pulse
 * - 3 size variants (small, medium, large)
 *
 * @version 2.0.0 - Token Compliant + Animated
 * @updated 2026-02-14
 */

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Reanimated, {
  FadeIn,
  ZoomIn,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { useTheme } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';
import { iconSize } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface ErrorStateProps {
  /** Error title */
  title?: string;
  /** Error message to display */
  message: string;
  /** Error code for technical reference */
  errorCode?: string;
  /** Icon name (Feather icon) */
  icon?: string;
  /** Whether retry is available */
  canRetry?: boolean;
  /** Retry button label */
  retryLabel?: string;
  /** Called when retry is pressed */
  onRetry?: () => void;
  /** Secondary action label */
  secondaryLabel?: string;
  /** Called when secondary action is pressed */
  onSecondary?: () => void;
  /** Whether the component is in loading state (retrying) */
  isRetrying?: boolean;
  /** Size variant */
  size?: 'small' | 'medium' | 'large';
  /** Whether to show technical error code */
  showErrorCode?: boolean;
}

// ============================================================================
// SIZE CONFIG (Token-based)
// ============================================================================

const SIZE_CONFIG = {
  small: { icon: iconSize['3xl'], padding: spacing[4], gap: spacing[2] },
  medium: { icon: iconSize['5xl'], padding: spacing[6], gap: spacing[3] },
  large: { icon: iconSize['6xl'], padding: spacing[8], gap: spacing[4] },
};

// ============================================================================
// COMPONENT
// ============================================================================

export function ErrorState({
  title = 'Something went wrong',
  message,
  errorCode,
  icon = 'alert-circle',
  canRetry = true,
  retryLabel = 'Try Again',
  onRetry,
  secondaryLabel,
  onSecondary,
  isRetrying = false,
  size = 'medium',
  showErrorCode = false,
}: ErrorStateProps) {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const sizeConfig = SIZE_CONFIG[size];
  const shouldAnimate = !reducedMotion && !screenReader;

  // Breathing pulse animation for icon
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (shouldAnimate) {
      pulseScale.value = withRepeat(
        withSequence(withTiming(1.05, { duration: 1500 }), withTiming(1, { duration: 1500 })),
        -1,
        true
      );
    } else {
      pulseScale.value = 1;
    }
  }, [pulseScale, shouldAnimate]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <Reanimated.View
      entering={shouldAnimate ? FadeIn.duration(300) : undefined}
      style={[
        styles.container,
        {
          padding: sizeConfig.padding,
          backgroundColor: theme.colors.surface.primary,
          borderColor: theme.colors.border.primary,
        },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {/* Icon */}
      <Reanimated.View
        entering={shouldAnimate ? ZoomIn.springify().damping(12) : undefined}
        style={[
          styles.iconContainer,
          {
            width: sizeConfig.icon * 1.5,
            height: sizeConfig.icon * 1.5,
            borderRadius: (sizeConfig.icon * 1.5) / 2,
            backgroundColor: withOpacity(theme.colors.semantic.error, 0.08),
          },
          pulseStyle,
        ]}
      >
        <Icon name={icon as any} size={sizeConfig.icon} color={theme.colors.semantic.error} />
      </Reanimated.View>

      {/* Title */}
      <Text
        variant={size === 'small' ? 'body' : 'h4'}
        weight="bold"
        color={theme.colors.text.primary}
        align="center"
        style={{ marginTop: sizeConfig.gap }}
      >
        {title}
      </Text>

      {/* Message */}
      <Text
        variant={size === 'small' ? 'caption' : 'body'}
        color={theme.colors.text.secondary}
        align="center"
        style={{ marginTop: Math.round(sizeConfig.gap / 2) }}
      >
        {message}
      </Text>

      {/* Error Code (for debugging) */}
      {showErrorCode && errorCode && (
        <Text
          variant="caption"
          color={theme.colors.text.tertiary}
          align="center"
          style={{ marginTop: spacing[1] }}
        >
          Error: {errorCode}
        </Text>
      )}

      {/* Actions */}
      {(canRetry || secondaryLabel) && (
        <View style={[styles.actions, { marginTop: Math.round(sizeConfig.gap * 1.5) }]}>
          {canRetry && onRetry && (
            <Button
              variant="primary"
              size={size === 'small' ? 'sm' : 'md'}
              onPress={onRetry}
              accessibilityRole="button"
              loading={isRetrying}
              disabled={isRetrying}
              icon={<Icon name="refresh-cw" size={iconSize.md} color={theme.colors.text.inverse} />}
            >
              {retryLabel}
            </Button>
          )}

          {secondaryLabel && onSecondary && (
            <Button
              variant="ghost"
              size={size === 'small' ? 'sm' : 'md'}
              onPress={onSecondary}
              accessibilityRole="button"
              style={{ marginTop: spacing[2] }}
            >
              {secondaryLabel}
            </Button>
          )}
        </View>
      )}
    </Reanimated.View>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    margin: spacing[4],
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    alignItems: 'center',
    width: '100%',
  },
});

export default ErrorState;
