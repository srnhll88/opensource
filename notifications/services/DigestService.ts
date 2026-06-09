/**
 * DigestService.ts
 * Batches low-priority notifications into daily/weekly summaries
 * Reduces notification fatigue for non-urgent items
 */

import { logger } from '../../shared/logger';

const log = logger.child('DigestService');

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { NotificationContent, NotificationPriority } from '../types';

/**
 * Digest frequency options
 */
export type DigestFrequency = 'daily' | 'weekly' | 'immediate';

/**
 * Digest configuration
 */
export interface DigestConfig {
  enabled: boolean;
  frequency: DigestFrequency;
  deliveryTime: { hour: number; minute: number };
  deliveryDay?: number; // 0-6 for weekly (Sunday = 0)
  categories: string[]; // Categories to include in digest
  minItemsForDigest: number;
  maxItemsInDigest: number;
}

/**
 * Digest item
 */
export interface DigestItem {
  id: string;
  category: string;
  title: string;
  body: string;
  timestamp: number;
  data?: Record<string, any>;
  priority: NotificationPriority;
}

/**
 * Digest notification
 */
export interface DigestNotification {
  id: string;
  items: DigestItem[];
  createdAt: number;
  scheduledFor: number;
  sent: boolean;
  sentAt?: number;
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  CONFIG: '@digest:config',
  PENDING_ITEMS: '@digest:pending',
  HISTORY: '@digest:history',
  LAST_DIGEST: '@digest:last',
};

/**
 * Default configuration
 */
const DEFAULT_CONFIG: DigestConfig = {
  enabled: true,
  frequency: 'daily',
  deliveryTime: { hour: 9, minute: 0 }, // 9 AM
  deliveryDay: 1, // Monday for weekly
  categories: ['reminder', 'update', 'tip', 'suggestion', 'weekly_summary'],
  minItemsForDigest: 2,
  maxItemsInDigest: 10,
};

/**
 * DigestService - Manages notification digests
 */
