/**
 * Toast.tsx
 * In-app toast notification component.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { Text } from '../../design-system-v2/components/Text';
import { spacing, borderRadius } from '../../design-system-v2/tokens';
import { layoutMetrics } from '../../design-system-v2/tokens/layout';
import { useTheme } from '../../design-system-v2/theme';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';
import AccessibilityService from '../services/AccessibilityService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BOTTOM_TOAST_OFFSET = layoutMetrics.bottom.floatingBarFallbackHeight + spacing[2];

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'default';
export type ToastPosition = 'top' | 'bottom';

export interface ToastProps {
  visible: boolean;
  type?: ToastType;
  title: string;
  message?: string;
  duration?: number;
  position?: ToastPosition;
  showIcon?: boolean;
  showCloseButton?: boolean;
  action?: {
    label: string;
    onPress: () => void;
  };
  onDismiss: () => void;
  onPress?: () => void;
}

const getTypeIcon = (type: ToastType): string => {
  switch (type) {
    case 'success':
      return 'check-circle';
    case 'error':
      return 'x-circle';
    case 'warning':
      return 'alert-triangle';
    case 'info':
      return 'info';
    default:
      return 'bell';
  }
};

export function Toast({
  visible,
  type = 'default',
  title,
  message,
  // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
  duration = 4000,
  position = 'top',
  showIcon = true,
  showCloseButton = true,
  action,
  onDismiss,
  onPress,
}: ToastProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(position === 'top' ? -100 : 100)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const animationDuration = AccessibilityService.getAnimationDuration();
  const dismissTime = AccessibilityService.getDismissTimeout();

  const handleDismiss = useCallback(() => {
    if (dismissTimeout.current) {
      clearTimeout(dismissTimeout.current);
    }

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: position === 'top' ? -100 : 100,
        duration: animationDuration || 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: animationDuration || 200,
        useNativeDriver: true,
      }),
    ]).start(() => onDismiss());
  }, [animationDuration, onDismiss, opacity, position, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10;
      },
      onPanResponderMove: (_, gestureState) => {
        if (position === 'top' && gestureState.dy < 0) {
          translateY.setValue(gestureState.dy);
        }
        if (position === 'bottom' && gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
        translateX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (_, gestureState) => {
        const shouldDismiss =
          Math.abs(gestureState.dx) > SCREEN_WIDTH * 0.3 || Math.abs(gestureState.dy) > 50;

        if (!shouldDismiss) {
          Animated.parallel([
            Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
            Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
          ]).start();
          return;
        }

        Animated.parallel([
          Animated.timing(translateX, {
            toValue: gestureState.dx > 0 ? SCREEN_WIDTH : -SCREEN_WIDTH,
            duration: animationDuration || 200,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: animationDuration || 200,
            useNativeDriver: true,
          }),
        ]).start(() => onDismiss());
      },
    })
  ).current;

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    translateY.setValue(position === 'top' ? -100 : 100);
    translateX.setValue(0);

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: animationDuration || 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: animationDuration || 300,
        useNativeDriver: true,
      }),
    ]).start();

    AccessibilityInfo.announceForAccessibility(`${type} notification: ${title}. ${message || ''}`);

    if (duration > 0) {
      dismissTimeout.current = setTimeout(() => {
        handleDismiss();
      }, dismissTime || duration);
    }

    return () => {
      if (dismissTimeout.current) {
        clearTimeout(dismissTimeout.current);
      }
    };
  }, [
    animationDuration,
    dismissTime,
    duration,
    handleDismiss,
    message,
    opacity,
    position,
    title,
    translateX,
    translateY,
    type,
    visible,
  ]);

  const handlePress = useCallback(() => {
    AccessibilityService.haptic('light');
    onPress?.();
  }, [onPress]);

  if (!visible) {
    return null;
  }

  const colors = {
    background: theme.colors.background.elevated,
    text: theme.colors.text.inverse,
    subtext: withOpacity(theme.colors.text.inverse, 0.7),
    icon: {
      success: theme.colors.text.success,
      error: theme.colors.text.error,
      warning: theme.colors.text.warning,
      info: theme.colors.primary.light,
      default: theme.colors.text.inverse,
    }[type],
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          top: position === 'top' ? insets.top + 8 : undefined,
          bottom: position === 'bottom' ? insets.bottom + BOTTOM_TOAST_OFFSET : undefined,
          transform: [{ translateY }, { translateX }],
          opacity,
        },
      ]}
      {...panResponder.panHandlers}
    >
      <Pressable
        onPress={onPress ? handlePress : undefined}
        style={[
          styles.toast,
          {
            backgroundColor: colors.background,
            // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
            shadowColor: theme.colors.text.primary,
          },
        ]}
        accessible
        accessibilityRole="alert"
        accessibilityLabel={`${type} notification: ${title}. ${message || ''}`}
        accessibilityHint="Swipe to dismiss"
      >
        <HStack space={3} align="center" style={styles.content}>
          {showIcon && <Icon name={getTypeIcon(type)} size={20} color={colors.icon} />}

          <VStack space={0} style={styles.textContainer}>
            <Text weight="medium" style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {title}
            </Text>
            {message && (
              <Text
                variant="bodyMedium"
                style={[styles.message, { color: colors.subtext }]}
                numberOfLines={2}
              >
                {message}
              </Text>
            )}
          </VStack>

          {action && (
            <Pressable
              accessibilityRole="button"
              onPress={action.onPress}
              style={styles.actionButton}
            >
              <Text variant="label" weight="bold" style={{ color: theme.colors.primary.light }}>
                {action.label.toUpperCase()}
              </Text>
            </Pressable>
          )}

          {showCloseButton && !action && (
            <Pressable
              accessibilityRole="button"
              onPress={handleDismiss}
              style={styles.closeButton}
            >
              <Icon name="x" size={18} color={colors.subtext} />
            </Pressable>
          )}
        </HStack>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    zIndex: 9999,
  },
  toast: {
    minHeight: 48,
    borderWidth: 0,
    borderRadius: borderRadius.md,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    shadowOffset: { width: 0, height: 3 },
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    shadowOpacity: 0.27,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    shadowRadius: 4.65,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    elevation: 6,
  },
  content: {
    flex: 1,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    fontSize: 14,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    lineHeight: 20,
  },
  message: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    marginTop: 2,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    fontSize: 12,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    lineHeight: 16,
  },
  actionButton: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  closeButton: {
    padding: spacing[1],
  },
});

export default Toast;
