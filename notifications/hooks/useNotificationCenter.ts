/**
 * useNotificationCenter.ts
 * Hook for managing in-app notification center state from shared storage.
 */

import { logger } from '../../shared/logger';

const log = logger.child('useNotificationCenter');

import { useState, useEffect, useCallback, useMemo } from 'react';
import { randomUUID } from 'expo-crypto';
import { NotificationManager } from '../core/NotificationManager';
import { NotificationStorage } from '../core/NotificationStorage';
import type { NotificationHistoryEntry } from '../types';

const MAX_STORED_NOTIFICATIONS = 100;

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  subtitle?: string;
  category: string;
  priority: string;
  timestamp: string;
  read: boolean;
  data?: Record<string, unknown>;
  source: 'push' | 'local' | 'scheduled';
}

export type NotificationFilter = 'all' | 'unread' | 'read';

interface NotificationCenterState {
  notifications: InAppNotification[];
  unreadCount: number;
  loading: boolean;
  filter: NotificationFilter;
}

interface UseNotificationCenterReturn extends NotificationCenterState {
  setFilter: (filter: NotificationFilter) => void;
  addNotification: (
    notification: Omit<InAppNotification, 'id' | 'timestamp' | 'read'>
  ) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  refresh: () => Promise<void>;
  getNotificationById: (id: string) => InAppNotification | undefined;
}

function mapHistoryEntryToInAppNotification(entry: NotificationHistoryEntry): InAppNotification {
  const timestampValue =
    entry.timestamp ?? (entry.deliveredAt ? new Date(entry.deliveredAt).getTime() : Date.now());
  const timestamp = new Date(timestampValue).toISOString();
  const data = (entry.data || entry.content?.data || {}) as Record<string, unknown>;

  return {
    id: entry.id,
    title: entry.title || entry.content?.title || 'Notification',
    body: entry.body || entry.content?.body || '',
    subtitle: entry.subtitle || entry.content?.subtitle,
    category: entry.category || (data.category as string) || 'system',
    priority: (data.priority as string) || 'default',
    timestamp,
    read: entry.isRead ?? false,
    data,
    source: (data.source as InAppNotification['source']) || 'local',
  };
}

function mapNotificationToHistoryEntry(
  notification: Omit<InAppNotification, 'id' | 'timestamp' | 'read'>
): NotificationHistoryEntry {
  const timestamp = Date.now();

  return {
    id: `notif_${randomUUID()}`,
    title: notification.title,
    subtitle: notification.subtitle,
    body: notification.body,
    category: notification.category,
    timestamp,
    deliveredAt: new Date(timestamp).toISOString(),
    isRead: false,
    data: {
      ...notification.data,
      priority: notification.priority,
      source: notification.source,
    },
    content: {
      title: notification.title,
      subtitle: notification.subtitle,
      body: notification.body,
      data: {
        ...notification.data,
        priority: notification.priority,
        source: notification.source,
      },
    },
  };
}

async function loadSharedNotifications(
  limit = MAX_STORED_NOTIFICATIONS
): Promise<InAppNotification[]> {
  const stored = await NotificationStorage.getInstance().getNotificationHistory(limit);
  return stored.map(mapHistoryEntryToInAppNotification);
}

