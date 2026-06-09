/**
 * NotificationCard.tsx
 * Reusable notification card component for displaying notifications.
 */

import React, { useCallback } from 'react';
import { Animated, StyleSheet, Pressable } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Badge } from '../../design-system-v2/components/Badge';
import { Card } from '../../design-system-v2/components/Card';
import { Icon } from '../../design-system-v2/components/Icon';
import { IconButton } from '../../design-system-v2/components/IconButton';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Text } from '../../design-system-v2/components/Text';
import { spacing, borderRadius } from '../../design-system-v2/tokens';
import { useTheme } from '../../design-system-v2/theme';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';
import { formatRelativeTime } from '../../localization';
import AccessibilityService from '../services/AccessibilityService';

export type NotificationCardPriority = 'high' | 'default' | 'low';

export interface NotificationCardProps {
  id: string;
  title: string;
  body: string;
  category?: string;
  timestamp: Date | number;
  isRead?: boolean;
  priority?: NotificationCardPriority;
  icon?: string;
  imageUrl?: string;
  actionLabel?: string;
  onPress?: () => void;
  onDismiss?: () => void;
  onAction?: () => void;
  onMarkRead?: () => void;
  showSwipeActions?: boolean;
  showTimestamp?: boolean;
  showCategory?: boolean;
  compact?: boolean;
}

const getCategoryIcon = (category?: string): string => {
  switch (category?.toLowerCase()) {
    case 'reminder':
      return 'bell';
    case 'task':
      return 'check-square';
    case 'goal':
      return 'target';
    case 'habit':
      return 'repeat';
    case 'message':
      return 'message-circle';
    case 'alert':
      return 'alert-circle';
    case 'system':
      return 'settings';
    case 'update':
      return 'download';
    default:
      return 'bell';
  }
};

const getPriorityColor = (priority: NotificationCardPriority, theme: any): string => {
  switch (priority) {
    case 'high':
      return theme.colors.text.error;
    case 'low':
      return theme.colors.text.tertiary;
    default:
      return theme.colors.primary.main;
  }
};

