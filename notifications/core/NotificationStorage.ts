/**
 * NotificationStorage.ts
 * Persistence layer for notification data using AsyncStorage
 * Handles storage of scheduled notifications, history, settings, and analytics
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationStorage');

import AsyncStorage from '@react-native-async-storage/async-storage';
import { nowUTC } from '../../localization';
import {
  ScheduledNotification,
  NotificationHistoryEntry,
  NotificationSettings,
  NotificationAnalyticsData,
  NotificationQueue,
  NotificationQueueItem,
  StorageKey,
  StorageMigration,
} from '../types';

/**
 * Storage keys for notification data
 */
const STORAGE_KEYS = {
  SCHEDULED: '@notifications:scheduled',
  HISTORY: '@notifications:history',
  SETTINGS: '@notifications:settings',
  ANALYTICS: '@notifications:analytics',
  QUEUE: '@notifications:queue',
  CATEGORIES: '@notifications:categories',
  TEMPLATES: '@notifications:templates',
  VERSION: '@notifications:version',
} as const;

/**
 * Current storage schema version
 */
const CURRENT_VERSION = 1;

/**
 * Cache configuration
 */
const CACHE_CONFIG = {
  TTL: 5 * 60 * 1000, // 5 minutes
  MAX_ITEMS: 100,
};

/**
 * NotificationStorage - Persistence layer for all notification data
 * Implements caching, data migration, and comprehensive CRUD operations
 */
export class NotificationStorage {
  private static instance: NotificationStorage | null = null;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private version: number = CURRENT_VERSION;
  private isInitialized: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance of NotificationStorage
   * @returns {NotificationStorage} The singleton instance
   */
  public static getInstance(): NotificationStorage {
    if (!NotificationStorage.instance) {
      NotificationStorage.instance = new NotificationStorage();
    }
    return NotificationStorage.instance;
  }

  /**
   * Initialize storage and run migrations if needed
   * @private
   */
  private async initialize(): Promise<void> {
    try {
      await this.checkAndMigrate();
      this.isInitialized = true;
      log.info('[NotificationStorage] Initialized successfully');
    } catch (error) {
      log.error('[NotificationStorage] Initialization error:', error);
    }
  }

  /**
   * Save scheduled notification
   * @param {ScheduledNotification} notification - The notification to save
   * @returns {Promise<void>}
   */
  public async saveScheduledNotification(notification: ScheduledNotification): Promise<void> {
    try {
      const existing = await this.getScheduledNotifications();
      const updated = existing.filter((n) => n.id !== notification.id);
      updated.push(notification);

      await this.setItem(STORAGE_KEYS.SCHEDULED, updated);
      this.invalidateCache(STORAGE_KEYS.SCHEDULED);

      log.info('[NotificationStorage] Scheduled notification saved:', notification.id);
    } catch (error) {
      log.error('[NotificationStorage] Save scheduled notification error:', error);
      throw new Error(`Failed to save scheduled notification: ${error}`);
    }
  }

  /**
   * Get all scheduled notifications
   * @returns {Promise<ScheduledNotification[]>} Array of scheduled notifications
   */
  public async getScheduledNotifications(): Promise<ScheduledNotification[]> {
    try {
      const cached = this.getFromCache(STORAGE_KEYS.SCHEDULED);
      if (cached) return cached;

      const data = await this.getItem<ScheduledNotification[]>(STORAGE_KEYS.SCHEDULED);
      const notifications = data || [];

      this.setCache(STORAGE_KEYS.SCHEDULED, notifications);
      return notifications;
    } catch (error) {
      log.error('[NotificationStorage] Get scheduled notifications error:', error);
      return [];
    }
  }

