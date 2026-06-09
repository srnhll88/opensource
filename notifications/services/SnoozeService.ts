// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * SnoozeService.ts
 * Service for managing notification snooze functionality
 * Allows users to delay notifications and tracks snooze history
 */

import { logger } from '../../shared/logger';

const log = logger.child('SnoozeService');

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { NotificationContent, NotificationCategory, NotificationPriority } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export type SnoozeDuration = 5 | 10 | 15 | 30 | 60 | 120 | 1440; // minutes (1440 = 24 hours)

export interface SnoozeOptions {
  notificationId: string;
  originalContent: NotificationContent;
  snoozeDuration: SnoozeDuration;
  category?: NotificationCategory;
  priority?: NotificationPriority;
}

export interface SnoozeRecord {
  id: string;
  originalNotificationId: string;
  snoozedNotificationId: string;
  originalContent: NotificationContent;
  snoozedAt: Date;
  snoozeUntil: Date;
  snoozeDuration: SnoozeDuration;
  snoozeCount: number;
  category?: NotificationCategory;
  status: 'active' | 'delivered' | 'cancelled';
}

export interface SnoozeConfig {
  maxSnoozeCount: number;
  defaultDuration: SnoozeDuration;
  availableDurations: SnoozeDuration[];
  enableAutoEscalation: boolean; // Increase priority after multiple snoozes
  escalationThreshold: number; // Number of snoozes before escalating
}

