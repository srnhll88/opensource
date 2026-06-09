/**
 * helpers.ts
 * Utility functions for notification system
 * Provides ID generation, date/time utilities, formatting, and sanitization
 */

import { Platform } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { formatDate, formatTime, parseDateInput } from '../../localization';
import {
  NotificationContent,
  NotificationTrigger,
  RepeatInterval,
  NotificationCategory,
  NotificationPriority,
  DateTrigger,
  TimeIntervalTrigger,
  DailyTrigger,
  WeeklyTrigger,
  CalendarTrigger,
  MonthlyTrigger,
  YearlyTrigger,
} from '../types';

/**
 * Generate a unique notification ID
 * @param prefix - Optional prefix for the ID
 * @returns Unique notification identifier
 */
export function generateNotificationId(prefix: string = 'notif'): string {
  return `${prefix}_${randomUUID()}`;
}

/**
 * Generate a batch of unique notification IDs
 * @param count - Number of IDs to generate
 * @param prefix - Optional prefix for the IDs
 * @returns Array of unique notification identifiers
 */
export function generateNotificationIds(count: number, prefix: string = 'notif'): string[] {
  const ids: string[] = [];

  for (let i = 0; i < count; i++) {
    ids.push(`${prefix}_${randomUUID()}`);
  }

  return ids;
}

/**
 * Format notification time for display
 * @param date - Date to format
 * @param includeDate - Include date in the format
 * @returns Formatted time string
 */
export function formatNotificationTime(date: Date, includeDate: boolean = false): string {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  // If less than 1 minute
  if (diffMins < 1) {
    return 'now';
  }

  // If less than 1 hour
  if (diffHours < 1) {
    return `${diffMins} minute${diffMins === 1 ? '' : 's'}`;
  }

  // If less than 24 hours
  if (diffDays < 1) {
    const hours = diffHours;
    const mins = diffMins % 60;
    if (mins === 0) {
      return `${hours} hour${hours === 1 ? '' : 's'}`;
    }
    return `${hours}h ${mins}m`;
  }

  // If less than 7 days
  if (diffDays < 7) {
    return `${diffDays} day${diffDays === 1 ? '' : 's'}`;
  }

  // Format full date
  if (includeDate) {
    return formatDate(date, 'medium');
  }

  return formatTime(date);
}

/**
 * Format relative time (e.g., "2 hours ago", "in 3 days")
 * @param date - Date to format relative to now
 * @returns Formatted relative time string
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = Math.abs(date.getTime() - now.getTime());
  const isPast = date.getTime() < now.getTime();

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  let result = '';

  if (seconds < 60) {
    result = 'just now';
  } else if (minutes < 60) {
    result = `${minutes} minute${minutes === 1 ? '' : 's'}`;
  } else if (hours < 24) {
    result = `${hours} hour${hours === 1 ? '' : 's'}`;
  } else if (days < 7) {
    result = `${days} day${days === 1 ? '' : 's'}`;
  } else if (weeks < 4) {
    result = `${weeks} week${weeks === 1 ? '' : 's'}`;
  } else if (months < 12) {
    result = `${months} month${months === 1 ? '' : 's'}`;
  } else {
    result = `${years} year${years === 1 ? '' : 's'}`;
  }

  if (result === 'just now') {
    return result;
  }

  return isPast ? `${result} ago` : `in ${result}`;
}

/**
 * Calculate next trigger date for recurring notifications
 * @param interval - Repeat interval
 * @param fromDate - Starting date (defaults to now)
 * @returns Next trigger date
 */
export function calculateNextTriggerDate(
  interval: RepeatInterval,
  fromDate: Date = new Date()
): Date {
  const nextDate = parseDateInput(fromDate);

  switch (interval) {
    case RepeatInterval.MINUTE:
      nextDate.setMinutes(nextDate.getMinutes() + 1);
      break;
    case RepeatInterval.HOUR:
      nextDate.setHours(nextDate.getHours() + 1);
      break;
    case RepeatInterval.DAY:
      nextDate.setDate(nextDate.getDate() + 1);
      break;
    case RepeatInterval.WEEK:
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case RepeatInterval.MONTH:
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case RepeatInterval.YEAR:
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
    default:
      break;
  }

  return nextDate;
}

/**
 * Convert seconds to human-readable duration
 * @param seconds - Number of seconds
 * @returns Human-readable duration string
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} second${seconds === 1 ? '' : 's'}`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes < 60) {
    if (remainingSeconds === 0) {
      return `${minutes} minute${minutes === 1 ? '' : 's'}`;
    }
    return `${minutes}m ${remainingSeconds}s`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours < 24) {
    if (remainingMinutes === 0) {
      return `${hours} hour${hours === 1 ? '' : 's'}`;
    }
    return `${hours}h ${remainingMinutes}m`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  if (remainingHours === 0) {
    return `${days} day${days === 1 ? '' : 's'}`;
  }
  return `${days}d ${remainingHours}h`;
}

/**
 * Sanitize notification content for security
 * @param content - Notification content to sanitize
 * @returns Sanitized notification content
 */