export function useNotificationCenter(): UseNotificationCenterReturn {
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const stored = await loadSharedNotifications();
      setNotifications(stored);
    } catch (error) {
      log.error('Failed to load notification center:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const addNotification = useCallback(
    async (notification: Omit<InAppNotification, 'id' | 'timestamp' | 'read'>) => {
      const entry = mapNotificationToHistoryEntry(notification);
      await NotificationStorage.getInstance().saveNotificationHistory(entry);
      await loadNotifications();
    },
    [loadNotifications]
  );

  const markAsRead = useCallback(async (id: string) => {
    await NotificationStorage.getInstance().markNotificationHistoryRead(id);
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  }, []);

  const markAllAsRead = useCallback(async () => {
    await NotificationStorage.getInstance().markAllNotificationHistoryRead();
    setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true })));
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    await NotificationStorage.getInstance().deleteNotificationHistory(id);
    setNotifications((prev) => prev.filter((notification) => notification.id !== id));
  }, []);

  const clearAll = useCallback(async () => {
    await NotificationStorage.getInstance().clearNotificationHistory();
    setNotifications([]);
  }, []);

  const refresh = useCallback(async () => {
    await loadNotifications();
  }, [loadNotifications]);

  const getNotificationById = useCallback(
    (id: string) => {
      return notifications.find((notification) => notification.id === id);
    },
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    switch (filter) {
      case 'unread':
        return notifications.filter((notification) => !notification.read);
      case 'read':
        return notifications.filter((notification) => notification.read);
      default:
        return notifications;
    }
  }, [notifications, filter]);

  const unreadCount = useMemo(() => {
    return notifications.filter((notification) => !notification.read).length;
  }, [notifications]);

  useEffect(() => {
    void loadNotifications();

    const manager = NotificationManager.getInstance();
    const listenerId = `notification_center_${randomUUID()}`;
    manager.registerNotificationListener(listenerId, () => {
      void loadNotifications();
    });

    return () => {
      manager.unregisterNotificationListener(listenerId);
    };
  }, [loadNotifications]);

  return {
    notifications: filteredNotifications,
    unreadCount,
    loading,
    filter,
    setFilter,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    refresh,
    getNotificationById,
  };
}

/**
 * Singleton class for notification center management outside React components.
 */
export class NotificationCenterManager {
  private static instance: NotificationCenterManager | null = null;
  private notifications: InAppNotification[] = [];
  private listeners: Set<(notifications: InAppNotification[]) => void> = new Set();
  private notificationListenerId = `notification_center_manager_${randomUUID()}`;

  private constructor() {
    void this.loadNotifications();
    NotificationManager.getInstance().registerNotificationListener(
      this.notificationListenerId,
      () => {
        void this.loadNotifications();
      }
    );
  }

  public static getInstance(): NotificationCenterManager {
    if (!NotificationCenterManager.instance) {
      NotificationCenterManager.instance = new NotificationCenterManager();
    }
    return NotificationCenterManager.instance;
  }

  private async loadNotifications(): Promise<void> {
    try {
      this.notifications = await loadSharedNotifications();
      this.notifyListeners();
    } catch (error) {
      log.error('Failed to load notifications:', error);
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => listener([...this.notifications]));
  }

  public subscribe(listener: (notifications: InAppNotification[]) => void): () => void {
    this.listeners.add(listener);
    listener([...this.notifications]);
    return () => this.listeners.delete(listener);
  }

  public async addNotification(
    notification: Omit<InAppNotification, 'id' | 'timestamp' | 'read'>
  ): Promise<string> {
    const entry = mapNotificationToHistoryEntry(notification);
    await NotificationStorage.getInstance().saveNotificationHistory(entry);
    await this.loadNotifications();
    return entry.id;
  }

  public async markAsRead(id: string): Promise<void> {
    await NotificationStorage.getInstance().markNotificationHistoryRead(id);
    await this.loadNotifications();
  }

  public async markAllAsRead(): Promise<void> {
    await NotificationStorage.getInstance().markAllNotificationHistoryRead();
    await this.loadNotifications();
  }

  public async deleteNotification(id: string): Promise<void> {
    await NotificationStorage.getInstance().deleteNotificationHistory(id);
    await this.loadNotifications();
  }

  public async clearAll(): Promise<void> {
    await NotificationStorage.getInstance().clearNotificationHistory();
    await this.loadNotifications();
  }

  public getNotifications(): InAppNotification[] {
    return [...this.notifications];
  }

  public getUnreadCount(): number {
    return this.notifications.filter((notification) => !notification.read).length;
  }

  public getNotificationById(id: string): InAppNotification | undefined {
    return this.notifications.find((notification) => notification.id === id);
  }
}

export default useNotificationCenter;
