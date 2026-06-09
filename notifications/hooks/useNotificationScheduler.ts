/**
 * useNotificationScheduler.ts
 * React hook for notification scheduling operations
 * Provides convenient methods for scheduling various types of notifications
 */

import { logger } from '../../shared/logger';

const log = logger.child('useNotificationScheduler');

import { useState, useCallback, useRef, useEffect } from 'react';
import { NotificationScheduler } from '../core/NotificationScheduler';
import {
  NotificationContent,
  NotificationTrigger,
  NotificationRequest,
  RepeatInterval,
  NotificationError,
  ScheduleOptions as SchedulerOptions,
} from '../types';
import * as Notifications from 'expo-notifications';

/**
 * Schedule options for various scheduling methods
 */
export interface ScheduleOptions {
  id?: string;
  repeats?: boolean;
  data?: Record<string, any>;
}

/**
 * Hook return type for useNotificationScheduler
 */
export interface UseNotificationSchedulerReturn {
  // Basic Scheduling
  schedule: (content: NotificationContent, trigger: NotificationTrigger) => Promise<string>;
  scheduleAt: (
    content: NotificationContent,
    date: Date,
    options?: ScheduleOptions
  ) => Promise<string>;
  scheduleIn: (
    content: NotificationContent,
    seconds: number,
    options?: ScheduleOptions
  ) => Promise<string>;

  // Recurring Schedules
  scheduleDaily: (
    content: NotificationContent,
    hour: number,
    minute: number,
    options?: ScheduleOptions
  ) => Promise<string>;
  scheduleWeekly: (
    content: NotificationContent,
    weekday: number,
    hour: number,
    minute: number,
    options?: ScheduleOptions
  ) => Promise<string>;
  scheduleMonthly: (
    content: NotificationContent,
    day: number,
    hour: number,
    minute: number,
    options?: ScheduleOptions
  ) => Promise<string>;
  scheduleYearly: (
    content: NotificationContent,
    month: number,
    day: number,
    hour: number,
    minute: number,
    options?: ScheduleOptions
  ) => Promise<string>;

  // Multiple Schedules
  scheduleBatch: (
    schedules: Array<{
      content: NotificationContent;
      trigger: NotificationTrigger;
    }>
  ) => Promise<string[]>;
  scheduleRecurring: (
    content: NotificationContent,
    interval: RepeatInterval,
    startDate?: Date
  ) => Promise<string>;

  // Management
  getScheduledNotifications: () => Promise<NotificationRequest[]>;
  cancelScheduledNotification: (identifier: string) => Promise<void>;
  cancelAllScheduledNotifications: () => Promise<void>;
  updateScheduledNotification: (
    identifier: string,
    content: NotificationContent,
    trigger: NotificationTrigger
  ) => Promise<string>;

  // State
  isLoading: boolean;
  error: NotificationError | null;
  scheduledCount: number;
}

/**
 * Hook for notification scheduling operations
 * @returns {UseNotificationSchedulerReturn} Scheduling operations and state
 */