export function sanitizeNotificationContent(content: NotificationContent): NotificationContent {
  const sanitized: NotificationContent = { ...content };

  // Sanitize text fields
  if (sanitized.title) {
    sanitized.title = sanitizeText(sanitized.title);
  }
  if (sanitized.subtitle) {
    sanitized.subtitle = sanitizeText(sanitized.subtitle);
  }
  if (sanitized.body) {
    sanitized.body = sanitizeText(sanitized.body);
  }

  // Validate badge number
  if (sanitized.badge !== undefined) {
    sanitized.badge = Math.max(0, Math.floor(Number(sanitized.badge) || 0));
  }

  // Sanitize data object
  if (sanitized.data) {
    sanitized.data = sanitizeObject(sanitized.data);
  }

  return sanitized;
}

/**
 * Sanitize text by removing potentially harmful content
 * @param text - Text to sanitize
 * @returns Sanitized text
 */
export function sanitizeText(text: string): string {
  // Remove HTML tags
  let sanitized = text.replace(/<[^>]*>/g, '');

  // Remove excessive whitespace
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  // Limit length (iOS has a limit of ~1000 characters for notification body)
  const maxLength = 1000;
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength - 3) + '...';
  }

  return sanitized;
}

/**
 * Sanitize object by removing potentially harmful content
 * @param obj - Object to sanitize
 * @returns Sanitized object
 */
export function sanitizeObject(obj: any): any {
  if (typeof obj === 'string') {
    return sanitizeText(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }

  if (typeof obj === 'object' && obj !== null) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      // Skip functions and undefined values
      if (typeof value !== 'function' && value !== undefined) {
        sanitized[sanitizeText(key)] = sanitizeObject(value);
      }
    }
    return sanitized;
  }

  return obj;
}

/**
 * Get the next occurrence of a specific time
 * @param hours - Hour (0-23)
 * @param minutes - Minutes (0-59)
 * @param fromDate - Starting date (defaults to now)
 * @returns Date of next occurrence
 */
export function getNextOccurrenceOfTime(
  hours: number,
  minutes: number,
  fromDate: Date = new Date()
): Date {
  const next = parseDateInput(fromDate);
  next.setHours(hours, minutes, 0, 0);

  // If the time has already passed today, move to tomorrow
  if (next <= fromDate) {
    next.setDate(next.getDate() + 1);
  }

  return next;
}

/**
 * Get the next occurrence of a specific weekday and time
 * @param weekday - Day of week (0 = Sunday, 6 = Saturday)
 * @param hours - Hour (0-23)
 * @param minutes - Minutes (0-59)
 * @param fromDate - Starting date (defaults to now)
 * @returns Date of next occurrence
 */
export function getNextOccurrenceOfWeekday(
  weekday: number,
  hours: number,
  minutes: number,
  fromDate: Date = new Date()
): Date {
  const targetWeekday = normalizeWeekday(weekday);
  const next = parseDateInput(fromDate);
  const currentWeekday = next.getDay();
  let daysUntilTarget = targetWeekday - currentWeekday;

  // If the target day is in the past this week, or it's today but the time has passed.
  if (
    daysUntilTarget < 0 ||
    (daysUntilTarget === 0 &&
      (next.getHours() > hours || (next.getHours() === hours && next.getMinutes() >= minutes)))
  ) {
    daysUntilTarget += 7;
  }

  next.setDate(next.getDate() + daysUntilTarget);
  next.setHours(hours, minutes, 0, 0);

  return next;
}

/**
 * Parse trigger to get next trigger date
 * @param trigger - Notification trigger
 * @returns Next trigger date or null for immediate triggers
 */
export function getTriggerDate(trigger: NotificationTrigger): Date | null {
  if (!trigger) return null;

  switch (trigger.type) {
    case 'immediate':
      return null;

    case 'date':
      return (trigger as DateTrigger).date;

    case 'interval':
    case 'timeInterval':
      const intervalTrigger = trigger as TimeIntervalTrigger;
      const date = new Date();
      date.setSeconds(date.getSeconds() + intervalTrigger.seconds);
      return date;

    case 'daily':
      const dailyTrigger = trigger as DailyTrigger;
      return getNextOccurrenceOfTime(dailyTrigger.hour, dailyTrigger.minute);

    case 'weekly':
      const weeklyTrigger = trigger as WeeklyTrigger;
      return getNextOccurrenceOfWeekday(
        weeklyTrigger.weekday,
        weeklyTrigger.hour,
        weeklyTrigger.minute
      );

    case 'calendar':
      return getCalendarTriggerDate(trigger as CalendarTrigger);

    case 'monthly':
      return (trigger as MonthlyTrigger).date;

    case 'yearly':
      return (trigger as YearlyTrigger).date;

    default:
      return null;
  }
}