export interface SnoozeStats {
  totalSnoozes: number;
  averageSnoozeCount: number;
  mostSnoozedCategories: { category: NotificationCategory; count: number }[];
  snoozesByDuration: { duration: SnoozeDuration; count: number }[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

const STORAGE_KEYS = {
  SNOOZE_RECORDS: '@notifications:snooze_records',
  SNOOZE_CONFIG: '@notifications:snooze_config',
  SNOOZE_STATS: '@notifications:snooze_stats',
};

const DEFAULT_CONFIG: SnoozeConfig = {
  maxSnoozeCount: 5,
  defaultDuration: 15,
  availableDurations: [5, 10, 15, 30, 60, 120, 1440],
  enableAutoEscalation: true,
  escalationThreshold: 3,
};

const DURATION_LABELS: Record<SnoozeDuration, string> = {
  5: '5 minutes',
  10: '10 minutes',
  15: '15 minutes',
  30: '30 minutes',
  60: '1 hour',
  120: '2 hours',
  1440: 'Tomorrow',
};

// ═══════════════════════════════════════════════════════════════════════════════
// SERVICE CLASS
// ═══════════════════════════════════════════════════════════════════════════════

export class SnoozeService {
  private static instance: SnoozeService | null = null;
  private records: Map<string, SnoozeRecord> = new Map();
  private config: SnoozeConfig = DEFAULT_CONFIG;
  private isInitialized: boolean = false;

  private constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): SnoozeService {
    if (!SnoozeService.instance) {
      SnoozeService.instance = new SnoozeService();
    }
    return SnoozeService.instance;
  }

  /**
   * Initialize the service (public for explicit initialization)
   */
  public async initialize(): Promise<void> {
    // Already initialized, return early
    if (this.isInitialized) return;

    try {
      await this.loadConfig();
      await this.loadRecords();
      await this.cleanupExpiredRecords();
      this.isInitialized = true;
      log.info('[SnoozeService] Initialized successfully');
    } catch (error) {
      log.error('[SnoozeService] Initialization error:', error);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // PUBLIC API
  // ═══════════════════════════════════════════════════════════════════════════════

  /**
   * Snooze a notification
   */
  public async snooze(options: SnoozeOptions): Promise<SnoozeRecord> {
    try {
      const { notificationId, originalContent, snoozeDuration, category, priority } = options;

      // Check existing snooze count
      const existingRecord = this.getRecordByOriginalId(notificationId);
      const snoozeCount = existingRecord ? existingRecord.snoozeCount + 1 : 1;

      // Check max snooze limit
      if (snoozeCount > this.config.maxSnoozeCount) {
        throw new Error(`Maximum snooze count (${this.config.maxSnoozeCount}) reached`);
      }

      // Calculate snooze time
      const now = new Date();
      const snoozeUntil = new Date(now.getTime() + snoozeDuration * 60 * 1000);

      // Determine priority (escalate if needed)
      let notificationPriority = priority || NotificationPriority.DEFAULT;
      if (this.config.enableAutoEscalation && snoozeCount >= this.config.escalationThreshold) {
        notificationPriority = this.escalatePriority(notificationPriority);
      }

      // Cancel original notification if still scheduled
      try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
      } catch {
        // Notification may not exist anymore
      }

      // Schedule snoozed notification
      const snoozedContent: Notifications.NotificationContentInput = {
        title: originalContent.title,
        subtitle: snoozeCount > 1 ? `Snoozed ${snoozeCount} times` : 'Snoozed',
        body: originalContent.body,
        data: {
          ...originalContent.data,
          snoozed: true,
          snoozeCount,
          originalNotificationId: notificationId,
        },
        sound: originalContent.sound !== false ? 'default' : undefined,
        badge: originalContent.badge,
      };

      const snoozedNotificationId = await Notifications.scheduleNotificationAsync({
        content: snoozedContent,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: snoozeUntil,
        },
      });

      // Create/update record
      const record: SnoozeRecord = {
        id: `snooze_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        originalNotificationId: notificationId,
        snoozedNotificationId,
        originalContent,
        snoozedAt: now,
        snoozeUntil,
        snoozeDuration,
        snoozeCount,
        category,
        status: 'active',
      };

      this.records.set(record.id, record);
      await this.saveRecords();
      await this.updateStats(snoozeDuration, category);

      log.info(
        `[SnoozeService] Notification snoozed for ${snoozeDuration} minutes (count: ${snoozeCount})`
      );
      return record;
    } catch (error) {
      log.error('[SnoozeService] Snooze error:', error);
      throw error;
    }
  }

  /**
   * Cancel a snoozed notification
   */
  public async cancelSnooze(recordId: string): Promise<void> {
    try {
      const record = this.records.get(recordId);
      if (!record) {
        throw new Error('Snooze record not found');
      }

      await Notifications.cancelScheduledNotificationAsync(record.snoozedNotificationId);
      record.status = 'cancelled';
      await this.saveRecords();

      log.info(`[SnoozeService] Snooze cancelled: ${recordId}`);
    } catch (error) {
      log.error('[SnoozeService] Cancel snooze error:', error);
      throw error;
    }
  }

  /**
   * Get snooze count for a notification
   */
  public getSnoozeCount(originalNotificationId: string): number {
    const record = this.getRecordByOriginalId(originalNotificationId);
    return record?.snoozeCount || 0;
  }

  /**
   * Check if notification can be snoozed again
   */
  public canSnooze(originalNotificationId: string): boolean {
    const count = this.getSnoozeCount(originalNotificationId);
    return count < this.config.maxSnoozeCount;
  }

  /**
   * Get remaining snooze count
   */
  public getRemainingSnoozes(originalNotificationId: string): number {
    const count = this.getSnoozeCount(originalNotificationId);
    return Math.max(0, this.config.maxSnoozeCount - count);
  }

  /**
   * Get all active snooze records
   */
  public getActiveRecords(): SnoozeRecord[] {
    return Array.from(this.records.values()).filter((r) => r.status === 'active');
  }

  /**
   * Get snooze record by ID
   */
  public getRecord(recordId: string): SnoozeRecord | undefined {
    return this.records.get(recordId);
  }

  /**
   * Get configuration
   */
  public getConfig(): SnoozeConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  public async updateConfig(updates: Partial<SnoozeConfig>): Promise<void> {
    this.config = { ...this.config, ...updates };
    await this.saveConfig();
  }

  /**
   * Get available snooze durations
   */
  public getAvailableDurations(): { duration: SnoozeDuration; label: string }[] {
    return this.config.availableDurations.map((duration) => ({
      duration,
      label: DURATION_LABELS[duration],
    }));
  }

  /**
   * Convenience method for snoozing a notification
   * Matches simplified call pattern: snoozeNotification(id, content, duration)
   */
  public async snoozeNotification(
    notificationId: string,
    content: NotificationContent,
    duration: SnoozeDuration
  ): Promise<string> {
    const record = await this.snooze({
      notificationId,
      originalContent: content,
      snoozeDuration: duration,
    });
    return record.snoozedNotificationId;
  }

  /**
   * Clear snooze history (alias for reset)
   */
  public async clearSnoozeHistory(): Promise<void> {
    await this.reset();
  }

  /**
   * Get snooze statistics with additional computed fields
   */
  public async getStats(): Promise<
    SnoozeStats & { activeSnoozes: number; mostUsedDuration: SnoozeDuration | null }
  > {
    // Calculate active snoozes
    const activeSnoozes = this.getActiveRecords().length;

    // Find most used duration
    let mostUsedDuration: SnoozeDuration | null = null;

    try {
      const statsJson = await AsyncStorage.getItem(STORAGE_KEYS.SNOOZE_STATS);
      let baseStats: SnoozeStats = {
        totalSnoozes: 0,
        averageSnoozeCount: 0,
        mostSnoozedCategories: [],
        snoozesByDuration: [],
      };

      if (statsJson) {
        baseStats = JSON.parse(statsJson);
      }

      // Find most used duration from snoozesByDuration
      if (baseStats.snoozesByDuration && baseStats.snoozesByDuration.length > 0) {
        const sorted = [...baseStats.snoozesByDuration].sort((a, b) => b.count - a.count);
        mostUsedDuration = sorted[0]?.duration || null;
      }

      return {
        ...baseStats,
        activeSnoozes,
        mostUsedDuration,
      };
    } catch (error) {
      log.error('[SnoozeService] Get stats error:', error);
      return {
        totalSnoozes: 0,
        averageSnoozeCount: 0,
        mostSnoozedCategories: [],
        snoozesByDuration: [],
        activeSnoozes,
        mostUsedDuration,
      };
    }
  }

  /**
   * Reset all snooze data
   */
  public async reset(): Promise<void> {
    try {
      // Cancel all active snoozed notifications
      for (const record of this.records.values()) {
        if (record.status === 'active') {
          try {
            await Notifications.cancelScheduledNotificationAsync(record.snoozedNotificationId);
          } catch {
            // Ignore errors
          }
        }
      }

      this.records.clear();
      await AsyncStorage.multiRemove([STORAGE_KEYS.SNOOZE_RECORDS, STORAGE_KEYS.SNOOZE_STATS]);

      log.info('[SnoozeService] Reset completed');
    } catch (error) {
      log.error('[SnoozeService] Reset error:', error);
      throw error;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════════

  private getRecordByOriginalId(originalNotificationId: string): SnoozeRecord | undefined {
    return Array.from(this.records.values())
      .filter((r) => r.originalNotificationId === originalNotificationId)
      .sort((a, b) => b.snoozeCount - a.snoozeCount)[0];
  }

  private escalatePriority(currentPriority: NotificationPriority): NotificationPriority {
    const priorityOrder: NotificationPriority[] = [
      NotificationPriority.MIN,
      NotificationPriority.LOW,
      NotificationPriority.DEFAULT,
      NotificationPriority.HIGH,
      NotificationPriority.MAX,
    ];

    const currentIndex = priorityOrder.indexOf(currentPriority);
    const newIndex = Math.min(currentIndex + 1, priorityOrder.length - 1);
    return priorityOrder[newIndex] ?? NotificationPriority.MAX;
  }

  private async loadConfig(): Promise<void> {
    try {
      const configJson = await AsyncStorage.getItem(STORAGE_KEYS.SNOOZE_CONFIG);
      if (configJson) {
        this.config = { ...DEFAULT_CONFIG, ...JSON.parse(configJson) };
      }
    } catch (error) {
      log.error('[SnoozeService] Load config error:', error);
    }
  }

  private async saveConfig(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SNOOZE_CONFIG, JSON.stringify(this.config));
    } catch (error) {
      log.error('[SnoozeService] Save config error:', error);
    }
  }

  private async loadRecords(): Promise<void> {
    try {
      const recordsJson = await AsyncStorage.getItem(STORAGE_KEYS.SNOOZE_RECORDS);
      if (recordsJson) {
        const records: SnoozeRecord[] = JSON.parse(recordsJson);
        records.forEach((r) => {
          r.snoozedAt = new Date(r.snoozedAt);
          r.snoozeUntil = new Date(r.snoozeUntil);
          this.records.set(r.id, r);
        });
      }
    } catch (error) {
      log.error('[SnoozeService] Load records error:', error);
    }
  }

  private async saveRecords(): Promise<void> {
    try {
      const records = Array.from(this.records.values());
      await AsyncStorage.setItem(STORAGE_KEYS.SNOOZE_RECORDS, JSON.stringify(records));
    } catch (error) {
      log.error('[SnoozeService] Save records error:', error);
    }
  }

  private async cleanupExpiredRecords(): Promise<void> {
    const now = new Date();
    const expiredIds: string[] = [];

    for (const [id, record] of this.records) {
      if (record.status === 'active' && record.snoozeUntil < now) {
        record.status = 'delivered';
        expiredIds.push(id);
      }
    }

    if (expiredIds.length > 0) {
      await this.saveRecords();
      log.info(`[SnoozeService] Cleaned up ${expiredIds.length} expired records`);
    }
  }

  private async updateStats(
    duration: SnoozeDuration,
    category?: NotificationCategory
  ): Promise<void> {
    try {
      const stats = await this.getStats();

      stats.totalSnoozes++;

      // Update duration stats
      const durationStat = stats.snoozesByDuration.find((s) => s.duration === duration);
      if (durationStat) {
        durationStat.count++;
      } else {
        stats.snoozesByDuration.push({ duration, count: 1 });
      }

      // Update category stats
      if (category) {
        const categoryStat = stats.mostSnoozedCategories.find((s) => s.category === category);
        if (categoryStat) {
          categoryStat.count++;
        } else {
          stats.mostSnoozedCategories.push({ category, count: 1 });
        }
        // Sort by count
        stats.mostSnoozedCategories.sort((a, b) => b.count - a.count);
      }

      // Calculate average
      const allRecords = Array.from(this.records.values());
      if (allRecords.length > 0) {
        const totalCounts = allRecords.reduce((sum, r) => sum + r.snoozeCount, 0);
        stats.averageSnoozeCount = Math.round((totalCounts / allRecords.length) * 10) / 10;
      }

      await AsyncStorage.setItem(STORAGE_KEYS.SNOOZE_STATS, JSON.stringify(stats));
    } catch (error) {
      log.error('[SnoozeService] Update stats error:', error);
    }
  }
}

// Export singleton and helper
export const snoozeService = SnoozeService.getInstance();
export default SnoozeService;
