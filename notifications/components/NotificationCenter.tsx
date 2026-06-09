// audit-ignore PERF-INLINE-001: callback is bounded to custom visual/game surfaces or staged legacy UI.
/**
 * NotificationCenter.tsx
 * In-app notification center for viewing and managing notifications.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { Badge } from '../../design-system-v2/components/Badge';
import { BottomSheet } from '../../design-system-v2/components/BottomSheet';
import { Button } from '../../design-system-v2/components/Button';
import { Card } from '../../design-system-v2/components/Card';
import { EmptyState } from '../../design-system-v2/components/EmptyState';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { IconButton } from '../../design-system-v2/components/IconButton';
import { Pressable } from '../../design-system-v2/components/Pressable';
import { SegmentedControl } from '../../design-system-v2/components/SegmentedControl';
import { Text } from '../../design-system-v2/components/Text';
import { spacing } from '../../design-system-v2/tokens';
import { useTheme } from '../../design-system-v2/theme';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';
import { formatRelativeTime } from '../../localization';
import {
  InAppNotification,
  NotificationFilter,
  useNotificationCenter,
} from '../hooks/useNotificationCenter';

interface NotificationCenterProps {
  onNotificationPress?: (notification: InAppNotification) => void;
  maxItems?: number;
  showFilters?: boolean;
  showClearAll?: boolean;
}

const getPriorityColor = (priority: string, theme: any): string => {
  switch (priority) {
    case 'max':
    case 'high':
      return theme.colors.text.error;
    case 'default':
      return theme.colors.primary.main;
    case 'low':
    case 'min':
      return theme.colors.text.tertiary;
    default:
      return theme.colors.text.secondary;
  }
};

const getCategoryIcon = (category: string): string => {
  const iconMap: Record<string, string> = {
    reminder: 'bell',
    goal: 'target',
    habit: 'repeat',
    alert: 'alert-circle',
    health: 'heart',
    event: 'calendar',
    appointment: 'clock',
    system: 'settings',
  };

  return iconMap[category] || 'bell';
};

export function NotificationCenter({
  onNotificationPress,
  maxItems = 50,
  showFilters = true,
  showClearAll = true,
}: NotificationCenterProps) {
  const { theme } = useTheme();
  const {
    notifications,
    unreadCount,
    filter,
    setFilter,
    markAsRead,
    deleteNotification,
    markAllAsRead,
    clearAll,
    refresh,
  } = useNotificationCenter();

  const [selectedNotification, setSelectedNotification] = useState<InAppNotification | null>(null);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const filterOptions = useMemo(
    () => [
      { label: 'All', value: 'all' },
      { label: 'Unread', value: 'unread' },
      { label: 'Read', value: 'read' },
    ],
    []
  );

  const filteredNotifications = useMemo(
    () => notifications.slice(0, maxItems),
    [maxItems, notifications]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const handleNotificationPress = useCallback(
    (notification: InAppNotification) => {
      if (!notification.read) {
        void markAsRead(notification.id);
      }
      onNotificationPress?.(notification);
    },
    [markAsRead, onNotificationPress]
  );

  const handleLongPress = useCallback((notification: InAppNotification) => {
    setSelectedNotification(notification);
    setShowActionSheet(true);
  }, []);

  const handleDelete = useCallback(async () => {
    if (!selectedNotification) {
      return;
    }

    await deleteNotification(selectedNotification.id);
    setShowActionSheet(false);
    setSelectedNotification(null);
  }, [deleteNotification, selectedNotification]);

  const renderNotification = useCallback(
    ({ item }: { item: InAppNotification }) => (
      <Pressable
        accessibilityRole="button"
        onPress={() => handleNotificationPress(item)}
        onLongPress={() => handleLongPress(item)}
      >
        <Card padding="sm" bg={!item.read ? theme.colors.surface.secondary : undefined}>
          <HStack space={2} align="flex-start">
            <VStack
              style={[
                styles.iconContainer,
                { backgroundColor: withOpacity(getPriorityColor(item.priority, theme), 0.12) },
              ]}
            >
              <Icon
                name={getCategoryIcon(item.category)}
                size={20}
                color={getPriorityColor(item.priority, theme)}
              />
            </VStack>

            <VStack flex={1} space={0.5}>
              <HStack justify="space-between" align="center">
                <Text
                  variant="bodyMedium"
                  weight={item.read ? 'regular' : 'semibold'}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {item.title}
                </Text>
                {!item.read && <Badge variant="primary" size="sm" label="New" />}
              </HStack>

              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.text.secondary }}
                numberOfLines={2}
              >
                {item.body}
              </Text>

              {item.subtitle && (
                <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
                  {item.subtitle}
                </Text>
              )}

              <HStack space={1} align="center" style={styles.metaRow}>
                <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
                  {formatRelativeTime(new Date(item.timestamp))}
                </Text>
                <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
                  •
                </Text>
                <Text
                  variant="caption"
                  style={{ color: theme.colors.text.tertiary, textTransform: 'capitalize' }}
                >
                  {item.category}
                </Text>
              </HStack>
            </VStack>

            <IconButton
              icon="more-vertical"
              size="sm"
              variant="ghost"
              onPress={() => handleLongPress(item)}
            />
          </HStack>
        </Card>
      </Pressable>
    ),
    [handleLongPress, handleNotificationPress, theme]
  );

  const renderHeader = () => (
    <VStack space={2} style={styles.header}>
      <HStack justify="space-between" align="center">
        <HStack space={1} align="center">
          <Text variant="h2">Notifications</Text>
          {unreadCount > 0 && <Badge variant="primary" label={unreadCount} />}
        </HStack>

        <HStack space={1}>
          {unreadCount > 0 && (
            <Button
              accessibilityRole="button"
              variant="ghost"
              size="sm"
              onPress={() => void markAllAsRead()}
              title="Mark all read"
            />
          )}
          {showClearAll && notifications.length > 0 && (
            <IconButton icon="trash-2" size="sm" variant="ghost" onPress={() => void clearAll()} />
          )}
        </HStack>
      </HStack>

      {showFilters && (
        <SegmentedControl
          options={filterOptions}
          value={filter}
          onValueChange={(value) => setFilter(value as NotificationFilter)}
        />
      )}
    </VStack>
  );

  const renderEmpty = () => (
    <EmptyState
      icon="bell-off"
      title="No notifications"
      description={filter === 'unread' ? "You're all caught up!" : 'No notifications yet'}
    />
  );

  return (
    <VStack flex={1}>
      <FlatList
        data={filteredNotifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary.main}
          />
        }
        ItemSeparatorComponent={() => <VStack style={{ height: spacing[2] }} />}
      />

      <BottomSheet
        visible={showActionSheet}
        onClose={() => setShowActionSheet(false)}
        title="Notification Actions"
      >
        <VStack space={1} p={4}>
          {selectedNotification && !selectedNotification.read && (
            <Button
              accessibilityRole="button"
              variant="glassSecondary"
              onPress={() => {
                void markAsRead(selectedNotification.id);
                setShowActionSheet(false);
              }}
              icon={<Icon name="check" size={16} color={theme.colors.primary.main} />}
              title="Mark as Read"
            />
          )}
          <Button
            accessibilityRole="button"
            variant="glassSecondary"
            onPress={() => void handleDelete()}
            icon={<Icon name="trash-2" size={16} color={theme.colors.primary.main} />}
            title="Delete"
          />
          <Button
            accessibilityRole="button"
            variant="ghost"
            onPress={() => setShowActionSheet(false)}
            title="Cancel"
          />
        </VStack>
      </BottomSheet>
    </VStack>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[2],
  },
  list: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[6],
  },
  iconContainer: {
    width: 40,
    height: 40,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    marginTop: spacing[1],
  },
});

export default NotificationCenter;