export function NotificationCard({
  title,
  body,
  category,
  timestamp,
  isRead = false,
  priority = 'default',
  icon,
  actionLabel,
  onPress,
  onDismiss,
  onAction,
  onMarkRead,
  showSwipeActions = true,
  showTimestamp = true,
  showCategory = true,
  compact = false,
}: NotificationCardProps) {
  const { theme } = useTheme();
  const a11y = AccessibilityService;

  const timestampDate = typeof timestamp === 'number' ? new Date(timestamp) : timestamp;
  const displayIcon = icon || getCategoryIcon(category);
  const priorityColor = getPriorityColor(priority, theme);

  const handlePress = useCallback(() => {
    a11y.haptic('light');
    if (!isRead) {
      onMarkRead?.();
    }
    onPress?.();
  }, [a11y, isRead, onMarkRead, onPress]);

  const handleDismiss = useCallback(() => {
    a11y.haptic('medium');
    onDismiss?.();
  }, [a11y, onDismiss]);

  const handleAction = useCallback(() => {
    a11y.haptic('light');
    onAction?.();
  }, [a11y, onAction]);

  const renderRightActions = (progress: Animated.AnimatedInterpolation<number>) => {
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [64, 0],
    });

    return (
      <Animated.View
        style={[
          styles.swipeAction,
          {
            backgroundColor: theme.colors.text.error,
            transform: [{ translateX: translateX }],
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={handleDismiss}
          style={styles.swipeActionButton}
          accessibilityLabel="Dismiss notification"
        >
          <Icon name="trash-2" size={20} color={theme.colors.text.inverse} />
        </Pressable>
      </Animated.View>
    );
  };

  const renderLeftActions = (progress: Animated.AnimatedInterpolation<number>) => {
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [-64, 0],
    });

    return (
      <Animated.View
        style={[
          styles.swipeAction,
          {
            backgroundColor: theme.colors.text.success,
            transform: [{ translateX: translateX }],
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => onMarkRead?.()}
          style={styles.swipeActionButton}
          accessibilityLabel="Mark as read"
        >
          <Icon name={isRead ? 'eye-off' : 'eye'} size={20} color={theme.colors.text.inverse} />
        </Pressable>
      </Animated.View>
    );
  };

  const cardContent = (
    <Pressable
      accessibilityRole="button"
      onPress={handlePress}
      disabled={!onPress}
      {...a11y.getNotificationA11yProps(title, body, handlePress, handleDismiss)}
    >
      <Card
        mx={4}
        my={compact ? 0.5 : 1}
        p={compact ? 2 : 3}
        accentColor={!isRead ? priorityColor : undefined}
        accentPosition="left"
      >
        <HStack space={2} align="flex-start">
          <VStack
            style={[styles.iconContainer, { backgroundColor: withOpacity(priorityColor, 0.08) }]}
          >
            <Icon name={displayIcon} size={20} color={priorityColor} />
          </VStack>

          <VStack space={0.5} style={styles.content}>
            <HStack justify="space-between" align="center">
              <HStack space={1} align="center" style={styles.titleRow}>
                <Text
                  weight={isRead ? 'regular' : 'semibold'}
                  style={[
                    styles.title,
                    { color: theme.colors.text.primary },
                    compact && styles.titleCompact,
                  ]}
                  numberOfLines={1}
                >
                  {title}
                </Text>
                {!isRead && (
                  <Badge
                    label=""
                    size="sm"
                    variant="primary"
                    style={[styles.unreadDot, { backgroundColor: priorityColor }]}
                  />
                )}
              </HStack>
              {showTimestamp && (
                <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
                  {formatRelativeTime(timestampDate)}
                </Text>
              )}
            </HStack>

            <Text
              variant={compact ? 'caption' : 'bodyMedium'}
              style={[styles.body, { color: theme.colors.text.secondary }]}
              numberOfLines={compact ? 1 : 2}
            >
              {body}
            </Text>

            {showCategory && category && (
              <HStack space={1} align="center" style={styles.metaRow}>
                <Icon
                  name={getCategoryIcon(category)}
                  size={12}
                  color={theme.colors.text.tertiary}
                />
                <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
                  {category}
                </Text>
              </HStack>
            )}

            {actionLabel && onAction && (
              <Pressable
                accessibilityRole="button"
                onPress={handleAction}
                style={styles.actionButton}
              >
                <Text
                  variant="label"
                  weight="semibold"
                  style={{ color: theme.colors.primary.main }}
                >
                  {actionLabel}
                </Text>
              </Pressable>
            )}
          </VStack>

          {!showSwipeActions && onDismiss && (
            <IconButton
              icon="x"
              size="sm"
              variant="ghost"
              onPress={handleDismiss}
              accessibilityLabel="Dismiss"
            />
          )}
        </HStack>
      </Card>
    </Pressable>
  );

  if (showSwipeActions && (onDismiss || onMarkRead)) {
    return (
      <Swipeable
        renderRightActions={onDismiss ? renderRightActions : undefined}
        renderLeftActions={onMarkRead ? renderLeftActions : undefined}
        overshootLeft={false}
        overshootRight={false}
      >
        {cardContent}
      </Swipeable>
    );
  }

  return cardContent;
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 40,
    height: 40,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flex: 1,
    marginRight: spacing[2],
  },
  title: {
    flex: 1,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    fontSize: 15,
  },
  titleCompact: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    fontSize: 14,
  },
  body: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    lineHeight: 18,
  },
  metaRow: {
    marginTop: spacing[1],
  },
  unreadDot: {
    width: spacing[2],
    height: spacing[2],
    minWidth: spacing[2],
    borderRadius: spacing[1],
  },
  actionButton: {
    marginTop: spacing[2],
    alignSelf: 'flex-start',
  },
  swipeAction: {
    width: 64,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  swipeActionButton: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default NotificationCard;