  /**
   * Get scheduled notification by ID
   * @param {string} id - The notification ID
   * @returns {Promise<ScheduledNotification | null>} The notification or null
   */
  public async getScheduledNotificationById(id: string): Promise<ScheduledNotification | null> {
    try {
      const notifications = await this.getScheduledNotifications();
      return notifications.find((n) => n.id === id) || null;
    } catch (error) {
      log.error('[NotificationStorage] Get scheduled notification by ID error:', error);
      return null;
    }
  }

  /**
   * Delete scheduled notification
   * @param {string} id - The notification ID to delete
   * @returns {Promise<void>}
   */
  public async deleteScheduledNotification(id: string): Promise<void> {
    try {
      const existing = await this.getScheduledNotifications();
      const updated = existing.filter((n) => n.id !== id);

      await this.setItem(STORAGE_KEYS.SCHEDULED, updated);
      this.invalidateCache(STORAGE_KEYS.SCHEDULED);

      log.info('[NotificationStorage] Scheduled notification deleted:', id);
    } catch (error) {
      log.error('[NotificationStorage] Delete scheduled notification error:', error);
      throw new Error(`Failed to delete scheduled notification: ${error}`);
    }
  }

  /**
   * Clear all scheduled notifications
   * @returns {Promise<void>}
   */
  public async clearScheduledNotifications(): Promise<void> {
    try {
      await this.removeItem(STORAGE_KEYS.SCHEDULED);
      this.invalidateCache(STORAGE_KEYS.SCHEDULED);

      log.info('[NotificationStorage] All scheduled notifications cleared');
    } catch (error) {
      log.error('[NotificationStorage] Clear scheduled notifications error:', error);
      throw new Error(`Failed to clear scheduled notifications: ${error}`);
    }
  }

  /**
   * Save notification to history
   * @param {NotificationHistoryEntry} history - The notification history entry
   * @returns {Promise<void>}
   */
  public async saveNotificationHistory(history: NotificationHistoryEntry): Promise<void> {
    try {
      const existing = await this.getNotificationHistory();
      const updated = existing.filter((entry) => entry.id !== history.id);
      updated.unshift(history);

      // Limit history size
      const maxHistorySize = 1000;
      if (updated.length > maxHistorySize) {
        updated.splice(maxHistorySize);
      }

      await this.setItem(STORAGE_KEYS.HISTORY, updated);
      this.invalidateCache(STORAGE_KEYS.HISTORY);

      log.info('[NotificationStorage] Notification history saved:', history.id);
    } catch (error) {
      log.error('[NotificationStorage] Save notification history error:', error);
      throw new Error(`Failed to save notification history: ${error}`);
    }
  }

  /**
   * Get notification history
   * @param {number} limit - Maximum number of entries to return
   * @returns {Promise<NotificationHistoryEntry[]>} Array of history entries
   */
  public async getNotificationHistory(limit?: number): Promise<NotificationHistoryEntry[]> {
    try {
      const cached = this.getFromCache(STORAGE_KEYS.HISTORY);
      if (cached && !limit) return cached;

      const data = await this.getItem<NotificationHistoryEntry[]>(STORAGE_KEYS.HISTORY);
      let history = data || [];

      if (limit && limit > 0) {
        history = history.slice(0, limit);
      }

      if (!limit) {
        this.setCache(STORAGE_KEYS.HISTORY, history);
      }

      return history;
    } catch (error) {
      log.error('[NotificationStorage] Get notification history error:', error);
      return [];
    }
  }

  /**
   * Clear notification history
   * @returns {Promise<void>}
   */
  public async clearNotificationHistory(): Promise<void> {
    try {
      await this.removeItem(STORAGE_KEYS.HISTORY);
      this.invalidateCache(STORAGE_KEYS.HISTORY);

      log.info('[NotificationStorage] Notification history cleared');
    } catch (error) {
      log.error('[NotificationStorage] Clear notification history error:', error);
      throw new Error(`Failed to clear notification history: ${error}`);
    }
  }

