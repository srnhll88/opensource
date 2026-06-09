// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * SmartBatchingService.ts
 *
 * Intelligent notification batching and grouping
 * Groups similar notifications to reduce notification fatigue
 */

import { logger } from '../../shared/logger';

const log = logger.child('SmartBatchingService');

import { supabase } from '../../config/supabase';
import { nowUTC } from '../../localization';
import type { NotificationQueueType } from '../../database/schemas/notifications.schema';

/**
 * Grouping configuration
 */
export interface GroupingConfig {
  /** Maximum notifications before grouping */
  maxBeforeGrouping: number;
  /** Time window in minutes to consider for grouping */
  timeWindowMinutes: number;
  /** Group title template */
  groupTitleTemplate: string;
  /** Group body template */
  groupBodyTemplate: string;
}

/**
 * Grouped notification result
 */
export interface GroupedNotification {
  groupKey: string;
  type: NotificationQueueType;
  count: number;
  title: string;
  body: string;
  data: Record<string, unknown>;
  notificationIds: string[];
}

/**
 * Default grouping configurations by notification type
 */
const DEFAULT_GROUPING_CONFIGS: Partial<Record<NotificationQueueType, GroupingConfig>> = {
  task_deadline: {
    maxBeforeGrouping: 3,
    timeWindowMinutes: 60,
    groupTitleTemplate: 'Multiple tasks due soon',
    groupBodyTemplate: 'You have {{count}} tasks approaching their deadlines',
  },
};

/**
 * SmartBatchingService - Groups and batches notifications intelligently
 */
export class SmartBatchingService {
  private static instance: SmartBatchingService | null = null;
  private groupingConfigs: Map<NotificationQueueType, GroupingConfig> = new Map();

  private constructor() {
    // Initialize with default configs
    Object.entries(DEFAULT_GROUPING_CONFIGS).forEach(([type, config]) => {
      if (config) {
        this.groupingConfigs.set(type as NotificationQueueType, config);
      }
    });
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): SmartBatchingService {
    if (!SmartBatchingService.instance) {
      SmartBatchingService.instance = new SmartBatchingService();
    }
    return SmartBatchingService.instance;
  }

  /**
   * Set custom grouping config for a notification type
   */
  public setGroupingConfig(type: NotificationQueueType, config: GroupingConfig): void {
    this.groupingConfigs.set(type, config);
  }

  /**
   * Get grouping config for a notification type
   */
  public getGroupingConfig(type: NotificationQueueType): GroupingConfig | undefined {
    return this.groupingConfigs.get(type);
  }

