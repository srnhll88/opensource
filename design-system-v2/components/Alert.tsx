/**
 * Design System V2 - Alert Component
 *
 * Animated alert/notification banner.
 *
 * Features:
 * - Semantic colors (success, warning, error, info)
 * - Animated entry (Fade/Slide)
 * - Icon support
 * - Closable
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Reanimated, { FadeIn, FadeOut, Layout } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, touchTargets } from '../tokens';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  message?: string;
  icon?: IconName;
  closable?: boolean;
  onClose?: () => void;
  style?: any;
}

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  message,
  icon,
  closable = false,
  onClose,
  style,
}) => {
  const { theme } = useTheme();
  const { light } = useHaptic();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimate = !reducedMotion && !screenReader;
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const handleClose = () => {
    light();
    setVisible(false);
    onClose?.();
  };

  const getThemeStyles = () => {
    const semantic = theme.colors.semantic;
    switch (variant) {
      case 'success':
        return {
          bg: semantic.successSurface,
          border: semantic.success,
          text: theme.colors.text.primary,
          iconColor: semantic.success,
          defaultIcon: 'check-circle' as const,
        };
      case 'warning':
        return {
          bg: semantic.warningSurface,
          border: semantic.warning,
          text: theme.colors.text.primary,
          iconColor: semantic.warning,
          defaultIcon: 'alert-triangle' as const,
        };
      case 'error':
        return {
          bg: semantic.errorSurface,
          border: semantic.error,
          text: theme.colors.text.primary,
          iconColor: semantic.error,
          defaultIcon: 'alert-octagon' as const,
        };
      case 'info':
      default:
        return {
          bg: semantic.infoSurface,
          border: semantic.info,
          text: theme.colors.text.primary,
          iconColor: semantic.info,
          defaultIcon: 'info' as const,
        };
    }
  };

  const stylesConfig = getThemeStyles();

  return (
    <Reanimated.View
      entering={shouldAnimate ? FadeIn : undefined}
      exiting={shouldAnimate ? FadeOut : undefined}
      layout={shouldAnimate ? Layout.springify() : undefined}
      style={[
        styles.container,
        {
          backgroundColor: stylesConfig.bg,
          borderLeftColor: stylesConfig.border,
          borderRadius: borderRadius.lg,
          padding: spacing[4],
          marginBottom: spacing[4],
        },
        style,
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.iconContainer}>
        <Icon name={icon || stylesConfig.defaultIcon} size="md" color={stylesConfig.iconColor} />
      </View>
      <View style={styles.content}>
        {title && (
          <Text variant="bodyBold" style={{ color: stylesConfig.text, marginBottom: 4 }}>
            {title}
          </Text>
        )}
        {message && (
          <Text variant="bodySmall" style={{ color: stylesConfig.text }}>
            {message}
          </Text>
        )}
      </View>
      {closable && (
        <TouchableOpacity
          onPress={handleClose}
          style={[
            styles.closeButton,
            { minWidth: touchTargets.minimum, minHeight: touchTargets.minimum },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Dismiss alert"
          accessibilityHint="Closes this alert"
        >
          <Icon name="x" size="sm" color={theme.colors.text.tertiary} />
        </TouchableOpacity>
      )}
    </Reanimated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderLeftWidth: 4,
    alignItems: 'flex-start',
  },
  iconContainer: {
    marginRight: 12,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  closeButton: {
    marginLeft: 12,
    marginTop: 2,
  },
});

export default Alert;
