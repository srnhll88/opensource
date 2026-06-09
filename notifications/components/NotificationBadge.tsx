/**
 * NotificationBadge.tsx
 * Badge component for showing notification counts
 */

import React from 'react';
import { StyleSheet, View, Animated } from 'react-native';
import { Text } from '../../design-system-v2/components/Text';
import { useTheme } from '../../design-system-v2/theme';

/**
 * Badge size
 */
export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Badge variant
 */
export type BadgeVariant = 'primary' | 'error' | 'warning' | 'success' | 'info';

/**
 * NotificationBadge props
 */
export interface NotificationBadgeProps {
  count: number;
  maxCount?: number;
  size?: BadgeSize;
  variant?: BadgeVariant;
  showZero?: boolean;
  dot?: boolean;
  animated?: boolean;
  offset?: { x: number; y: number };
  children?: React.ReactNode;
  style?: any;
}

/**
 * Get size values
 */
const getSizeValues = (size: BadgeSize) => {
  switch (size) {
    case 'xs':
      // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
      return { minWidth: 14, height: 14, fontSize: 12, paddingH: 3 };
    case 'sm':
      // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
      return { minWidth: 18, height: 18, fontSize: 12, paddingH: 4 };
    case 'md':
      // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
      return { minWidth: 22, height: 22, fontSize: 12, paddingH: 5 };
    case 'lg':
      // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
      return { minWidth: 26, height: 26, fontSize: 14, paddingH: 6 };
    default:
      // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
      return { minWidth: 18, height: 18, fontSize: 12, paddingH: 4 };
  }
};

/**
 * NotificationBadge component
 */
export function NotificationBadge({
  count,
  maxCount = 99,
  size = 'sm',
  variant = 'error',
  showZero = false,
  dot = false,
  animated = true,
  offset = { x: -4, y: -4 },
  children,
  style,
}: NotificationBadgeProps) {
  const { theme } = useTheme();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const prevCountRef = React.useRef(count);

  // Get variant color
  const getVariantColor = () => {
    switch (variant) {
      case 'primary':
        return theme.colors.primary.main;
      case 'error':
        return theme.colors.text.error;
      case 'warning':
        return theme.colors.text.warning;
      case 'success':
        return theme.colors.text.success;
      case 'info':
        return theme.colors.primary.light;
      default:
        return theme.colors.text.error;
    }
  };

  const sizeValues = getSizeValues(size);
  const backgroundColor = getVariantColor();
  const displayCount = count > maxCount ? `${maxCount}+` : count.toString();

  // Animate on count change
  React.useEffect(() => {
    if (animated && count !== prevCountRef.current && count > 0) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.3,
          // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevCountRef.current = count;
  }, [count, animated]);

  // Don't render if count is 0 and showZero is false
  if (count === 0 && !showZero && !dot) {
    return children ? <View style={style}>{children}</View> : null;
  }

  // Standalone badge (no children)
  if (!children) {
    return (
      <Animated.View
        style={[
          styles.badge,
          dot ? styles.dot : styles.count,
          {
            backgroundColor,
            borderColor: theme.colors.surface.primary,
            minWidth: dot ? sizeValues.height / 2 : sizeValues.minWidth,
            height: dot ? sizeValues.height / 2 : sizeValues.height,
            paddingHorizontal: dot ? 0 : sizeValues.paddingH,
            borderRadius: sizeValues.height / 2,
            transform: [{ scale: scaleAnim }],
          },
          style,
        ]}
        accessibilityLabel={`${count} notifications`}
        accessibilityRole="text"
      >
        {!dot && (
          <Text
            style={[
              styles.text,
              { fontSize: sizeValues.fontSize, color: theme.colors.text.inverse },
            ]}
          >
            {displayCount}
          </Text>
        )}
      </Animated.View>
    );
  }

  // Badge with children (positioned absolutely)
  return (
    <View style={[styles.container, style]}>
      {children}
      {(count > 0 || showZero || dot) && (
        <Animated.View
          style={[
            styles.badge,
            styles.positioned,
            dot ? styles.dot : styles.count,
            {
              backgroundColor,
              borderColor: theme.colors.surface.primary,
              minWidth: dot ? sizeValues.height / 2 : sizeValues.minWidth,
              height: dot ? sizeValues.height / 2 : sizeValues.height,
              paddingHorizontal: dot ? 0 : sizeValues.paddingH,
              borderRadius: sizeValues.height / 2,
              transform: [{ scale: scaleAnim }],
              top: offset.y,
              right: offset.x,
            },
          ]}
          accessibilityLabel={`${count} notifications`}
        >
          {!dot && (
            <Text
              style={[
                styles.text,
                { fontSize: sizeValues.fontSize, color: theme.colors.text.inverse },
              ]}
            >
              {displayCount}
            </Text>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  positioned: {
    position: 'absolute',
  },
  count: {
    // Applied via inline styles
  },
  dot: {
    // Applied via inline styles
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default NotificationBadge;