export function useNotificationScheduler(): UseNotificationSchedulerReturn {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<NotificationError | null>(null);
  const [scheduledCount, setScheduledCount] = useState<number>(0);

  const schedulerRef = useRef<NotificationScheduler | null>(null);

  useEffect(() => {
    schedulerRef.current = NotificationScheduler.getInstance();
    updateScheduledCount();
  }, []);

  const updateScheduledCount = useCallback(async () => {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      setScheduledCount(scheduled.length);
    } catch (err) {
      log.error('[useNotificationScheduler] Failed to get scheduled count:', err);
    }
  }, []);

  const mapTriggerToOptions = useCallback((trigger: NotificationTrigger): SchedulerOptions => {
    switch (trigger.type) {
      case 'immediate':
        return { type: 'immediate' };
      case 'interval':
      case 'timeInterval':
        return { type: 'interval', intervalSeconds: trigger.seconds, recurring: trigger.repeats };
      case 'date':
        return { type: 'date', date: trigger.date, recurring: trigger.repeats };
      case 'daily':
        return { type: 'daily', hour: trigger.hour, minute: trigger.minute, recurring: true };
      case 'weekly':
        return {
          type: 'weekly',
          weekday: trigger.weekday,
          hour: trigger.hour,
          minute: trigger.minute,
          recurring: true,
        };
      case 'calendar':
        return {
          type: 'calendar',
          year: trigger.year,
          month: trigger.month,
          dayOfMonth: trigger.day,
          weekday: trigger.weekday,
          hour: trigger.hour,
          minute: trigger.minute,
          second: trigger.second,
          recurring: trigger.repeats,
        };
      case 'monthly':
        return {
          type: 'monthly',
          dayOfMonth: trigger.date.getDate(),
          hour: trigger.date.getHours(),
          minute: trigger.date.getMinutes(),
          recurring: true,
        };
      case 'yearly':
        return { type: 'yearly', date: trigger.date, recurring: true };
      default:
        return { type: 'interval', intervalSeconds: 60, recurring: false };
    }
  }, []);

  const schedule = useCallback(
    async (content: NotificationContent, trigger: NotificationTrigger): Promise<string> => {
      try {
        setError(null);
        setIsLoading(true);

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const identifier = await schedulerRef.current.schedule(
          content,
          mapTriggerToOptions(trigger)
        );

        await updateScheduledCount();
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_ERROR',
          message: 'Failed to schedule notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      } finally {
        setIsLoading(false);
      }
    },
    [updateScheduledCount, mapTriggerToOptions]
  );

  /**
   * Schedule a notification at a specific date
   */
  const scheduleAt = useCallback(
    async (
      content: NotificationContent,
      date: Date,
      options?: ScheduleOptions
    ): Promise<string> => {
      const enrichedContent = {
        ...content,
        data: { ...content.data, ...options?.data },
      };

      return schedule(enrichedContent, { type: 'date', date, repeats: options?.repeats });
    },
    [schedule]
  );

  /**
   * Schedule a notification after a time interval
   */
  const scheduleIn = useCallback(
    async (
      content: NotificationContent,
      seconds: number,
      options?: ScheduleOptions
    ): Promise<string> => {
      const enrichedContent = {
        ...content,
        data: { ...content.data, ...options?.data },
      };

      return schedule(enrichedContent, { type: 'interval', seconds, repeats: options?.repeats });
    },
    [schedule]
  );

  /**
   * Schedule a daily notification
   */
  const scheduleDaily = useCallback(
    async (
      content: NotificationContent,
      hour: number,
      minute: number,
      options?: ScheduleOptions
    ): Promise<string> => {
      try {
        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const enrichedContent = {
          ...content,
          data: {
            ...content.data,
            ...options?.data,
            scheduleType: 'daily',
          },
        };

        const identifier = await schedulerRef.current.scheduleDaily(enrichedContent, hour, minute);

        await updateScheduledCount();
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_DAILY_ERROR',
          message: 'Failed to schedule daily notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      }
    },
    [updateScheduledCount]
  );

  /**
   * Schedule a weekly notification
   */
  const scheduleWeekly = useCallback(
    async (
      content: NotificationContent,
      weekday: number,
      hour: number,
      minute: number,
      options?: ScheduleOptions
    ): Promise<string> => {
      try {
        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const enrichedContent = {
          ...content,
          data: {
            ...content.data,
            ...options?.data,
            scheduleType: 'weekly',
          },
        };

        const identifier = await schedulerRef.current.scheduleWeekly(
          enrichedContent,
          weekday,
          hour,
          minute
        );

        await updateScheduledCount();
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_WEEKLY_ERROR',
          message: 'Failed to schedule weekly notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      }
    },
    [updateScheduledCount]
  );

  /**
   * Schedule a monthly notification
   */
  const scheduleMonthly = useCallback(
    async (
      content: NotificationContent,
      day: number,
      hour: number,
      minute: number,
      options?: ScheduleOptions
    ): Promise<string> => {
      try {
        const enrichedContent = {
          ...content,
          data: {
            ...content.data,
            ...options?.data,
            scheduleType: 'monthly',
          },
        };

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const identifier = await schedulerRef.current.scheduleMonthly(
          enrichedContent,
          day,
          hour,
          minute
        );
        await updateScheduledCount();
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_MONTHLY_ERROR',
          message: 'Failed to schedule monthly notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      }
    },
    [updateScheduledCount]
  );

  /**
   * Schedule a yearly notification
   */
  const scheduleYearly = useCallback(
    async (
      content: NotificationContent,
      month: number,
      day: number,
      hour: number,
      minute: number,
      options?: ScheduleOptions
    ): Promise<string> => {
      try {
        const enrichedContent = {
          ...content,
          data: {
            ...content.data,
            ...options?.data,
            scheduleType: 'yearly',
          },
        };

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const date = new Date();
        date.setMonth(month - 1);
        date.setDate(day);
        date.setHours(hour, minute, 0, 0);

        const identifier = await schedulerRef.current.scheduleYearly(enrichedContent, date);
        await updateScheduledCount();
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_YEARLY_ERROR',
          message: 'Failed to schedule yearly notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      }
    },
    [updateScheduledCount]
  );

  /**
   * Schedule multiple notifications in batch
   */
  const scheduleBatch = useCallback(
    async (
      schedules: Array<{
        content: NotificationContent;
        trigger: NotificationTrigger;
      }>
    ): Promise<string[]> => {
      try {
        setError(null);
        setIsLoading(true);

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const identifiers: string[] = [];
        for (const scheduleItem of schedules) {
          const id = await schedule(scheduleItem.content, scheduleItem.trigger);
          identifiers.push(id);
        }
        await updateScheduledCount();
        return identifiers;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_BATCH_ERROR',
          message: 'Failed to schedule batch notifications',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      } finally {
        setIsLoading(false);
      }
    },
    [schedule, updateScheduledCount]
  );

  /**
   * Schedule a recurring notification with interval
   */
  const scheduleRecurring = useCallback(
    async (
      content: NotificationContent,
      interval: RepeatInterval,
      startDate?: Date
    ): Promise<string> => {
      try {
        setError(null);
        setIsLoading(true);

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        const baseDate = startDate || new Date();
        let identifier: string;

        switch (interval) {
          case RepeatInterval.MINUTE:
            identifier = await schedule(content, { type: 'interval', seconds: 60, repeats: true });
            break;
          case RepeatInterval.HOUR:
            identifier = await schedule(content, {
              type: 'interval',
              seconds: 3600,
              repeats: true,
            });
            break;
          case RepeatInterval.DAY:
            identifier = await scheduleDaily(content, baseDate.getHours(), baseDate.getMinutes());
            break;
          case RepeatInterval.WEEK: {
            const weekday = baseDate.getDay() === 0 ? 7 : baseDate.getDay();
            identifier = await scheduleWeekly(
              content,
              weekday,
              baseDate.getHours(),
              baseDate.getMinutes()
            );
            break;
          }
          case RepeatInterval.MONTH:
            identifier = await scheduleMonthly(
              content,
              baseDate.getDate(),
              baseDate.getHours(),
              baseDate.getMinutes()
            );
            break;
          case RepeatInterval.YEAR:
            identifier = await scheduleYearly(
              content,
              baseDate.getMonth() + 1,
              baseDate.getDate(),
              baseDate.getHours(),
              baseDate.getMinutes()
            );
            break;
          default:
            identifier = await schedule(content, { type: 'interval', seconds: 60, repeats: true });
        }

        await updateScheduledCount();
        return identifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'SCHEDULE_RECURRING_ERROR',
          message: 'Failed to schedule recurring notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      } finally {
        setIsLoading(false);
      }
    },
    [schedule, scheduleDaily, scheduleWeekly, scheduleMonthly, scheduleYearly, updateScheduledCount]
  );

  /**
   * Get all scheduled notifications
   */
  const getScheduledNotifications = useCallback(async (): Promise<NotificationRequest[]> => {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      setScheduledCount(scheduled.length);
      return scheduled;
    } catch (err) {
      log.error('[useNotificationScheduler] Failed to get scheduled notifications:', err);
      return [];
    }
  }, []);

  /**
   * Cancel a scheduled notification
   */
  const cancelScheduledNotification = useCallback(
    async (identifier: string): Promise<void> => {
      try {
        setError(null);

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        await schedulerRef.current.cancel(identifier);
        await updateScheduledCount();
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'CANCEL_SCHEDULED_ERROR',
          message: 'Failed to cancel scheduled notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      }
    },
    [updateScheduledCount]
  );

  /**
   * Cancel all scheduled notifications
   */
  const cancelAllScheduledNotifications = useCallback(async (): Promise<void> => {
    try {
      setError(null);

      if (!schedulerRef.current) {
        throw new Error('Scheduler not initialized');
      }

      await schedulerRef.current.cancelAll();
      setScheduledCount(0);
    } catch (err) {
      const notificationError: NotificationError = {
        code: 'CANCEL_ALL_SCHEDULED_ERROR',
        message: 'Failed to cancel all scheduled notifications',
        originalError: err,
      };
      setError(notificationError);
      throw notificationError;
    }
  }, []);

  /**
   * Update a scheduled notification
   */
  const updateScheduledNotification = useCallback(
    async (
      identifier: string,
      content: NotificationContent,
      trigger: NotificationTrigger
    ): Promise<string> => {
      try {
        setError(null);
        setIsLoading(true);

        if (!schedulerRef.current) {
          throw new Error('Scheduler not initialized');
        }

        await schedulerRef.current.cancel(identifier);
        const newIdentifier = await schedule(content, trigger);

        await updateScheduledCount();
        return newIdentifier;
      } catch (err) {
        const notificationError: NotificationError = {
          code: 'UPDATE_SCHEDULED_ERROR',
          message: 'Failed to update scheduled notification',
          originalError: err,
        };
        setError(notificationError);
        throw notificationError;
      } finally {
        setIsLoading(false);
      }
    },
    [updateScheduledCount]
  );

  return {
    // Basic Scheduling
    schedule,
    scheduleAt,
    scheduleIn,

    // Recurring Schedules
    scheduleDaily,
    scheduleWeekly,
    scheduleMonthly,
    scheduleYearly,

    // Multiple Schedules
    scheduleBatch,
    scheduleRecurring,

    // Management
    getScheduledNotifications,
    cancelScheduledNotification,
    cancelAllScheduledNotifications,
    updateScheduledNotification,

    // State
    isLoading,
    error,
    scheduledCount,
  };
}

export default useNotificationScheduler;