function normalizeWeekday(weekday: number): number {
  if (weekday >= 1 && weekday <= 7) {
    return weekday % 7;
  }

  if (weekday >= 0 && weekday <= 6) {
    return weekday;
  }

  return 0;
}

function getCalendarTriggerDate(trigger: CalendarTrigger): Date {
  const now = new Date();
  const candidate = new Date(now);

  candidate.setMilliseconds(0);

  if (trigger.year !== undefined) {
    candidate.setFullYear(trigger.year);
  }
  if (trigger.month !== undefined) {
    candidate.setMonth(trigger.month - 1);
  }
  if (trigger.day !== undefined) {
    candidate.setDate(trigger.day);
  }
  if (trigger.hour !== undefined) {
    candidate.setHours(trigger.hour);
  }
  if (trigger.minute !== undefined) {
    candidate.setMinutes(trigger.minute);
  }
  if (trigger.second !== undefined) {
    candidate.setSeconds(trigger.second);
  } else {
    candidate.setSeconds(0);
  }

  if (trigger.weekday !== undefined && trigger.day === undefined) {
    const weekdayDate = getNextOccurrenceOfWeekday(
      trigger.weekday,
      trigger.hour ?? candidate.getHours(),
      trigger.minute ?? candidate.getMinutes(),
      now
    );
    weekdayDate.setSeconds(trigger.second ?? 0, 0);
    return weekdayDate;
  }

  if (candidate.getTime() <= now.getTime()) {
    if (trigger.year !== undefined) {
      return candidate;
    }

    if (trigger.month !== undefined && trigger.day !== undefined) {
      candidate.setFullYear(candidate.getFullYear() + 1);
    } else if (trigger.day !== undefined) {
      candidate.setMonth(candidate.getMonth() + 1);
    } else {
      candidate.setDate(candidate.getDate() + 1);
    }
  }

  return candidate;
}

/**
 * Check if a date is in the past
 * @param date - Date to check
 * @returns True if the date is in the past
 */
export function isDateInPast(date: Date): boolean {
  return date.getTime() < Date.now();
}

/**
 * Get human-readable category name
 * @param category - Notification category
 * @returns Human-readable category name
 */
export function getCategoryDisplayName(category: NotificationCategory): string {
  const categoryNames: Record<NotificationCategory, string> = {
    [NotificationCategory.ALERT]: 'Alert',
    [NotificationCategory.REMINDER]: 'Reminder',
    [NotificationCategory.MESSAGE]: 'Message',
    [NotificationCategory.SOCIAL]: 'Social',
    [NotificationCategory.SYSTEM]: 'System',
    [NotificationCategory.PRODUCTIVITY]: 'Productivity',
    [NotificationCategory.HEALTH]: 'Health',
    [NotificationCategory.ENTERTAINMENT]: 'Entertainment',
    [NotificationCategory.NEWS]: 'News',
    [NotificationCategory.PROMO]: 'Promotion',
    [NotificationCategory.TASK]: 'Task',
    [NotificationCategory.EVENT]: 'Event',
    [NotificationCategory.APPOINTMENT]: 'Appointment',
    [NotificationCategory.HABIT]: 'Habit',
    [NotificationCategory.GOAL]: 'Goal',
    [NotificationCategory.CUSTOM]: 'Custom',
  };

  return categoryNames[category] || 'Unknown';
}

/**
 * Get human-readable priority name
 * @param priority - Notification priority
 * @returns Human-readable priority name
 */
export function getPriorityDisplayName(priority: NotificationPriority): string {
  const priorityNames: Record<NotificationPriority, string> = {
    [NotificationPriority.MIN]: 'Minimum',
    [NotificationPriority.LOW]: 'Low',
    [NotificationPriority.DEFAULT]: 'Default',
    [NotificationPriority.HIGH]: 'High',
    [NotificationPriority.MAX]: 'Maximum',
  };

  return priorityNames[priority] || 'Default';
}

/**
 * Get priority color for UI display
 * @param priority - Notification priority
 * @returns Color hex code
 */
/**
 * Get priority color for UI display
 * NOTE: Returns semantic keys that should be resolved via theme.
 * For theme-aware usage, prefer getPriorityThemeColor() instead.
 * @param priority - Notification priority
 * @param theme - Theme object from useTheme()
 * @returns Color from theme
 */