  /**
   * Backward-compatible alias used by some screens.
   */
  public async getHistory(limit?: number): Promise<NotificationHistoryEntry[]> {
    return this.getNotificationHistory(limit);
  }

  /**
   * Backward-compatible alias used by some screens.
   */
  public async clearHistory(): Promise<void> {
    await this.clearNotificationHistory();
  }

  /**
   * Mark a history entry as read.
   */
  public async markNotificationHistoryRead(id: string): Promise<void> {
    try {
      const existing = await this.getNotificationHistory();
      const updated = existing.map((entry) =>
        entry.id === id ? { ...entry, isRead: true } : entry
      );
      await this.setItem(STORAGE_KEYS.HISTORY, updated);
      this.invalidateCache(STORAGE_KEYS.HISTORY);
    } catch (error) {
      log.error('[NotificationStorage] Mark history read error:', error);
      throw new Error(`Failed to mark notification history as read: ${error}`);
    }
  }

  /**
   * Mark all history entries as read.
   */
  public async markAllNotificationHistoryRead(): Promise<void> {
    try {
      const existing = await this.getNotificationHistory();
      const updated = existing.map((entry) => (entry.isRead ? entry : { ...entry, isRead: true }));
      await this.setItem(STORAGE_KEYS.HISTORY, updated);
      this.invalidateCache(STORAGE_KEYS.HISTORY);
    } catch (error) {
      log.error('[NotificationStorage] Mark all history read error:', error);
      throw new Error(`Failed to mark all notification history as read: ${error}`);
    }
  }

  /**
   * Delete a history entry.
   */
  public async deleteNotificationHistory(id: string): Promise<void> {
    try {
      const existing = await this.getNotificationHistory();
      const updated = existing.filter((entry) => entry.id !== id);
      await this.setItem(STORAGE_KEYS.HISTORY, updated);
      this.invalidateCache(STORAGE_KEYS.HISTORY);
    } catch (error) {
      log.error('[NotificationStorage] Delete history entry error:', error);
      throw new Error(`Failed to delete notification history entry: ${error}`);
    }
  }

  /**
   * Save notification settings
   * @param {NotificationSettings} settings - The notification settings
   * @returns {Promise<void>}
   */
  public async saveNotificationSettings(settings: NotificationSettings): Promise<void> {
    try {
      await this.setItem(STORAGE_KEYS.SETTINGS, settings);
      this.invalidateCache(STORAGE_KEYS.SETTINGS);

      log.info('[NotificationStorage] Notification settings saved');
    } catch (error) {
      log.error('[NotificationStorage] Save notification settings error:', error);
      throw new Error(`Failed to save notification settings: ${error}`);
    }
  }

  /**
   * Get notification settings
   * @returns {Promise<NotificationSettings | null>} The notification settings
   */
  public async getNotificationSettings(): Promise<NotificationSettings | null> {
    try {
      const cached = this.getFromCache(STORAGE_KEYS.SETTINGS);
      if (cached) return cached;

      const settings = await this.getItem<NotificationSettings>(STORAGE_KEYS.SETTINGS);

      if (settings) {
        this.setCache(STORAGE_KEYS.SETTINGS, settings);
      }

      return settings;
    } catch (error) {
      log.error('[NotificationStorage] Get notification settings error:', error);
      return null;
    }
  }

  /**
   * Update notification settings
   * @param {Partial<NotificationSettings>} updates - The settings updates
   * @returns {Promise<void>}
   */
  public async updateNotificationSettings(updates: Partial<NotificationSettings>): Promise<void> {
    try {
      const current = (await this.getNotificationSettings()) || {};
      const updated = { ...current, ...updates };

      await this.saveNotificationSettings(updated as NotificationSettings);

      log.info('[NotificationStorage] Notification settings updated');
    } catch (error) {
      log.error('[NotificationStorage] Update notification settings error:', error);
      throw new Error(`Failed to update notification settings: ${error}`);
    }
  }

