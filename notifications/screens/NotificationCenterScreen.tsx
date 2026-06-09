/**
 * NotificationCenterScreen.tsx
 * Full notification center screen with grouped and digest views.
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationCenterScreen');

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '../../design-system-v2/components/screen';
import { Card } from '../../design-system-v2/components/Card';
import { EmptyState } from '../../design-system-v2/components/EmptyState';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { IconButton } from '../../design-system-v2/components/IconButton';
import { SegmentedControl } from '../../design-system-v2/components/SegmentedControl';
import { Text } from '../../design-system-v2/components/Text';
import { spacing, borderRadius, typography } from '../../design-system-v2/tokens';
import { useTheme } from '../../design-system-v2/theme';
import NotificationBadge from '../components/NotificationBadge';
import NotificationCard from '../components/NotificationCard';
import { NotificationStorage } from '../core/NotificationStorage';
import { DigestService } from '../services/DigestService';
import { GroupingService } from '../services/GroupingService';

type TabType = 'all' | 'grouped' | 'digest';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  timestamp: number;
  isRead: boolean;
  groupKey?: string;
  data?: Record<string, any>;
}

interface GroupItem {
  key: string;
  title: string;
  count: number;
  latestMessage: string;
  category: string;
  isExpanded: boolean;
  notifications: NotificationItem[];
}

export function NotificationCenterScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();

  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [pendingDigest, setPendingDigest] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const history = await NotificationStorage.getInstance().getHistory(100);
      const items: NotificationItem[] = history.map((notification: any) => ({
        id: notification.id || `notif_${Date.now()}_${Math.random()}`,
        title: notification.title || 'Notification',
        body: notification.body || '',
        category: notification.category || 'default',
        timestamp: notification.timestamp || Date.now(),
        isRead: notification.isRead || false,
        groupKey: notification.groupKey,
        data: notification.data,
      }));
      setNotifications(items);

      const allGroups = GroupingService.getInstance().getAllGroups();
      setGroups(
        allGroups.map((group) => ({
          key: group.key,
          title: group.title,
          count: group.notifications.length,
          latestMessage: group.notifications[group.notifications.length - 1]?.body || '',
          category: group.category,
          isExpanded: group.isExpanded,
          notifications: group.notifications.map((notification) => ({
            id: notification.id,
            title: notification.title,
            body: notification.body,
            category: group.category,
            timestamp: notification.timestamp,
            isRead: notification.isRead,
            groupKey: group.key,
          })),
        }))
      );

      setPendingDigest(DigestService.getInstance().getPendingItems());
    } catch (error) {
      log.error('Load data error:', error);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleMarkRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    setGroups((prev) =>
      prev.map((group) => ({
        ...group,
        notifications: group.notifications.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        ),
      }))
    );
    await NotificationStorage.getInstance().markNotificationHistoryRead(id);
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
    setGroups((prev) =>
      prev
        .map((group) => {
          const notificationsInGroup = group.notifications.filter((item) => item.id !== id);
          return {
            ...group,
            notifications: notificationsInGroup,
            count: notificationsInGroup.length,
          };
        })
        .filter((group) => group.notifications.length > 0)
    );
    await NotificationStorage.getInstance().deleteNotificationHistory(id);
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setGroups((prev) =>
      prev.map((group) => ({
        ...group,
        notifications: group.notifications.map((item) => ({ ...item, isRead: true })),
      }))
    );
    await NotificationStorage.getInstance().markAllNotificationHistoryRead();
  }, []);

  const toggleGroup = useCallback((key: string) => {
    setGroups((prev) =>
      prev.map((group) => (group.key === key ? { ...group, isExpanded: !group.isExpanded } : group))
    );
  }, []);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const tabOptions = useMemo(
    () => [
      { label: 'All', value: 'all' },
      { label: 'Grouped', value: 'grouped' },
      { label: 'Digest', value: 'digest' },
    ],
    []
  );

  const renderNotificationItem = useCallback(
    ({ item }: { item: NotificationItem }) => (
      <NotificationCard
        {...item}
        timestamp={item.timestamp}
        onPress={() => void handleMarkRead(item.id)}
        onDismiss={() => void handleDelete(item.id)}
        onMarkRead={() => void handleMarkRead(item.id)}
        showSwipeActions
      />
    ),
    [handleDelete, handleMarkRead]
  );

  const renderGroupItem = useCallback(
    ({ item }: { item: GroupItem }) => (
      <View style={styles.groupCardWrapper}>
        <Card>
          <VStack p={2}>
            <Pressable
              accessibilityRole="button"
              onPress={() => toggleGroup(item.key)}
              style={({ pressed }) => pressed && styles.groupHeaderPressed}
            >
              <HStack justify="space-between" align="center">
                <VStack space={1} style={styles.groupContent}>
                  <HStack space={2} align="center">
                    <Text weight="semibold" style={{ color: theme.colors.text.primary }}>
                      {item.title}
                    </Text>
                    <NotificationBadge count={item.count} size="xs" variant="primary" />
                  </HStack>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.text.secondary }}
                    numberOfLines={1}
                  >
                    {item.latestMessage}
                  </Text>
                </VStack>
                <Icon
                  name={item.isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={theme.colors.text.tertiary}
                />
              </HStack>
            </Pressable>

            {item.isExpanded && (
              <VStack style={styles.groupExpanded}>
                {item.notifications.map((notification) => (
                  <NotificationCard
                    key={notification.id}
                    {...notification}
                    timestamp={notification.timestamp}
                    onPress={() => void handleMarkRead(notification.id)}
                    onDismiss={() => void handleDelete(notification.id)}
                    showSwipeActions={false}
                    compact
                  />
                ))}
              </VStack>
            )}
          </VStack>
        </Card>
      </View>
    ),
    [
      handleDelete,
      handleMarkRead,
      theme.colors.text.primary,
      theme.colors.text.secondary,
      theme.colors.text.tertiary,
      toggleGroup,
    ]
  );

  const renderPendingDigestItem = useCallback(
    ({ item }: { item: any }) => (
      <NotificationCard
        id={item.id}
        title={item.title}
        body={item.body}
        category={item.category}
        timestamp={item.timestamp}
        isRead={false}
        compact
        showSwipeActions={false}
      />
    ),
    []
  );

  const renderAllTab = () => (
    <FlatList
      data={notifications}
      keyExtractor={(item) => item.id}
      renderItem={renderNotificationItem}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.interactive.primary}
        />
      }
      ListEmptyComponent={
        <EmptyState icon="bell-off" title="No Notifications" description="You're all caught up!" />
      }
      contentContainerStyle={styles.listContent}
    />
  );

  const renderGroupedTab = () => (
    <FlatList
      data={groups}
      keyExtractor={(item) => item.key}
      renderItem={renderGroupItem}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.interactive.primary}
        />
      }
      ListEmptyComponent={
        <EmptyState
          icon="layers"
          title="No Grouped Notifications"
          description="Notifications will be grouped as they arrive"
        />
      }
      contentContainerStyle={styles.listContent}
    />
  );

  const renderDigestTab = () => {
    const digestConfig = DigestService.getInstance().getConfig();
    const timeUntilNext = DigestService.getInstance().getTimeUntilNextDigest();

    return (
      <VStack style={styles.digestContainer}>
        <View style={styles.digestCardWrapper}>
          <Card>
            <VStack space={3} p={4}>
              <HStack justify="space-between" align="center">
                <VStack>
                  <Text weight="semibold" style={{ color: theme.colors.text.primary }}>
                    Notification Digest
                  </Text>
                  <Text variant="bodyMedium" style={{ color: theme.colors.text.secondary }}>
                    {digestConfig.frequency === 'daily' ? 'Daily' : 'Weekly'} at{' '}
                    {digestConfig.deliveryTime.hour}:
                    {digestConfig.deliveryTime.minute.toString().padStart(2, '0')}
                  </Text>
                </VStack>
                <IconButton
                  icon="settings"
                  variant="ghost"
                  onPress={() => navigation.navigate('NotificationSettings')}
                />
              </HStack>

              <HStack
                style={[styles.digestStats, { backgroundColor: theme.colors.surface.secondary }]}
              >
                <VStack align="center" style={styles.digestStat}>
                  <Text
                    variant="h1"
                    weight="bold"
                    style={{ color: theme.colors.interactive.primary }}
                  >
                    {pendingDigest.length}
                  </Text>
                  <Text variant="caption" style={{ color: theme.colors.text.secondary }}>
                    Pending
                  </Text>
                </VStack>
                <View style={[styles.divider, { backgroundColor: theme.colors.border.primary }]} />
                <VStack align="center" style={styles.digestStat}>
                  <Text variant="h1" weight="bold" style={{ color: theme.colors.text.primary }}>
                    {timeUntilNext.hours}h {timeUntilNext.minutes}m
                  </Text>
                  <Text variant="caption" style={{ color: theme.colors.text.secondary }}>
                    Until Next
                  </Text>
                </VStack>
              </HStack>
            </VStack>
          </Card>
        </View>

        <Text
          variant="label"
          weight="semibold"
          style={[styles.sectionTitle, { color: theme.colors.text.secondary }]}
        >
          PENDING DIGEST ITEMS
        </Text>

        {pendingDigest.length === 0 ? (
          <EmptyState
            icon="inbox"
            title="No Pending Items"
            description="Low-priority notifications will appear here"
          />
        ) : (
          <FlatList
            data={pendingDigest}
            keyExtractor={(item) => item.id}
            renderItem={renderPendingDigestItem}
            contentContainerStyle={styles.listContent}
          />
        )}
      </VStack>
    );
  };

  return (
    <Screen
      preset="default"
      testID="notification-center-screen"
      headerTitle="Notifications"
      headerActions={
        <HStack space={1}>
          <NotificationBadge count={unreadCount} size="sm">
            <IconButton
              icon="check-circle"
              variant="ghost"
              onPress={() => void handleMarkAllRead()}
              accessibilityLabel="Mark all as read"
            />
          </NotificationBadge>
          <IconButton
            icon="settings"
            variant="ghost"
            onPress={() => navigation.navigate('NotificationSettings')}
            accessibilityLabel="Settings"
          />
        </HStack>
      }
    >
      <VStack style={styles.container}>
        <View style={styles.tabContainer}>
          <SegmentedControl
            options={tabOptions}
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as TabType)}
          />
        </View>

        {activeTab === 'all' && renderAllTab()}
        {activeTab === 'grouped' && renderGroupedTab()}
        {activeTab === 'digest' && renderDigestTab()}
      </VStack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing[6],
  },
  groupCardWrapper: {
    marginHorizontal: spacing[4],
    marginVertical: spacing[1],
  },
  groupContent: {
    flex: 1,
    marginRight: spacing[2],
  },
  groupHeaderPressed: {
    opacity: 0.7,
  },
  groupExpanded: {
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  digestContainer: {
    flex: 1,
  },
  digestCardWrapper: {
    marginHorizontal: spacing[4],
    marginBottom: spacing[4],
  },
  digestStats: {
    flexDirection: 'row',
    padding: spacing[3],
    borderRadius: borderRadius.md,
  },
  digestStat: {
    flex: 1,
  },
  divider: {
    width: 1,
    marginVertical: spacing[1],
  },
  sectionTitle: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
});

export default NotificationCenterScreen;
