import { logger } from '../../shared/logger';

const log = logger.child('NotificationScheduler');

import { parseDateInput } from '../../localization';
/**
 * NotificationScheduler.ts
 * Advanced notification scheduling system with complex scheduling patterns
 * Handles recurring notifications, timezone-aware scheduling, and iOS notification limits
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  NotificationContent,
  NotificationTrigger,
  ScheduledNotification,
  ScheduleOptions,
  NotificationStatus,
} from '../types';
import { NotificationStorage } from './NotificationStorage';

const IOS_NOTIFICATION_LIMIT = 64;

export class NotificationScheduler {
  private static instance: NotificationScheduler | null = null;
  private storage: NotificationStorage;
  private scheduledCount = 0;

  constructor() {
    this.storage = NotificationStorage.getInstance();
    this.initialize();
  }

  static getInstance(): NotificationScheduler {
    if (!NotificationScheduler.instance) {
      NotificationScheduler.instance = new NotificationScheduler();
    }
    return NotificationScheduler.instance;
  }

  private async initialize(): Promise<void> {
    try {
      await this.loadScheduledNotifications();
      await this.syncWithSystem();
      log.info('[NotificationScheduler] Initialized successfully');
    } catch (error) {
      log.error('[NotificationScheduler] Initialization error:', error);
    }
  }

  // Public API ---------------------------------------------------------------

  public async schedule(content: NotificationContent, options: ScheduleOptions): Promise<string> {
    if (Platform.OS === 'ios' && (await this.isAtIOSLimit())) {
      log.warn('[NotificationScheduler] iOS notification limit reached, scheduling anyway');
    }

    const trigger = this.createTrigger(options);
    const identifier = await this.scheduleWithSystem(content, trigger);

    const scheduled: ScheduledNotification = {
      id: identifier,
      content,
      trigger,
      options,
      createdAt: new Date(),
      status: NotificationStatus.SCHEDULED,
    };

    await this.storage.saveScheduledNotification(scheduled);
    this.scheduledCount++;
    return identifier;
  }

  public async scheduleWithTrigger(
    content: NotificationContent,
    trigger: NotificationTrigger,
    options?: ScheduleOptions
  ): Promise<string> {
    if (Platform.OS === 'ios' && (await this.isAtIOSLimit())) {
      log.warn('[NotificationScheduler] iOS notification limit reached, scheduling anyway');
    }

    const identifier = await this.scheduleWithSystem(content, trigger);

    const scheduled: ScheduledNotification = {
      id: identifier,
      content,
      trigger,
      options,
      createdAt: new Date(),
      status: NotificationStatus.SCHEDULED,
    };

    await this.storage.saveScheduledNotification(scheduled);
    this.scheduledCount++;
    return identifier;
  }

  public async scheduleDaily(
    content: NotificationContent,
    hour: number,
    minute: number
  ): Promise<string> {
    return this.schedule(content, { type: 'daily', hour, minute, recurring: true });
  }

  public async scheduleWeekly(
    content: NotificationContent,
    weekday: number,
    hour: number,
    minute: number
  ): Promise<string> {
    return this.schedule(content, { type: 'weekly', weekday, hour, minute, recurring: true });
  }

  public async scheduleMonthly(
    content: NotificationContent,
    dayOfMonth: number,
    hour: number,
    minute: number
  ): Promise<string> {
    return this.schedule(content, { type: 'monthly', dayOfMonth, hour, minute, recurring: true });
  }

  public async scheduleYearly(content: NotificationContent, date: Date): Promise<string> {
    return this.schedule(content, { type: 'yearly', date, recurring: true });
  }

  public async cancel(identifier: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(identifier);
    await this.storage.deleteScheduledNotification(identifier);
    this.scheduledCount = Math.max(0, this.scheduledCount - 1);
  }

  public async cancelAll(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await this.storage.clearScheduledNotifications();
    this.scheduledCount = 0;
  }

  public async getScheduled(): Promise<ScheduledNotification[]> {
    return await this.storage.getScheduledNotifications();
  }

  // Internal helpers ---------------------------------------------------------

  private createTrigger(options: ScheduleOptions): NotificationTrigger {
    switch (options.type) {
      case 'immediate':
        return { type: 'immediate' };
      case 'date':
        return { type: 'date', date: this.ensureFutureDate(options.date!) };
      case 'interval':
      case 'timeInterval':
        return {
          type: 'timeInterval',
          seconds: options.intervalSeconds!,
          repeats: options.recurring,
        };
      case 'daily':
        return { type: 'daily', hour: options.hour!, minute: options.minute! };
      case 'weekly':
        return {
          type: 'weekly',
          weekday: options.weekday!,
          hour: options.hour!,
          minute: options.minute!,
        };
      case 'calendar':
        return {
          type: 'calendar',
          year: options.year,
          month: options.month,
          day: options.dayOfMonth,
          weekday: options.weekday,
          hour: options.hour,
          minute: options.minute,
          second: options.second,
          repeats: options.recurring,
        };
      case 'monthly': {
        const next = this.calculateNextMonthlyDate(
          options.dayOfMonth!,
          options.hour!,
          options.minute!
        );
        return { type: 'monthly', date: next };
      }
      case 'yearly':
        return { type: 'yearly', date: this.ensureFutureYearly(options.date || new Date()) };
      default:
        return { type: 'interval', seconds: 60, repeats: false };
    }
  }

  private convertToExpoTrigger(
    trigger: NotificationTrigger
  ): Notifications.NotificationTriggerInput {
    switch (trigger.type) {
      case 'interval':
      case 'timeInterval':
        return {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: trigger.seconds,
          repeats: trigger.repeats || false,
        };
      case 'date':
        return {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: trigger.date,
        };
      case 'daily':
        return {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          hour: trigger.hour,
          minute: trigger.minute,
          repeats: true,
        };
      case 'weekly':
        return {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: this.normalizeExpoWeekday(trigger.weekday),
          hour: trigger.hour,
          minute: trigger.minute,
        };
      case 'calendar':
        return {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          year: trigger.year,
          month: trigger.month,
          day: trigger.day,
          weekday:
            trigger.weekday !== undefined ? this.normalizeExpoWeekday(trigger.weekday) : undefined,
          hour: trigger.hour,
          minute: trigger.minute,
          second: trigger.second,
          repeats: trigger.repeats || false,
        };
      case 'monthly':
        return {
          type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
          day: trigger.date.getDate(),
          hour: trigger.date.getHours(),
          minute: trigger.date.getMinutes(),
        };
      case 'yearly':
        return {
          type: Notifications.SchedulableTriggerInputTypes.YEARLY,
          month: trigger.date.getMonth() + 1,
          day: trigger.date.getDate(),
          hour: trigger.date.getHours(),
          minute: trigger.date.getMinutes(),
        };
      case 'immediate':
        return null;
      default:
        return {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 60,
          repeats: false,
        };
    }
  }

  private async scheduleWithSystem(
    content: NotificationContent,
    trigger: NotificationTrigger
  ): Promise<string> {
    const expoTrigger = this.convertToExpoTrigger(trigger);
    const notificationContent: Notifications.NotificationContentInput = {
      title: content.title,
      subtitle: content.subtitle,
      body: content.body,
      data: content.data,
      badge: content.badge,
      sound:
        content.sound !== false ? (content.sound === true ? 'default' : content.sound) : undefined,
      categoryIdentifier: content.categoryIdentifier,
    };
    if (Platform.OS === 'android' && (content.channelId || content.androidChannelId)) {
      (notificationContent as any).channelId = content.channelId ?? content.androidChannelId;
    }
    return await Notifications.scheduleNotificationAsync({
      content: notificationContent,
      trigger: expoTrigger,
    });
  }

  private calculateNextMonthlyDate(dayOfMonth: number, hour: number, minute: number): Date {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), dayOfMonth, hour, minute, 0);
    if (target.getTime() <= now.getTime()) {
      target.setMonth(target.getMonth() + 1);
    }
    const maxDays = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    if (dayOfMonth > maxDays) {
      target.setDate(maxDays);
    }
    return target;
  }

  private ensureFutureYearly(date: Date): Date {
    const now = new Date();
    const target = parseDateInput(date);
    target.setFullYear(now.getFullYear());
    if (target.getTime() <= now.getTime()) {
      target.setFullYear(now.getFullYear() + 1);
    }
    return target;
  }

  private ensureFutureDate(date: Date): Date {
    const target = parseDateInput(date);
    const now = Date.now();
    if (target.getTime() <= now) {
      target.setTime(now + 60 * 1000);
    }
    return target;
  }

  private normalizeExpoWeekday(weekday: number): number {
    if (weekday >= 1 && weekday <= 7) {
      return weekday;
    }

    if (weekday >= 0 && weekday <= 6) {
      return weekday === 0 ? 1 : weekday + 1;
    }

    return 1;
  }

  private async isAtIOSLimit(): Promise<boolean> {
    if (Platform.OS !== 'ios') return false;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    this.scheduledCount = scheduled.length;
    return this.scheduledCount >= IOS_NOTIFICATION_LIMIT;
  }

  private async loadScheduledNotifications(): Promise<void> {
    const scheduled = await this.storage.getScheduledNotifications();
    this.scheduledCount = scheduled.length;
  }

  private async syncWithSystem(): Promise<void> {
    const systemScheduled = await Notifications.getAllScheduledNotificationsAsync();
    this.scheduledCount = systemScheduled.length;
    log.info('[NotificationScheduler] Synced with system:', this.scheduledCount);
  }
}