export class DigestService {
  private static instance: DigestService | null = null;
  private config: DigestConfig = DEFAULT_CONFIG;
  private pendingItems: DigestItem[] = [];
  private digestHistory: DigestNotification[] = [];
  private scheduledDigestId: string | null = null;
  private isInitialized: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): DigestService {
    if (!DigestService.instance) {
      DigestService.instance = new DigestService();
    }
    return DigestService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load config
      const configJson = await AsyncStorage.getItem(STORAGE_KEYS.CONFIG);
      if (configJson) {
        this.config = { ...DEFAULT_CONFIG, ...JSON.parse(configJson) };
      }

      // Load pending items
      const itemsJson = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_ITEMS);
      if (itemsJson) {
        this.pendingItems = JSON.parse(itemsJson);
      }

      // Load history
      const historyJson = await AsyncStorage.getItem(STORAGE_KEYS.HISTORY);
      if (historyJson) {
        this.digestHistory = JSON.parse(historyJson);
      }

      // Schedule next digest if enabled
      if (this.config.enabled) {
        await this.scheduleNextDigest();
      }

      this.isInitialized = true;
      log.info('[DigestService] Initialized');
    } catch (error) {
      log.error('[DigestService] Initialization error:', error);
    }
  }

  /**
   * Add item to digest queue
   */
  public async addToDigest(
    content: NotificationContent,
    category: string,
    priority: NotificationPriority = NotificationPriority.DEFAULT
  ): Promise<boolean> {
    // Check if category should be digested
    if (!this.config.enabled || !this.config.categories.includes(category)) {
      return false;
    }

    // High priority items should not be digested
    if (priority === NotificationPriority.HIGH || priority === NotificationPriority.MAX) {
      return false;
    }

    const item: DigestItem = {
      id: `digest_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      category,
      title: content.title || '',
      body: content.body || '',
      timestamp: Date.now(),
      data: content.data as Record<string, any>,
      priority,
    };

    this.pendingItems.push(item);

    // Enforce max items
    if (this.pendingItems.length > this.config.maxItemsInDigest * 2) {
      this.pendingItems = this.pendingItems.slice(-this.config.maxItemsInDigest * 2);
    }

    await this.savePendingItems();
    log.info('[DigestService] Item added to digest:', item.id);

    return true;
  }

  /**
   * Check if notification should go to digest
   */
  public shouldDigest(category: string, priority: NotificationPriority): boolean {
    if (!this.config.enabled) return false;
    if (priority === NotificationPriority.HIGH || priority === NotificationPriority.MAX)
      return false;
    return this.config.categories.includes(category);
  }

  /**
   * Send digest now (manual trigger)
   */
  public async sendDigestNow(): Promise<boolean> {
    if (this.pendingItems.length < this.config.minItemsForDigest) {
      log.info('[DigestService] Not enough items for digest');
      return false;
    }

    try {
      const itemsToSend = this.pendingItems.slice(0, this.config.maxItemsInDigest);
      const digestContent = this.createDigestContent(itemsToSend);

      // Send the digest notification
      await Notifications.scheduleNotificationAsync({
        content: {
          title: digestContent.title,
          body: digestContent.body,
          data: {
            isDigest: true,
            itemCount: itemsToSend.length,
            items: itemsToSend.map((i) => ({ id: i.id, title: i.title })),
          },
        },
        trigger: null, // Send immediately
      });

      // Record in history
      const digest: DigestNotification = {
        id: `digest_${Date.now()}`,
        items: itemsToSend,
        createdAt: Date.now(),
        scheduledFor: Date.now(),
        sent: true,
        sentAt: Date.now(),
      };

      this.digestHistory.push(digest);
      if (this.digestHistory.length > 30) {
        this.digestHistory = this.digestHistory.slice(-30);
      }

      // Clear sent items
      this.pendingItems = this.pendingItems.slice(itemsToSend.length);

      await this.savePendingItems();
      await this.saveHistory();
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_DIGEST, Date.now().toString());

      log.info('[DigestService] Digest sent', { count: itemsToSend.length });
      return true;
    } catch (error) {
      log.error('[DigestService] Send digest error:', error);
      return false;
    }
  }

  /**
   * Create digest notification content
   */
  private createDigestContent(items: DigestItem[]): NotificationContent {
    const count = items.length;
    const categories = [...new Set(items.map((i) => i.category))];

    let title = '';
    let body = '';

    if (this.config.frequency === 'daily') {
      title = `Daily Summary: ${count} updates`;
    } else if (this.config.frequency === 'weekly') {
      title = `Weekly Summary: ${count} updates`;
    } else {
      title = `You have ${count} updates`;
    }

    // Build body from items
    if (items.length <= 3) {
      body = items.map((i) => `• ${i.title}`).join('\n');
    } else {
      const preview = items.slice(0, 3);
      body = preview.map((i) => `• ${i.title}`).join('\n') + `\n... and ${items.length - 3} more`;
    }

    return {
      title,
      body,
      subtitle: categories.length > 1 ? `From ${categories.join(', ')}` : undefined,
    };
  }

  /**
   * Schedule next digest
   */
  private async scheduleNextDigest(): Promise<void> {
    try {
      // Cancel existing scheduled digest
      if (this.scheduledDigestId) {
        await Notifications.cancelScheduledNotificationAsync(this.scheduledDigestId);
      }

      const nextDelivery = this.getNextDeliveryTime();

      // Schedule the digest trigger
      this.scheduledDigestId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Digest Ready',
          body: 'Processing your notification digest...',
          data: { _digestTrigger: true },
        },
        trigger: {
          type: 'date',
          date: nextDelivery,
        } as any,
      });

      log.info('[DigestService] Next digest scheduled for:', new Date(nextDelivery));
    } catch (error) {
      log.error('[DigestService] Schedule digest error:', error);
    }
  }

  /**
   * Get next delivery time
   */
  private getNextDeliveryTime(): Date {
    const now = new Date();
    const delivery = new Date();

    delivery.setHours(this.config.deliveryTime.hour);
    delivery.setMinutes(this.config.deliveryTime.minute);
    delivery.setSeconds(0);
    delivery.setMilliseconds(0);

    if (this.config.frequency === 'daily') {
      // If today's delivery time has passed, schedule for tomorrow
      if (delivery <= now) {
        delivery.setDate(delivery.getDate() + 1);
      }
    } else if (this.config.frequency === 'weekly') {
      // Find next occurrence of delivery day
      const targetDay = this.config.deliveryDay ?? 1;
      const currentDay = delivery.getDay();
      let daysToAdd = targetDay - currentDay;

      if (daysToAdd < 0 || (daysToAdd === 0 && delivery <= now)) {
        daysToAdd += 7;
      }

      delivery.setDate(delivery.getDate() + daysToAdd);
    }

    return delivery;
  }

  /**
   * Update configuration
   */
  public async updateConfig(updates: Partial<DigestConfig>): Promise<void> {
    this.config = { ...this.config, ...updates };
    await AsyncStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(this.config));

    // Reschedule if enabled
    if (this.config.enabled) {
      await this.scheduleNextDigest();
    } else if (this.scheduledDigestId) {
      await Notifications.cancelScheduledNotificationAsync(this.scheduledDigestId);
      this.scheduledDigestId = null;
    }

    log.info('[DigestService] Config updated');
  }

  /**
   * Get current configuration
   */
  public getConfig(): DigestConfig {
    return { ...this.config };
  }

  /**
   * Get pending items
   */
  public getPendingItems(): DigestItem[] {
    return [...this.pendingItems];
  }

  /**
   * Get pending count
   */
  public getPendingCount(): number {
    return this.pendingItems.length;
  }

  /**
   * Get digest history
   */
  public getHistory(): DigestNotification[] {
    return [...this.digestHistory];
  }

  /**
   * Clear pending items
   */
  public async clearPending(): Promise<void> {
    this.pendingItems = [];
    await AsyncStorage.removeItem(STORAGE_KEYS.PENDING_ITEMS);
    log.info('[DigestService] Pending items cleared');
  }

  /**
   * Clear history
   */
  public async clearHistory(): Promise<void> {
    this.digestHistory = [];
    await AsyncStorage.removeItem(STORAGE_KEYS.HISTORY);
    log.info('[DigestService] History cleared');
  }

  /**
   * Remove item from pending
   */
  public async removeItem(itemId: string): Promise<void> {
    this.pendingItems = this.pendingItems.filter((i) => i.id !== itemId);
    await this.savePendingItems();
  }

  /**
   * Get time until next digest
   */
  public getTimeUntilNextDigest(): {
    hours: number;
    minutes: number;
    nextDelivery: Date;
  } {
    const nextDelivery = this.getNextDeliveryTime();
    const diff = nextDelivery.getTime() - Date.now();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return { hours, minutes, nextDelivery };
  }

  /**
   * Get statistics
   */
  public getStats(): {
    pendingCount: number;
    totalDigestsSent: number;
    lastDigestDate: Date | null;
    averageItemsPerDigest: number;
  } {
    const lastDigest = this.digestHistory[this.digestHistory.length - 1];

    let averageItems = 0;
    if (this.digestHistory.length > 0) {
      const totalItems = this.digestHistory.reduce((sum, d) => sum + d.items.length, 0);
      averageItems = totalItems / this.digestHistory.length;
    }

    return {
      pendingCount: this.pendingItems.length,
      totalDigestsSent: this.digestHistory.length,
      lastDigestDate: lastDigest ? new Date(lastDigest.sentAt || lastDigest.createdAt) : null,
      averageItemsPerDigest: Math.round(averageItems * 10) / 10,
    };
  }

  /**
   * Save pending items to storage
   */
  private async savePendingItems(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_ITEMS, JSON.stringify(this.pendingItems));
    } catch (error) {
      log.error('[DigestService] Save pending items error:', error);
    }
  }

  /**
   * Save history to storage
   */
  private async saveHistory(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.digestHistory));
    } catch (error) {
      log.error('[DigestService] Save history error:', error);
    }
  }

  /**
   * Enable digest
   */
  public async enable(): Promise<void> {
    await this.updateConfig({ enabled: true });
  }

  /**
   * Disable digest
   */
  public async disable(): Promise<void> {
    await this.updateConfig({ enabled: false });
  }
}

export default DigestService.getInstance();