  /**
   * Save analytics data
   * @param {NotificationAnalyticsData} analytics - The analytics data
   * @returns {Promise<void>}
   */
  public async saveAnalytics(analytics: NotificationAnalyticsData): Promise<void> {
    try {
      await this.setItem(STORAGE_KEYS.ANALYTICS, analytics);
      this.invalidateCache(STORAGE_KEYS.ANALYTICS);

      log.info('[NotificationStorage] Analytics data saved');
    } catch (error) {
      log.error('[NotificationStorage] Save analytics error:', error);
      throw new Error(`Failed to save analytics: ${error}`);
    }
  }

  /**
   * Get analytics data
   * @returns {Promise<NotificationAnalyticsData | null>} The analytics data
   */
  public async getAnalytics(): Promise<NotificationAnalyticsData | null> {
    try {
      const cached = this.getFromCache(STORAGE_KEYS.ANALYTICS);
      if (cached) return cached;

      const analytics = await this.getItem<NotificationAnalyticsData>(STORAGE_KEYS.ANALYTICS);

      if (analytics) {
        this.setCache(STORAGE_KEYS.ANALYTICS, analytics);
      }

      return analytics;
    } catch (error) {
      log.error('[NotificationStorage] Get analytics error:', error);
      return null;
    }
  }

  /**
   * Save queued notification
   * @param {NotificationQueueItem} queueItem - The queue item to save
   * @returns {Promise<void>}
   */
  public async saveQueuedNotification(queueItem: NotificationQueueItem): Promise<void> {
    try {
      const existing = await this.getQueuedNotifications();
      const updated = existing.filter((q) => q.id !== queueItem.id);
      updated.push(queueItem);

      await this.setItem(STORAGE_KEYS.QUEUE, updated);
      this.invalidateCache(STORAGE_KEYS.QUEUE);

      log.info('[NotificationStorage] Queued notification saved:', queueItem.id);
    } catch (error) {
      log.error('[NotificationStorage] Save queued notification error:', error);
      throw new Error(`Failed to save queued notification: ${error}`);
    }
  }

  /**
   * Get queued notifications
   * @returns {Promise<NotificationQueue>} Array of queued notifications
   */
  public async getQueuedNotifications(): Promise<NotificationQueue> {
    try {
      const cached = this.getFromCache(STORAGE_KEYS.QUEUE);
      if (cached) return cached;

      const data = await this.getItem<NotificationQueue>(STORAGE_KEYS.QUEUE);
      const queue = data || [];

      this.setCache(STORAGE_KEYS.QUEUE, queue);
      return queue;
    } catch (error) {
      log.error('[NotificationStorage] Get queued notifications error:', error);
      return [];
    }
  }

  /**
   * Delete queued notification
   * @param {string} id - The queue item ID to delete
   * @returns {Promise<void>}
   */
  public async deleteQueuedNotification(id: string): Promise<void> {
    try {
      const existing = await this.getQueuedNotifications();
      const updated = existing.filter((q) => q.id !== id);

      await this.setItem(STORAGE_KEYS.QUEUE, updated);
      this.invalidateCache(STORAGE_KEYS.QUEUE);

      log.info('[NotificationStorage] Queued notification deleted:', id);
    } catch (error) {
      log.error('[NotificationStorage] Delete queued notification error:', error);
      throw new Error(`Failed to delete queued notification: ${error}`);
    }
  }

  /**
   * Clear all stored data
   * @returns {Promise<void>}
   */
  public async clearAll(): Promise<void> {
    try {
      const keys = Object.values(STORAGE_KEYS);
      await AsyncStorage.multiRemove(keys);

      this.cache.clear();

      log.info('[NotificationStorage] All data cleared');
    } catch (error) {
      log.error('[NotificationStorage] Clear all error:', error);
      throw new Error(`Failed to clear all data: ${error}`);
    }
  }

