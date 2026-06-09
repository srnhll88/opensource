/**
 * LocalizedNotifications.ts
 *
 * Helper utility for getting localized notification content
 * Uses i18next for translations with variable interpolation
 */

import { logger } from '../../shared/logger';

const log = logger.child('LocalizedNotifications');

import i18next from 'i18next';

/**
 * Notification content structure
 */
export interface LocalizedNotificationContent {
  title: string;
  body: string;
  subtitle?: string;
}

/**
 * Get the current language
 */
export function getCurrentLanguage(): string {
  return i18next.language || 'en';
}

/**
 * Get localized notification content
 *
 * @param key - Translation key (e.g., 'tasks.task.reminder')
 * @param variables - Variables to interpolate
 * @returns Localized notification content
 */
export function getLocalizedNotification(
  key: string,
  variables?: Record<string, string | number>
): LocalizedNotificationContent {
  const ns = 'notifications';

  // Get title, body, and optional subtitle
  const title = i18next.t(`${key}.title`, { ns, ...variables, defaultValue: '' });
  const body = i18next.t(`${key}.body`, { ns, ...variables, defaultValue: '' });
  const subtitle = i18next.t(`${key}.subtitle`, { ns, ...variables, defaultValue: '' });

  // Fallback if translation not found
  if (!title || !body) {
    log.warn(`[LocalizedNotifications] Missing translation for key: ${key}`);
  }

  return {
    title: title || key.split('.').pop() || 'Notification',
    body: body || '',
    subtitle: subtitle || undefined,
  };
}

/**
 * Get a single localized string
 *
 * @param key - Translation key
 * @param variables - Variables to interpolate
 */
export function getNotificationString(
  key: string,
  variables?: Record<string, string | number>
): string {
  return i18next.t(key, { ns: 'notifications', ...variables, defaultValue: key });
}

/**
 * Notification template keys organized by category
 */
export const NotificationKeys = {
  // Tasks
  tasks: {
    deadlineTomorrow: 'tasks.deadline.tomorrow',
    deadlineApproaching: 'tasks.deadline.approaching',
    deadlineOverdue: 'tasks.deadline.overdue',
    taskReminder: 'tasks.task.reminder',
    dailySummary: 'tasks.dailySummary',
  },

  // Digest
  digest: {
    daily: 'digest.daily',
    weekly: 'digest.weekly',
  },

  // System
  system: {
    syncComplete: 'system.syncComplete',
    updateAvailable: 'system.updateAvailable',
    welcomeBack: 'system.welcomeBack',
  },
} as const;

/**
 * Helper to create notification content from a key and variables
 */
export function createLocalizedNotification(
  key: keyof typeof NotificationKeys | string,
  subKey?: string,
  variables?: Record<string, string | number>
): LocalizedNotificationContent {
  let fullKey: string;

  if (typeof key === 'string' && key.includes('.')) {
    fullKey = key;
  } else if (subKey) {
    const category = NotificationKeys[key as keyof typeof NotificationKeys];
    if (category && typeof category === 'object' && subKey in category) {
      fullKey = category[subKey as keyof typeof category];
    } else {
      fullKey = `${key}.${subKey}`;
    }
  } else {
    fullKey = key;
  }

  return getLocalizedNotification(fullKey, variables);
}

/**
 * Example usage:
 *
 * // Get a goal deadline notification
 * const content = getLocalizedNotification('goals.deadline.tomorrow', {
 *   goalName: 'Complete project'
 * });
 *
 * // Using the keys helper
 * const content = createLocalizedNotification('goals', 'deadlineTomorrow', {
 *   goalName: 'Complete project'
 * });
 */
