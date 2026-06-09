// audit-ignore PERF-ASYNC-004: fan-out is bounded by feature-owned collections or fixed worker windows.
import { logger } from '../../shared/logger';

const log = logger.child('NotificationManager');

import { parseDateInput } from '../../localization';
/**
 * NotificationManager.ts
 * Main notification manager class implementing singleton pattern
 * Manages all notification operations using Expo Notifications API
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  NotificationContent,
  NotificationTrigger,
  NotificationRequest,
  NotificationResponse,
  NotificationPriority,
  NotificationHandler,
  NotificationListener,
} from '../types';
import {
  createNotificationHash,
  getNextOccurrenceOfTime,
  getNextOccurrenceOfWeekday,
  sanitizeNotificationContent,
} from '../utils/helpers';

/**
 * Configure default notification behavior
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});
interface DedupEntry {
  hash: string;
  timestamp: number;
  count: number;
}

/**
 * Dedup configuration per priority level
 */
const DEDUP_WINDOWS: Record<string, number> = {
  min: 60000, // 60s for min priority
  low: 45000, // 45s for low priority
  default: 30000, // 30s for default priority
  high: 15000, // 15s for high priority
  max: 5000, // 5s for max priority (urgent - short window)
};

/**
 * NotificationManager - Singleton class for managing all notification operations
 * Integrates with Expo Notifications API for cross-platform notification handling
 * Includes deduplication layer to prevent duplicate notifications
 */
export class NotificationManager {
  private static instance: NotificationManager | null = null;
  private notificationListeners: Map<string, NotificationListener> = new Map();
  private responseListeners: Map<string, NotificationHandler> = new Map();
  private receivedSubscription: Notifications.Subscription | null = null;
  private responseSubscription: Notifications.Subscription | null = null;
  private isInitialized: boolean = false;
  private dedupMap: Map<string, DedupEntry> = new Map();
  private dedupCleanupTimer: ReturnType<typeof setInterval> | null = null;

  /**
   * Private constructor to enforce singleton pattern
   */
  private constructor() {
    this.initialize();
    // Auto-cleanup dedup map every 60 seconds
    this.dedupCleanupTimer = setInterval(() => this.cleanupDedupMap(), 60000);
  }