  /**
   * Group pending notifications for a user
   * Returns grouped notifications that should be sent instead of individual ones
   */
  public async groupPendingNotifications(
    userId: string,
    types?: NotificationQueueType[]
  ): Promise<GroupedNotification[]> {
    try {
      // Get pending notifications from queue
      const typeFilter = types ? types : Array.from(this.groupingConfigs.keys());

      const { data: notifications, error } = await supabase
        .from('notification_queue')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'pending')
        .in('notification_type', typeFilter)
        .order('created_at', { ascending: true });

      if (error) {
        log.error('[SmartBatching] Query error:', error);
        return [];
      }

      if (!notifications || notifications.length === 0) {
        return [];
      }

      // Group by type and time window
      const groups = new Map<string, typeof notifications>();

      for (const notification of notifications) {
        const config = this.groupingConfigs.get(
          notification.notification_type as NotificationQueueType
        );
        if (!config) continue;

        // Create group key based on type and time window
        const createdAt = new Date(notification.created_at);
        const windowStart = new Date(createdAt.getTime() - config.timeWindowMinutes * 60 * 1000);
        const windowKey = `${notification.notification_type}_${Math.floor(windowStart.getTime() / (config.timeWindowMinutes * 60 * 1000))}`;

        if (!groups.has(windowKey)) {
          groups.set(windowKey, []);
        }
        groups.get(windowKey)!.push(notification);
      }

      // Process groups and create grouped notifications
      const groupedNotifications: GroupedNotification[] = [];

      for (const [groupKey, groupNotifications] of groups) {
        const type = groupNotifications[0].notification_type as NotificationQueueType;
        const config = this.groupingConfigs.get(type);

        if (!config) continue;

        // Only group if exceeds threshold
        if (groupNotifications.length >= config.maxBeforeGrouping) {
          const count = groupNotifications.length;
          const title = this.interpolate(config.groupTitleTemplate, { count });
          const body = this.interpolate(config.groupBodyTemplate, { count });

          // Aggregate data from all notifications
          const aggregatedData: Record<string, unknown> = {
            groupedCount: count,
            notificationIds: groupNotifications.map((n) => n.id),
            types: [...new Set(groupNotifications.map((n) => n.notification_type))],
          };

          groupedNotifications.push({
            groupKey,
            type,
            count,
            title,
            body,
            data: aggregatedData,
            notificationIds: groupNotifications.map((n) => n.id),
          });
        }
      }

      return groupedNotifications;
    } catch (error) {
      log.error('[SmartBatching] Group exception:', error);
      return [];
    }
  }

  /**
   * Apply grouping to pending notifications in the queue
   * Cancels individual notifications and creates a grouped one
   */
  public async applyGrouping(userId: string): Promise<number> {
    try {
      const groupedNotifications = await this.groupPendingNotifications(userId);

      if (groupedNotifications.length === 0) {
        return 0;
      }

      let processedCount = 0;

      for (const grouped of groupedNotifications) {
        // Cancel the individual notifications
        const { error: cancelError } = await supabase
          .from('notification_queue')
          .update({ status: 'cancelled', updated_at: nowUTC() })
          .eq('user_id', userId)
          .eq('status', 'pending')
          .in('id', grouped.notificationIds);

        if (cancelError) {
          log.error('[SmartBatching] Cancel error:', cancelError);
          continue;
        }

        // Create a new grouped notification
        const { error: insertError } = await supabase.from('notification_queue').insert({
          user_id: userId,
          notification_type: grouped.type,
          title: grouped.title,
          body: grouped.body,
          data: grouped.data,
          priority: 5,
          status: 'pending',
          group_key: grouped.groupKey,
          scheduled_for: nowUTC(),
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        });

        if (insertError) {
          log.error('[SmartBatching] Insert error:', insertError);
          continue;
        }

        processedCount += grouped.count;
      }

      log.info(
        `[SmartBatching] Grouped ${processedCount} notifications into ${groupedNotifications.length} groups`
      );
      return processedCount;
    } catch (error) {
      log.error('[SmartBatching] Apply exception:', error);
      return 0;
    }
  }

  /**
   * Check if a notification should be added to an existing group
   */
  public async shouldGroupNotification(
    userId: string,
    type: NotificationQueueType
  ): Promise<{ shouldGroup: boolean; existingGroupKey?: string }> {
    const config = this.groupingConfigs.get(type);

    if (!config) {
      return { shouldGroup: false };
    }

    try {
      // Check for recent similar notifications
      const windowStart = new Date(Date.now() - config.timeWindowMinutes * 60 * 1000);

      const { data: recentNotifications, error } = await supabase
        .from('notification_queue')
        .select('id, group_key')
        .eq('user_id', userId)
        .eq('notification_type', type)
        .eq('status', 'pending')
        .gte('created_at', windowStart.toISOString());

      if (error) {
        log.error('[SmartBatching] Check error:', error);
        return { shouldGroup: false };
      }

      if (recentNotifications && recentNotifications.length >= config.maxBeforeGrouping - 1) {
        // Find existing group key or create new one
        const existingGroup = recentNotifications.find((n) => n.group_key);
        const groupKey =
          existingGroup?.group_key ||
          `${type}_${Math.floor(Date.now() / (config.timeWindowMinutes * 60 * 1000))}`;

        return { shouldGroup: true, existingGroupKey: groupKey };
      }

      return { shouldGroup: false };
    } catch (error) {
      log.error('[SmartBatching] Check exception:', error);
      return { shouldGroup: false };
    }
  }

  /**
   * Get notification stats for smart scheduling
   */
  public async getNotificationStats(userId: string): Promise<{
    pendingCount: number;
    sentToday: number;
    groupedCount: number;
    byType: Record<string, number>;
  }> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from('notification_queue')
        .select('notification_type, status, group_key')
        .eq('user_id', userId)
        .gte('created_at', today.toISOString());

      if (error) {
        log.error('[SmartBatching] Stats error:', error);
        return { pendingCount: 0, sentToday: 0, groupedCount: 0, byType: {} };
      }

      const stats = {
        pendingCount: 0,
        sentToday: 0,
        groupedCount: 0,
        byType: {} as Record<string, number>,
      };

      for (const notification of data || []) {
        if (notification.status === 'pending') {
          stats.pendingCount++;
        }
        if (notification.status === 'sent') {
          stats.sentToday++;
        }
        if (notification.group_key) {
          stats.groupedCount++;
        }

        const type = notification.notification_type;
        stats.byType[type] = (stats.byType[type] || 0) + 1;
      }

      return stats;
    } catch (error) {
      log.error('[SmartBatching] Stats exception:', error);
      return { pendingCount: 0, sentToday: 0, groupedCount: 0, byType: {} };
    }
  }

  /**
   * Interpolate template string with variables
   */
  private interpolate(template: string, variables: Record<string, string | number>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return variables[key] !== undefined ? String(variables[key]) : match;
    });
  }
}

export default SmartBatchingService.getInstance();