  /**
   * Export all data
   * @returns {Promise<Object>} All stored notification data
   */
  public async exportData(): Promise<object> {
    try {
      const scheduled = await this.getScheduledNotifications();
      const history = await this.getNotificationHistory();
      const settings = await this.getNotificationSettings();
      const analytics = await this.getAnalytics();
      const queue = await this.getQueuedNotifications();

      return {
        version: this.version,
        exportDate: nowUTC(),
        data: {
          scheduled,
          history,
          settings,
          analytics,
          queue,
        },
      };
    } catch (error) {
      log.error('[NotificationStorage] Export data error:', error);
      throw new Error(`Failed to export data: ${error}`);
    }
  }

  /**
   * Import data
   * @param {Object} data - The data to import
   * @returns {Promise<void>}
   */
  public async importData(data: any): Promise<void> {
    try {
      if (!data || !data.data) {
        throw new Error('Invalid import data format');
      }

      const { scheduled, history, settings, analytics, queue } = data.data;

      if (scheduled) {
        await this.setItem(STORAGE_KEYS.SCHEDULED, scheduled);
      }
      if (history) {
        await this.setItem(STORAGE_KEYS.HISTORY, history);
      }
      if (settings) {
        await this.setItem(STORAGE_KEYS.SETTINGS, settings);
      }
      if (analytics) {
        await this.setItem(STORAGE_KEYS.ANALYTICS, analytics);
      }
      if (queue) {
        await this.setItem(STORAGE_KEYS.QUEUE, queue);
      }

      this.cache.clear();

      log.info('[NotificationStorage] Data imported successfully');
    } catch (error) {
      log.error('[NotificationStorage] Import data error:', error);
      throw new Error(`Failed to import data: ${error}`);
    }
  }

  /**
   * Generic get item from AsyncStorage
   * @private
   */
  private async getItem<T>(key: string): Promise<T | null> {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      log.error(`[NotificationStorage] Get item error for ${key}:`, error);
      return null;
    }
  }

  /**
   * Generic set item in AsyncStorage
   * @private
   */
  private async setItem(key: string, value: any): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      log.error(`[NotificationStorage] Set item error for ${key}:`, error);
      throw error;
    }
  }

  /**
   * Generic remove item from AsyncStorage
   * @private
   */
  private async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      log.error(`[NotificationStorage] Remove item error for ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get from cache
   * @private
   */
  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const isExpired = Date.now() - cached.timestamp > CACHE_CONFIG.TTL;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Set cache
   * @private
   */
  private setCache(key: string, data: any): void {
    // Limit cache size
    if (this.cache.size >= CACHE_CONFIG.MAX_ITEMS) {
      const firstKey = this.cache.keys().next().value as string | undefined;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Invalidate cache
   * @private
   */
  private invalidateCache(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Check and run migrations if needed
   * @private
   */
  private async checkAndMigrate(): Promise<void> {
    try {
      const storedVersion = await this.getItem<number>(STORAGE_KEYS.VERSION);

      if (!storedVersion) {
        // First time setup
        await this.setItem(STORAGE_KEYS.VERSION, CURRENT_VERSION);
        return;
      }

      if (storedVersion < CURRENT_VERSION) {
        await this.migrate(storedVersion, CURRENT_VERSION);
        await this.setItem(STORAGE_KEYS.VERSION, CURRENT_VERSION);
      }
    } catch (error) {
      log.error('[NotificationStorage] Migration check error:', error);
    }
  }

  /**
   * Run migrations
   * @private
   */
  private async migrate(fromVersion: number, toVersion: number): Promise<void> {
    log.info(`[NotificationStorage] Migrating from v${fromVersion} to v${toVersion}`);

    // Add migration logic here as schema evolves
    // Example:
    // if (fromVersion < 2) {
    //   await this.migrateToV2();
    // }
  }
}

// Export singleton instance
export default NotificationStorage.getInstance();
