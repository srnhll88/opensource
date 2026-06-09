// audit-ignore PERF-ASYNC-004: fan-out is bounded by feature-owned collections or fixed worker windows.
/**
 * NotificationQueueService.ts
 *
 * Central service for queuing notifications to be sent via push
 * Uses Supabase notification_queue table for batched processing
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationQueueService');

import { supabase } from '../../config/supabase';
import { nowUTC } from '../../localization';
import type { NotificationQueueType } from '../../database/schemas/notifications.schema';

/**
 * Notification priority levels
 */
export enum NotificationPriority {
  LOW = 1,
  NORMAL = 5,
  HIGH = 8,
  URGENT = 10,
}

/**
 * Queue notification input
 */
export interface QueueNotificationInput {
  userId: string;
  type: NotificationQueueType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  priority?: NotificationPriority | number;
  scheduledFor?: Date;
  expiresInHours?: number;
  groupKey?: string;
  deepLink?: string;
}

/**
 * Batch queue input
 */
export interface BatchQueueInput {
  userIds: string[];
  type: NotificationQueueType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  priority?: NotificationPriority | number;
  groupKey?: string;
}

/**
 * Queue result
 */
export interface QueueResult {
  success: boolean;
  notificationId?: string;
  error?: string;
}

/**
 * NotificationQueueService - Queue notifications for batched push delivery
 */
export class NotificationQueueService {
  private static instance: NotificationQueueService | null = null;

  private constructor() {}

  /**
   * Get singleton instance
   */
  public static getInstance(): NotificationQueueService {
    if (!NotificationQueueService.instance) {
      NotificationQueueService.instance = new NotificationQueueService();
    }
    return NotificationQueueService.instance;
  }

  /**
   * Queue a single notification
   */
  public async queueNotification(input: QueueNotificationInput): Promise<QueueResult> {
    try {
      const {
        userId,
        type,
        title,
        body,
        data = {},
        priority = NotificationPriority.NORMAL,
        scheduledFor,
        expiresInHours = 24,
        groupKey,
        deepLink,
      } = input;

      // Use Supabase RPC for immediate sync
      const { data: result, error } = await supabase.rpc('queue_notification', {
        p_user_id: userId,
        p_type: type,
        p_title: title,
        p_body: body,
        p_data: data,
        p_priority: priority,
        p_scheduled_for: scheduledFor?.toISOString() || nowUTC(),
        p_group_key: groupKey || null,
        p_deep_link: deepLink || null,
        p_expires_in_hours: expiresInHours,
      });

      if (error) {
        log.error('[NotificationQueue] Queue error:', error);
        return { success: false, error: error.message };
      }

      log.info('[NotificationQueue] Notification queued:', result);
      return { success: true, notificationId: result };
    } catch (error: any) {
      log.error('[NotificationQueue] Queue exception:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Queue notifications for multiple users (same message)
   */
  public async queueBatchNotification(input: BatchQueueInput): Promise<{
    success: number;
    failed: number;
    errors: string[];
  }> {
    const {
      userIds,
      type,
      title,
      body,
      data = {},
      priority = NotificationPriority.NORMAL,
      groupKey,
    } = input;

    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    // Queue in parallel batches of 50
    const batchSize = 50;
    for (let i = 0; i < userIds.length; i += batchSize) {
      const batch = userIds.slice(i, i + batchSize);

      const results = await Promise.all(
        batch.map((userId) =>
          this.queueNotification({
            userId,
            type,
            title,
            body,
            data,
            priority,
            groupKey,
          })
        )
      );

      results.forEach((result) => {
        if (result.success) {
          success++;
        } else {
          failed++;
          if (result.error && !errors.includes(result.error)) {
            errors.push(result.error);
          }
        }
      });
    }

    log.info(`[NotificationQueue] Batch complete: ${success} success, ${failed} failed`);
    return { success, failed, errors };
  }

  /**
   * Queue a task deadline notification
   */
  public async queueTaskDeadline(
    userId: string,
    taskId: string,
    taskTitle: string,
    deadline: Date
  ): Promise<QueueResult> {
    return this.queueNotification({
      userId,
      type: 'task_deadline',
      title: 'Task Due Soon',
      body: `"${taskTitle}" is due soon`,
      data: { taskId, taskTitle, deadline: deadline.toISOString() },
      priority: NotificationPriority.HIGH,
      groupKey: `task_${taskId}`,
      deepLink: `/tasks/${taskId}`,
      expiresInHours: 1,
    });
  }

  /**
   * Cancel pending notifications for a user
   */
  public async cancelPendingNotifications(
    userId: string,
    type?: NotificationQueueType,
    groupKey?: string
  ): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('cancel_notifications', {
        p_user_id: userId,
        p_type: type || null,
        p_group_key: groupKey || null,
      });

      if (error) {
        log.error('[NotificationQueue] Cancel error:', error);
        return 0;
      }

      log.info(`[NotificationQueue] Cancelled ${data} notifications`);
      return data;
    } catch (error) {
      log.error('[NotificationQueue] Cancel exception:', error);
      return 0;
    }
  }

  /**
   * Get user's pending notification count
   */
  public async getPendingCount(userId: string): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('get_user_notification_stats', {
        p_user_id: userId,
      });

      if (error) {
        log.error('[NotificationQueue] Stats error:', error);
        return 0;
      }

      return data?.[0]?.pending_count || 0;
    } catch (error) {
      log.error('[NotificationQueue] Stats exception:', error);
      return 0;
    }
  }

  /**
   * Check if user should receive notification based on preferences
   */
  public async shouldNotify(
    userId: string,
    type: NotificationQueueType,
    priority: number = NotificationPriority.NORMAL
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('should_send_notification', {
        p_user_id: userId,
        p_notification_type: type,
        p_priority: priority,
      });

      if (error) {
        log.error('[NotificationQueue] Preference check error:', error);
        return true; // Default to sending
      }

      return data ?? true;
    } catch (error) {
      log.error('[NotificationQueue] Preference check exception:', error);
      return true;
    }
  }
}

export default NotificationQueueService.getInstance();