export function getPriorityColor(priority: NotificationPriority, theme?: any): string {
  if (theme) {
    const priorityColors: Record<NotificationPriority, string> = {
      [NotificationPriority.MIN]: theme.colors.text.tertiary,
      [NotificationPriority.LOW]: theme.colors.semantic.info,
      [NotificationPriority.DEFAULT]: theme.colors.semantic.success,
      [NotificationPriority.HIGH]: theme.colors.semantic.warning,
      [NotificationPriority.MAX]: theme.colors.semantic.error,
    };
    return priorityColors[priority] || theme.colors.semantic.success;
  }

  // Fallback for non-React contexts (services, background tasks)
  const fallbackColors: Record<NotificationPriority, string> = {
    [NotificationPriority.MIN]: '#9E9E9E',
    [NotificationPriority.LOW]: '#3B82F6',
    [NotificationPriority.DEFAULT]: '#10B981',
    [NotificationPriority.HIGH]: '#F59E0B',
    [NotificationPriority.MAX]: '#EF4444',
  };
  return fallbackColors[priority] || '#10B981';
}

/**
 * Truncate text with ellipsis
 * @param text - Text to truncate
 * @param maxLength - Maximum length
 * @returns Truncated text
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Create a delay promise
 * @param ms - Milliseconds to delay
 * @returns Promise that resolves after the delay
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Check if platform supports specific notification features
 */
export const PlatformSupport = {
  /**
   * Check if platform supports notification badges
   */
  supportsBadges: (): boolean => {
    return Platform.OS === 'ios' || Platform.OS === 'web';
  },

  /**
   * Check if platform supports notification sounds
   */
  supportsSounds: (): boolean => {
    return true; // Supported on all platforms
  },

  /**
   * Check if platform supports notification categories
   */
  supportsCategories: (): boolean => {
    return Platform.OS === 'ios';
  },

  /**
   * Check if platform supports notification attachments
   */
  supportsAttachments: (): boolean => {
    return Platform.OS === 'ios';
  },

  /**
   * Check if platform supports notification channels
   */
  supportsChannels: (): boolean => {
    return Platform.OS === 'android';
  },

  /**
   * Check if platform supports sticky notifications
   */
  supportsSticky: (): boolean => {
    return Platform.OS === 'android';
  },
};

/**
 * Retry an async operation with exponential backoff
 * @param fn - The async function to retry
 * @param options - Retry configuration
 * @returns The result of the function
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    baseDelay?: number;
    maxDelay?: number;
    onRetry?: (attempt: number, error: Error) => void;
  } = {}
): Promise<T> {
  const { maxRetries = 3, baseDelay = 500, maxDelay = 5000, onRetry } = options;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      if (attempt < maxRetries) {
        const delayMs = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
        onRetry?.(attempt + 1, error);
        await delay(delayMs);
      }
    }
  }

  throw lastError!;
}

/**
 * Debounce an async function to prevent rapid successive calls
 * @param fn - The function to debounce
 * @param wait - Debounce delay in milliseconds
 * @returns Debounced function
 */
export function debounceAsync<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  wait: number
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  let timeoutId: NodeJS.Timeout | null = null;
  let pendingResolve: ((value: any) => void) | null = null;
  let pendingReject: ((reason: any) => void) | null = null;

  return (...args: Parameters<T>): Promise<ReturnType<T>> => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    return new Promise<ReturnType<T>>((resolve, reject) => {
      pendingResolve = resolve;
      pendingReject = reject;

      timeoutId = setTimeout(async () => {
        try {
          const result = await fn(...args);
          pendingResolve?.(result);
        } catch (error) {
          pendingReject?.(error);
        }
      }, wait);
    });
  };
}

/**
 * Create a notification payload hash for deduplication
 * @param title - Notification title
 * @param body - Notification body
 * @param category - Notification category
 * @returns Hash string
 */
export function createNotificationHash(title: string, body: string, category?: string): string {
  const content = `${title}|${body}|${category || ''}`;
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export default {
  generateNotificationId,
  generateNotificationIds,
  formatNotificationTime,
  formatRelativeTime,
  calculateNextTriggerDate,
  formatDuration,
  sanitizeNotificationContent,
  sanitizeText,
  sanitizeObject,
  getNextOccurrenceOfTime,
  getNextOccurrenceOfWeekday,
  getTriggerDate,
  isDateInPast,
  getCategoryDisplayName,
  getPriorityDisplayName,
  getPriorityColor,
  truncateText,
  delay,
  withRetry,
  debounceAsync,
  createNotificationHash,
  PlatformSupport,
};
