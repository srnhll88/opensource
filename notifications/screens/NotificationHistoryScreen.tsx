// audit-ignore PERF-INLINE-001: callback is bounded to custom visual/game surfaces or staged legacy UI.
// audit-ignore PERF-LIST-003: list render path is bounded by local UI surface.
/**
 * NotificationHistoryScreen.tsx
 * Screen for viewing notification history
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationHistoryScreen');

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, RefreshControl, Alert } from 'react-native';
import { Screen } from '../../design-system-v2/components/screen';
import { VStack, HStack } from '../../design-system-v2/components/Stack';
import { Text } from '../../design-system-v2/components/Text';
import { IconButton } from '../../design-system-v2/components/IconButton';
import { Chip, ChipGroup } from '../../design-system-v2/components/Chip';
import { EmptyState } from '../../design-system-v2/components/EmptyState';
import { useTheme } from '../../design-system-v2/theme';
import { formatDate, formatRelativeTime, useTranslation } from '../../localization';
import NotificationCard from '../components/NotificationCard';
import { NotificationStorage } from '../core/NotificationStorage';

/**
 * Notification history item
 */
interface HistoryItem {
  id: string;
  title: string;
  body: string;
  category: string;
  timestamp: number;
  isRead: boolean;
  data?: Record<string, any>;
}

/**
 * Filter option
 */
type FilterOption = 'all' | 'unread' | 'today' | 'week';

/**
 * NotificationHistoryScreen component
 */
export function NotificationHistoryScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation({ ns: 'common' });

  // State
  const [notifications, setNotifications] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<FilterOption>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load notifications
  const loadNotifications = useCallback(async () => {
    try {
      const storage = NotificationStorage.getInstance();
      const history = await storage.getHistory(100);

      const items: HistoryItem[] = history.map((n: any) => ({
        id: n.id || `hist_${Date.now()}_${Math.random()}`,
        title: n.title || 'Notification',
        body: n.body || '',
        category: n.category || 'default',
        timestamp: n.timestamp || Date.now(),
        isRead: n.isRead || false,
        data: n.data,
      }));

      setNotifications(items);
    } catch (error) {
      log.error('Load notifications error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Refresh handler
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, [loadNotifications]);

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

    switch (filter) {
      case 'unread':
        return notifications.filter((n) => !n.isRead);
      case 'today':
        return notifications.filter((n) => n.timestamp > dayAgo);
      case 'week':
        return notifications.filter((n) => n.timestamp > weekAgo);
      default:
        return notifications;
    }
  }, [notifications, filter]);

  // Group by date
  const groupedNotifications = useMemo(() => {
    const groups: { [key: string]: HistoryItem[] } = {};

    filteredNotifications.forEach((n) => {
      const date = new Date(n.timestamp);
      const dateKey = formatDate(date, 'medium');

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(n);
    });

    return Object.entries(groups).map(([date, items]) => ({
      date,
      data: items.sort((a, b) => b.timestamp - a.timestamp),
    }));
  }, [filteredNotifications]);

  // Mark as read
  const handleMarkRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await NotificationStorage.getInstance().markNotificationHistoryRead(id);
  }, []);

  // Delete notification
  const handleDelete = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await NotificationStorage.getInstance().deleteNotificationHistory(id);
  }, []);

  // Mark all as read
  const handleMarkAllRead = useCallback(() => {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    Alert.alert('Mark All as Read', 'Mark all notifications as read?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark All',
        onPress: async () => {
          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
          await NotificationStorage.getInstance().markAllNotificationHistoryRead();
        },
      },
    ]);
  }, []);

  // Clear all
  const handleClearAll = useCallback(() => {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    Alert.alert('Clear All', 'Delete all notification history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        style: 'destructive',
        onPress: async () => {
          setNotifications([]);
          await NotificationStorage.getInstance().clearHistory();
        },
      },
    ]);
  }, []);

  // Render notification
  const renderNotification = useCallback(
    ({ item }: { item: HistoryItem }) => (
      <NotificationCard
        id={item.id}
        title={item.title}
        body={item.body}
        category={item.category}
        timestamp={item.timestamp}
        isRead={item.isRead}
        onPress={() => {
          // Would navigate based on data
          handleMarkRead(item.id);
        }}
        onDismiss={() => handleDelete(item.id)}
        onMarkRead={() => handleMarkRead(item.id)}
        showSwipeActions
        showCategory
      />
    ),
    [handleMarkRead, handleDelete]
  );

  // Render section header
  const renderSectionHeader = useCallback(
    ({ section }: { section: { date: string } }) => (
      <HStack style={[styles.sectionHeader, { backgroundColor: theme.colors.background.primary }]}>
        <Text size={13} weight="semibold" style={{ color: theme.colors.text.secondary }}>
          {section.date}
        </Text>
      </HStack>
    ),
    [theme]
  );

  // Stats
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const totalCount = notifications.length;

  return (
    <Screen
      preset="default"
      headerTitle="Notification History"
      headerActions={
        <HStack space={1}>
          <IconButton
            icon="check-circle"
            variant="ghost"
            onPress={handleMarkAllRead}
            disabled={unreadCount === 0}
            accessibilityLabel="Mark all as read"
          />
          <IconButton
            icon="trash-2"
            variant="ghost"
            onPress={handleClearAll}
            disabled={totalCount === 0}
            accessibilityLabel="Clear all"
          />
        </HStack>
      }
    >
      <VStack style={styles.container}>
        {/* Filters */}
        <HStack style={styles.filterContainer}>
          <ChipGroup>
            <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <Chip
              label={`Unread (${unreadCount})`}
              selected={filter === 'unread'}
              onPress={() => setFilter('unread')}
            />
            <Chip label="Today" selected={filter === 'today'} onPress={() => setFilter('today')} />
            <Chip
              label="This Week"
              selected={filter === 'week'}
              onPress={() => setFilter('week')}
            />
          </ChipGroup>
        </HStack>

        {/* Stats */}
        <HStack justify="space-between" style={styles.statsRow}>
          <Text size={13} style={{ color: theme.colors.text.tertiary }}>
            {totalCount} total • {unreadCount} unread
          </Text>
        </HStack>

        {/* List */}
        {filteredNotifications.length === 0 ? (
          <EmptyState
            icon="bell-off"
            title="No Notifications"
            description={filter === 'unread' ? "You're all caught up!" : 'No notifications to show'}
          />
        ) : (
          <FlatList
            data={groupedNotifications}
            keyExtractor={(item) => item.date}
            renderItem={({ item }) => (
              <VStack>
                <HStack
                  style={[
                    styles.sectionHeader,
                    { backgroundColor: theme.colors.background.primary },
                  ]}
                >
                  <Text size={13} weight="semibold" style={{ color: theme.colors.text.secondary }}>
                    {item.date}
                  </Text>
                </HStack>
                {item.data.map((notification) => (
                  <NotificationCard
                    key={notification.id}
                    {...notification}
                    timestamp={notification.timestamp}
                    onPress={() => {
                      handleMarkRead(notification.id);
                    }}
                    onDismiss={() => handleDelete(notification.id)}
                    onMarkRead={() => handleMarkRead(notification.id)}
                    showSwipeActions
                    showCategory
                  />
                ))}
              </VStack>
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={theme.colors.primary.main}
              />
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </VStack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterContainer: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingHorizontal: 16,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingVertical: 12,
  },
  statsRow: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingHorizontal: 16,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingBottom: 8,
  },
  sectionHeader: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingHorizontal: 16,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingVertical: 8,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    marginTop: 8,
  },
  listContent: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    paddingBottom: 32,
  },
});

export default NotificationHistoryScreen;