  /**
   * Get singleton instance of NotificationManager
   * @returns {NotificationManager} The singleton instance
   */
  public static getInstance(): NotificationManager {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager();
    }
    return NotificationManager.instance;
  }

  /**
   * Initialize notification manager and setup listeners
   * @private
   */
  private async initialize(): Promise<void> {
    try {
      if (this.isInitialized) {
        log.info('[NotificationManager] Already initialized');
        return;
      }

      // Setup notification received listener
      this.receivedSubscription = Notifications.addNotificationReceivedListener(
        this.handleNotificationReceived.bind(this)
      );

      // Setup notification response listener
      this.responseSubscription = Notifications.addNotificationResponseReceivedListener(
        this.handleNotificationResponse.bind(this)
      );

      this.isInitialized = true;
      log.info('[NotificationManager] Initialized successfully');
    } catch (error) {
      log.error('[NotificationManager] Initialization error:', error);
      throw new Error(`Failed to initialize NotificationManager: ${error}`);
    }
  }

  /**
   * Send a notification immediately
   * @param {NotificationContent} content - The notification content
   * @returns {Promise<string>} The notification identifier
   */
  public async sendNotification(content: NotificationContent): Promise<string> {
    try {
      const sanitizedContent = sanitizeNotificationContent(content);

      if (!sanitizedContent.title && !sanitizedContent.body) {
        throw new Error('Notification must have either title or body');
      }

      // Deduplication check
      const category = (sanitizedContent.data?.category as string) || '';
      if (
        this.isDuplicate(
          sanitizedContent.title || '',
          sanitizedContent.body || '',
          category,
          sanitizedContent.priority
        )
      ) {
        log.info('[NotificationManager] Duplicate notification suppressed');
        return 'dedup_suppressed';
      }

      const notificationContent: Notifications.NotificationContentInput =
        this.buildContent(sanitizedContent);

      const identifier = await Notifications.scheduleNotificationAsync({
        content: notificationContent,
        trigger: null,
      });

      // Record in dedup map
      this.recordDedup(
        sanitizedContent.title || '',
        sanitizedContent.body || '',
        category,
        sanitizedContent.priority
      );

      log.info('[NotificationManager] Notification sent:', identifier);
      return identifier;
    } catch (error) {
      log.error('[NotificationManager] Send notification error:', error);
      throw new Error(`Failed to send notification: ${error}`);
    }
  }

  /**
   * Schedule a notification with trigger
   * @param {NotificationContent} content - The notification content
   * @param {NotificationTrigger} trigger - The notification trigger
   * @returns {Promise<string>} The scheduled notification identifier
   */
  public async scheduleNotification(
    content: NotificationContent,
    trigger: NotificationTrigger
  ): Promise<string> {
    try {
      const sanitizedContent = sanitizeNotificationContent(content);

      if (!sanitizedContent.title && !sanitizedContent.body) {
        throw new Error('Notification must have either title or body');
      }

      const notificationContent: Notifications.NotificationContentInput =
        this.buildContent(sanitizedContent);
      const expoTrigger = this.convertToExpoTrigger(trigger);

      const identifier = await Notifications.scheduleNotificationAsync({
        content: notificationContent,
        trigger: expoTrigger,
      });

      log.info('[NotificationManager] Notification scheduled:', identifier);
      return identifier;
    } catch (error) {
      log.error('[NotificationManager] Schedule notification error:', error);
      throw new Error(`Failed to schedule notification: ${error}`);
    }
  }

  /**
   * Cancel a scheduled notification
   * @param {string} identifier - The notification identifier to cancel
   * @returns {Promise<void>}
   */
  public async cancelNotification(identifier: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
      log.info('[NotificationManager] Notification cancelled:', identifier);
    } catch (error) {
      log.error('[NotificationManager] Cancel notification error:', error);
      throw new Error(`Failed to cancel notification: ${error}`);
    }
  }

  /**
   * Cancel all scheduled notifications
   * @returns {Promise<void>}
   */
  public async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      log.info('[NotificationManager] All notifications cancelled');
    } catch (error) {
      log.error('[NotificationManager] Cancel all notifications error:', error);
      throw new Error(`Failed to cancel all notifications: ${error}`);
    }
  }

  /**
   * Get all scheduled notifications
   * @returns {Promise<NotificationRequest[]>} Array of scheduled notifications
   */
  public async getScheduledNotifications(): Promise<NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      log.error('[NotificationManager] Get scheduled notifications error:', error);
      throw new Error(`Failed to get scheduled notifications: ${error}`);
    }
  }

  /**
   * Get presented notifications (iOS only)
   * @returns {Promise<NotificationRequest[]>} Array of presented notifications
   */
  public async getPresentedNotifications(): Promise<NotificationRequest[]> {
    try {
      if (Platform.OS !== 'ios') {
        log.info('[NotificationManager] Presented notifications only available on iOS');
        return [];
      }

      const presented = await Notifications.getPresentedNotificationsAsync();
      return presented.map((item) => this.mapFromExpoNotification(item));
    } catch (error) {
      log.error('[NotificationManager] Get presented notifications error:', error);
      throw new Error(`Failed to get presented notifications: ${error}`);
    }
  }

  /**
   * Dismiss a notification (iOS only)
   * @param {string} identifier - The notification identifier to dismiss
   * @returns {Promise<void>}
   */
  public async dismissNotification(identifier: string): Promise<void> {
    try {
      if (Platform.OS !== 'ios') {
        log.info('[NotificationManager] Dismiss notification only available on iOS');
        return;
      }

      await Notifications.dismissNotificationAsync(identifier);
      log.info('[NotificationManager] Notification dismissed:', identifier);
    } catch (error) {
      log.error('[NotificationManager] Dismiss notification error:', error);
      throw new Error(`Failed to dismiss notification: ${error}`);
    }
  }

  /**
   * Dismiss all notifications (iOS only)
   * @returns {Promise<void>}
   */
  public async dismissAllNotifications(): Promise<void> {
    try {
      if (Platform.OS !== 'ios') {
        log.info('[NotificationManager] Dismiss all notifications only available on iOS');
        return;
      }

      await Notifications.dismissAllNotificationsAsync();
      log.info('[NotificationManager] All notifications dismissed');
    } catch (error) {
      log.error('[NotificationManager] Dismiss all notifications error:', error);
      throw new Error(`Failed to dismiss all notifications: ${error}`);
    }
  }

  /**
   * Set badge count
   * @param {number} count - The badge count
   * @returns {Promise<void>}
   */
  public async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
      log.info('[NotificationManager] Badge count set:', count);
    } catch (error) {
      log.error('[NotificationManager] Set badge count error:', error);
      throw new Error(`Failed to set badge count: ${error}`);
    }
  }

  /**
   * Get badge count
   * @returns {Promise<number>} The current badge count
   */
  public async getBadgeCount(): Promise<number> {
    try {
      const count = await Notifications.getBadgeCountAsync();
      return count;
    } catch (error) {
      log.error('[NotificationManager] Get badge count error:', error);
      throw new Error(`Failed to get badge count: ${error}`);
    }
  }

  /**
   * Register notification listener
   * @param {string} id - Unique identifier for the listener
   * @param {NotificationListener} listener - The listener callback
   */
  public registerNotificationListener(id: string, listener: NotificationListener): void {
    this.notificationListeners.set(id, listener);
    log.info('[NotificationManager] Notification listener registered:', id);
  }

  /**
   * Unregister notification listener
   * @param {string} id - The listener identifier to remove
   */
  public unregisterNotificationListener(id: string): void {
    this.notificationListeners.delete(id);
    log.info('[NotificationManager] Notification listener unregistered:', id);
  }

  /**
   * Register response handler
   * @param {string} id - Unique identifier for the handler
   * @param {NotificationHandler} handler - The handler callback
   */
  public registerResponseHandler(id: string, handler: NotificationHandler): void {
    this.responseListeners.set(id, handler);
    log.info('[NotificationManager] Response handler registered:', id);
  }

  /**
   * Unregister response handler
   * @param {string} id - The handler identifier to remove
   */
  public unregisterResponseHandler(id: string): void {
    this.responseListeners.delete(id);
    log.info('[NotificationManager] Response handler unregistered:', id);
  }

  /**
   * Handle notification received event
   * @private
   */
  private handleNotificationReceived(notification: Notifications.Notification): void {
    try {
      log.info('[NotificationManager] Notification received:', notification.request.identifier);

      this.notificationListeners.forEach((listener) => {
        try {
          listener(notification);
        } catch (error) {
          log.error('[NotificationManager] Listener error:', error);
        }
      });
    } catch (error) {
      log.error('[NotificationManager] Handle notification received error:', error);
    }
  }

  /**
   * Handle notification response event
   * @private
   */
  private handleNotificationResponse(response: Notifications.NotificationResponse): void {
    try {
      log.info(
        '[NotificationManager] Notification response:',
        response.notification.request.identifier
      );

      const mappedResponse: NotificationResponse = response as NotificationResponse;

      this.responseListeners.forEach((handler) => {
        try {
          handler(mappedResponse);
        } catch (error) {
          log.error('[NotificationManager] Handler error:', error);
        }
      });
    } catch (error) {
      log.error('[NotificationManager] Handle notification response error:', error);
    }
  }

  /**
   * Convert to Expo trigger format
   * @private
   */
  private convertToExpoTrigger(
    trigger: NotificationTrigger
  ): Notifications.NotificationTriggerInput {
    switch (trigger.type) {
      case 'immediate':
        return null;
      case 'interval':
      case 'timeInterval':
        return {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: trigger.seconds,
          repeats: trigger.repeats ?? false,
        };
      case 'date': {
        return {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: this.ensureFutureDate(trigger.date),
        };
      }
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
          repeats: trigger.repeats ?? false,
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
      default:
        return {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 60,
          repeats: false,
        };
    }
  }

  /**
   * Map from Expo notification format
   * @private
   */
  private mapFromExpoNotification(notification: Notifications.Notification): NotificationRequest {
    return notification.request as NotificationRequest;
  }

  /**
   * Map priority to Expo format
   * @private
   */
  private mapPriorityToExpo(
    priority?: NotificationPriority
  ): Notifications.AndroidNotificationPriority | undefined {
    if (!priority || Platform.OS !== 'android') return undefined;

    const priorityMap = {
      min: Notifications.AndroidNotificationPriority.MIN,
      low: Notifications.AndroidNotificationPriority.LOW,
      default: Notifications.AndroidNotificationPriority.DEFAULT,
      high: Notifications.AndroidNotificationPriority.HIGH,
      max: Notifications.AndroidNotificationPriority.MAX,
    };

    return priorityMap[priority];
  }

  /**
   * Build Expo notification content from our internal type
   * Includes rich notification support (attachments) and iOS thread grouping
   */
  private buildContent(content: NotificationContent): Notifications.NotificationContentInput {
    const notificationContent: Notifications.NotificationContentInput = {
      title: content.title,
      subtitle: content.subtitle,
      body: content.body,
      data: content.data,
      badge: content.badge,
      sound:
        content.sound !== false ? (content.sound === true ? 'default' : content.sound) : undefined,
      launchImageName: content.launchImageName,
      sticky: content.sticky,
      vibrate: Array.isArray(content.vibrate) ? content.vibrate : undefined,
      priority: this.mapPriorityToExpo(content.priority),
      categoryIdentifier: content.categoryIdentifier,
    };

    // iOS: Rich notification attachments
    if (Platform.OS === 'ios' && content.attachments?.length) {
      (notificationContent as any).attachments = content.attachments.map((att) => ({
        identifier: att.uri,
        url: att.uri,
        type: att.mimeType,
      }));
    }

    // iOS: Thread identifier for notification grouping
    if (Platform.OS === 'ios') {
      const threadId =
        content.data?.threadId || content.data?.category || content.categoryIdentifier;
      if (threadId) {
        (notificationContent as any).threadIdentifier = String(threadId);
      }
    }

    // Android: Channel-based grouping
    if (Platform.OS === 'android' && content.androidChannelId) {
      (notificationContent as any).channelId = content.channelId ?? content.androidChannelId;
    }

    return notificationContent;
  }

  /**
   * Ensure we never schedule in the past
   */
  private ensureFutureDate(date: Date): Date {
    const target = parseDateInput(date);
    const now = Date.now();
    if (target.getTime() <= now) {
      target.setTime(now + 60 * 1000);
    }
    return target;
  }

  /**
   * Normalize weekday values to Expo's 1-7 format.
   */
  private normalizeExpoWeekday(weekday: number): number {
    if (weekday >= 1 && weekday <= 7) {
      return weekday;
    }

    if (weekday >= 0 && weekday <= 6) {
      return weekday === 0 ? 1 : weekday + 1;
    }

    return 1;
  }

  // =========================================================================
  // DEDUPLICATION
  // =========================================================================

  /**
   * Check if a notification is a duplicate within the sliding window
   */
  private isDuplicate(
    title: string,
    body: string,
    category: string,
    priority?: NotificationPriority
  ): boolean {
    const hash = createNotificationHash(title, body, category);
    const entry = this.dedupMap.get(hash);
    if (!entry) return false;

    const dedupWindow: number = DEDUP_WINDOWS[priority ?? 'default'] ?? 30000;
    const elapsed = Date.now() - entry.timestamp;
    return elapsed < dedupWindow;
  }

  /**
   * Record a notification in the dedup map
   */
  private recordDedup(
    title: string,
    body: string,
    category: string,
    priority?: NotificationPriority
  ): void {
    const hash = createNotificationHash(title, body, category);
    const existing = this.dedupMap.get(hash);
    this.dedupMap.set(hash, {
      hash,
      timestamp: Date.now(),
      count: (existing?.count || 0) + 1,
    });
  }

  /**
   * Cleanup expired entries from the dedup map
   */
  private cleanupDedupMap(): void {
    const now = Date.now();
    const maxWindow = Math.max(...Object.values(DEDUP_WINDOWS));
    let cleaned = 0;

    this.dedupMap.forEach((entry, key) => {
      if (now - entry.timestamp > maxWindow) {
        this.dedupMap.delete(key);
        cleaned++;
      }
    });

    if (cleaned > 0) {
      log.info(`[NotificationManager] Cleaned ${cleaned} dedup entries`);
    }
  }

  // =========================================================================
  // BATCH SCHEDULING
  // =========================================================================

  /**
   * Schedule multiple notifications in parallel with iOS 64-limit awareness
   * Prunes oldest scheduled notifications if limit would be exceeded
   */
  public async scheduleBatch(
    items: Array<{ content: NotificationContent; trigger: NotificationTrigger }>
  ): Promise<string[]> {
    // On iOS, check against the 64-notification limit
    if (Platform.OS === 'ios') {
      const existing = await Notifications.getAllScheduledNotificationsAsync();
      const available = 64 - existing.length;

      if (items.length > available) {
        // Prune oldest scheduled notifications to make room
        const toRemove = existing
          .sort(
            (a, b) =>
              this.getScheduledTriggerSortTimestamp(a.trigger) -
              this.getScheduledTriggerSortTimestamp(b.trigger)
          )
          .slice(0, items.length - available);

        await Promise.all(
          toRemove.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
        );

        log.info(`[NotificationManager] Pruned ${toRemove.length} old notifications for batch`);
      }
    }

    // Schedule all in parallel
    const results = await Promise.all(
      items.map(async ({ content, trigger }) => {
        try {
          return await this.scheduleNotification(content, trigger);
        } catch (error) {
          log.error('[NotificationManager] Batch item failed:', error);
          return null;
        }
      })
    );

    const successful = results.filter((id): id is string => id !== null);
    log.info(`[NotificationManager] Batch scheduled: ${successful.length}/${items.length}`);
    return successful;
  }

  /**
   * Cleanup and destroy instance
   */
  public destroy(): void {
    try {
      if (this.receivedSubscription) {
        this.receivedSubscription.remove();
        this.receivedSubscription = null;
      }

      if (this.responseSubscription) {
        this.responseSubscription.remove();
        this.responseSubscription = null;
      }

      if (this.dedupCleanupTimer) {
        clearInterval(this.dedupCleanupTimer);
        this.dedupCleanupTimer = null;
      }

      this.notificationListeners.clear();
      this.responseListeners.clear();
      this.dedupMap.clear();
      this.isInitialized = false;

      NotificationManager.instance = null;

      log.info('[NotificationManager] Destroyed successfully');
    } catch (error) {
      log.error('[NotificationManager] Destroy error:', error);
    }
  }

  private getScheduledTriggerSortTimestamp(trigger: unknown): number {
    if (!trigger || typeof trigger !== 'object') {
      return Number.POSITIVE_INFINITY;
    }

    const normalizedTrigger = this.normalizeTriggerPayload(trigger as Record<string, unknown>);

    if (normalizedTrigger.date !== undefined) {
      const dateMs = parseDateInput(normalizedTrigger.date as Date | string | number).getTime();
      if (Number.isFinite(dateMs)) {
        return dateMs;
      }
    }

    if (normalizedTrigger.value !== undefined) {
      const value = normalizedTrigger.value;
      if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
      }

      if (typeof value === 'string' || value instanceof Date) {
        const valueMs = parseDateInput(value as Date | string).getTime();
        if (Number.isFinite(valueMs)) {
          return valueMs;
        }
      }
    }

    const type = String(normalizedTrigger.type ?? '').toLowerCase();
    switch (type) {
      case 'timeinterval':
      case 'interval': {
        const seconds = Number(normalizedTrigger.seconds);
        return Number.isFinite(seconds)
          ? Date.now() + Math.max(0, seconds) * 1000
          : Number.POSITIVE_INFINITY;
      }
      case 'weekly': {
        const weekday = Number(normalizedTrigger.weekday);
        const hour = Number(normalizedTrigger.hour ?? 0);
        const minute = Number(normalizedTrigger.minute ?? 0);
        return getNextOccurrenceOfWeekday(weekday, hour, minute).getTime();
      }
      case 'monthly': {
        const day = Number(normalizedTrigger.day);
        const hour = Number(normalizedTrigger.hour ?? 0);
        const minute = Number(normalizedTrigger.minute ?? 0);
        return this.getNextMonthlyOccurrence(day, hour, minute).getTime();
      }
      case 'yearly': {
        const month = Number(normalizedTrigger.month);
        const day = Number(normalizedTrigger.day);
        const hour = Number(normalizedTrigger.hour ?? 0);
        const minute = Number(normalizedTrigger.minute ?? 0);
        return this.getNextYearlyOccurrence(month, day, hour, minute).getTime();
      }
      case 'calendar':
      case 'daily':
        return this.getCalendarLikeTriggerTimestamp(normalizedTrigger);
      default:
        return Number.POSITIVE_INFINITY;
    }
  }

  private normalizeTriggerPayload(trigger: Record<string, unknown>): Record<string, unknown> {
    if (trigger.value && typeof trigger.value === 'object' && !Array.isArray(trigger.value)) {
      return {
        ...trigger,
        ...(trigger.value as Record<string, unknown>),
      };
    }

    return trigger;
  }

  private getCalendarLikeTriggerTimestamp(trigger: Record<string, unknown>): number {
    const now = new Date();
    const hasExplicitDate =
      trigger.year !== undefined || trigger.month !== undefined || trigger.day !== undefined;
    const candidate = parseDateInput(now);

    candidate.setMilliseconds(0);
    candidate.setHours(
      Number(trigger.hour ?? 0),
      Number(trigger.minute ?? 0),
      Number(trigger.second ?? 0),
      0
    );

    if (trigger.year !== undefined) {
      candidate.setFullYear(Number(trigger.year));
    }
    if (trigger.month !== undefined) {
      candidate.setMonth(Number(trigger.month) - 1);
    }
    if (trigger.day !== undefined) {
      candidate.setDate(Number(trigger.day));
    }

    if (trigger.weekday !== undefined && trigger.day === undefined) {
      return getNextOccurrenceOfWeekday(
        Number(trigger.weekday),
        Number(trigger.hour ?? 0),
        Number(trigger.minute ?? 0),
        now
      ).getTime();
    }

    if (!hasExplicitDate) {
      return getNextOccurrenceOfTime(
        Number(trigger.hour ?? 0),
        Number(trigger.minute ?? 0),
        now
      ).getTime();
    }

    if (candidate.getTime() <= now.getTime()) {
      if (trigger.year !== undefined) {
        return Number.POSITIVE_INFINITY;
      }

      if (trigger.month !== undefined && trigger.day !== undefined) {
        candidate.setFullYear(candidate.getFullYear() + 1);
      } else if (trigger.day !== undefined) {
        candidate.setMonth(candidate.getMonth() + 1);
      } else {
        candidate.setDate(candidate.getDate() + 1);
      }
    }

    return candidate.getTime();
  }

  private getNextMonthlyOccurrence(day: number, hour: number, minute: number): Date {
    const now = new Date();
    const safeDay = Number.isFinite(day) ? Math.max(1, day) : 1;
    const candidate = new Date(now.getFullYear(), now.getMonth(), safeDay, hour, minute, 0, 0);

    if (candidate.getTime() <= now.getTime()) {
      candidate.setMonth(candidate.getMonth() + 1);
    }

    const maxDays = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
    if (safeDay > maxDays) {
      candidate.setDate(maxDays);
    }

    return candidate;
  }

  private getNextYearlyOccurrence(month: number, day: number, hour: number, minute: number): Date {
    const now = new Date();
    const safeMonth = Number.isFinite(month) ? Math.min(Math.max(1, month), 12) : 1;
    const safeDay = Number.isFinite(day) ? Math.max(1, day) : 1;
    const candidate = new Date(now.getFullYear(), safeMonth - 1, safeDay, hour, minute, 0, 0);

    if (candidate.getTime() <= now.getTime()) {
      candidate.setFullYear(candidate.getFullYear() + 1);
    }

    const maxDays = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
    if (safeDay > maxDays) {
      candidate.setDate(maxDays);
    }

    return candidate;
  }
}

// Export singleton instance
export default NotificationManager.getInstance();
