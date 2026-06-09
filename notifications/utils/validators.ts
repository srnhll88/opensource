/**
 * validators.ts
 * Validation utilities for notification system
 * Provides comprehensive validation for notification payloads, triggers, and permissions
 */

import { Platform } from 'react-native';
import {
  NotificationContent,
  NotificationTrigger,
  NotificationPermissionStatus,
  NotificationCategory,
  NotificationPriority,
  DateTrigger,
  TimeIntervalTrigger,
  DailyTrigger,
  WeeklyTrigger,
  CalendarTrigger,
  MonthlyTrigger,
  YearlyTrigger,
  NotificationChannel,
} from '../types';

/**
 * Validation result structure
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Notification limits based on platform constraints
 */
export const NOTIFICATION_LIMITS = {
  // Text limits
  TITLE_MAX_LENGTH: 100,
  SUBTITLE_MAX_LENGTH: 150,
  BODY_MAX_LENGTH: 1000,

  // iOS specific
  IOS_MAX_ATTACHMENTS: 10,
  IOS_MAX_ATTACHMENT_SIZE: 10 * 1024 * 1024, // 10MB
  IOS_MAX_BADGE_COUNT: 99999,

  // Android specific
  ANDROID_MAX_ACTIONS: 3,
  ANDROID_CHANNEL_NAME_MAX: 40,
  ANDROID_CHANNEL_DESC_MAX: 300,

  // General limits
  MAX_SCHEDULED_NOTIFICATIONS: 64, // iOS limit
  MAX_DATA_SIZE: 4096, // 4KB for data payload
  MIN_INTERVAL_SECONDS: 60, // Minimum interval for repeating notifications
  MAX_FUTURE_DAYS: 365, // Maximum days in future for scheduling
};

/**
 * Validate notification content
 * @param content - Notification content to validate
 * @returns Validation result with errors and warnings
 */
export function validateNotificationContent(content: NotificationContent): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check if content exists
  if (!content) {
    errors.push('Notification content is required');
    return { valid: false, errors, warnings };
  }

  // Validate required fields
  if (!content.title && !content.body) {
    errors.push('Notification must have either title or body');
  }

  // Validate text length
  if (content.title && content.title.length > NOTIFICATION_LIMITS.TITLE_MAX_LENGTH) {
    errors.push(
      `Title exceeds maximum length of ${NOTIFICATION_LIMITS.TITLE_MAX_LENGTH} characters`
    );
  }

  if (content.subtitle && content.subtitle.length > NOTIFICATION_LIMITS.SUBTITLE_MAX_LENGTH) {
    errors.push(
      `Subtitle exceeds maximum length of ${NOTIFICATION_LIMITS.SUBTITLE_MAX_LENGTH} characters`
    );
  }

  if (content.body && content.body.length > NOTIFICATION_LIMITS.BODY_MAX_LENGTH) {
    errors.push(`Body exceeds maximum length of ${NOTIFICATION_LIMITS.BODY_MAX_LENGTH} characters`);
  }

  // Validate badge
  if (content.badge !== undefined) {
    const badge = Number(content.badge);
    if (isNaN(badge) || badge < 0) {
      errors.push('Badge must be a non-negative number');
    } else if (Platform.OS === 'ios' && badge > NOTIFICATION_LIMITS.IOS_MAX_BADGE_COUNT) {
      errors.push(`Badge count exceeds iOS maximum of ${NOTIFICATION_LIMITS.IOS_MAX_BADGE_COUNT}`);
    }
  }

  // Validate sound
  if (content.sound !== undefined && content.sound !== true && content.sound !== false) {
    if (typeof content.sound !== 'string') {
      errors.push('Sound must be boolean or string (sound file name)');
    }
  }

  // Validate data payload
  if (content.data) {
    try {
      const dataSize = JSON.stringify(content.data).length;
      if (dataSize > NOTIFICATION_LIMITS.MAX_DATA_SIZE) {
        errors.push(
          `Data payload exceeds maximum size of ${NOTIFICATION_LIMITS.MAX_DATA_SIZE} bytes`
        );
      }
    } catch (err) {
      errors.push('Data payload is not serializable to JSON');
    }
  }

  // Platform-specific validations
  if (Platform.OS === 'ios') {
    // Validate iOS attachments
    if (content.attachments) {
      if (!Array.isArray(content.attachments)) {
        errors.push('Attachments must be an array');
      } else if (content.attachments.length > NOTIFICATION_LIMITS.IOS_MAX_ATTACHMENTS) {
        errors.push(
          `Number of attachments exceeds iOS maximum of ${NOTIFICATION_LIMITS.IOS_MAX_ATTACHMENTS}`
        );
      }
    }

    // Warn about Android-only features
    if (content.sticky) {
      warnings.push('Sticky notifications are only supported on Android');
    }
    if (content.androidChannelId) {
      warnings.push('Android channel ID will be ignored on iOS');
    }
  }

  if (Platform.OS === 'android') {
    // Warn about iOS-only features
    if (content.attachments) {
      warnings.push('Attachments are only supported on iOS');
    }
    if (content.categoryIdentifier) {
      warnings.push('Category identifier is only supported on iOS');
    }
  }

  // Check for HTML in text fields
  const htmlRegex = /<[^>]*>/;
  if (content.title && htmlRegex.test(content.title)) {
    warnings.push('HTML tags in title will be displayed as plain text');
  }
  if (content.body && htmlRegex.test(content.body)) {
    warnings.push('HTML tags in body will be displayed as plain text');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate notification trigger
 * @param trigger - Notification trigger to validate
 * @returns Validation result with errors and warnings
 */
export function validateNotificationTrigger(trigger: NotificationTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!trigger) {
    // No trigger means immediate notification
    return { valid: true, errors, warnings };
  }

  if (!trigger.type) {
    errors.push('Trigger type is required');
    return { valid: false, errors, warnings };
  }

  switch (trigger.type) {
    case 'immediate':
      return { valid: true, errors, warnings };

    case 'date':
      return validateDateTrigger(trigger as DateTrigger);

    case 'interval':
    case 'timeInterval':
      return validateTimeIntervalTrigger(trigger as TimeIntervalTrigger);

    case 'daily':
      return validateDailyTrigger(trigger as DailyTrigger);

    case 'weekly':
      return validateWeeklyTrigger(trigger as WeeklyTrigger);

    case 'calendar':
      return validateCalendarTrigger(trigger as CalendarTrigger);

    case 'monthly':
      return validateMonthlyTrigger(trigger as MonthlyTrigger);

    case 'yearly':
      return validateYearlyTrigger(trigger as YearlyTrigger);

    default:
      errors.push('Unknown trigger type');
      return { valid: false, errors, warnings };
  }
}

/**
 * Validate date trigger
 * @param trigger - Date trigger to validate
 * @returns Validation result
 */
function validateDateTrigger(trigger: DateTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!trigger.date) {
    errors.push('Date is required for date trigger');
  } else {
    const date = new Date(trigger.date);

    if (isNaN(date.getTime())) {
      errors.push('Invalid date provided');
    } else {
      const now = new Date();
      const diffMs = date.getTime() - now.getTime();

      // Check if date is in the past
      if (diffMs < 0 && !trigger.repeats) {
        errors.push('Cannot schedule notification in the past');
      }

      // Check if date is too far in the future
      const maxFutureMs = NOTIFICATION_LIMITS.MAX_FUTURE_DAYS * 24 * 60 * 60 * 1000;
      if (diffMs > maxFutureMs) {
        warnings.push(
          `Scheduling notification more than ${NOTIFICATION_LIMITS.MAX_FUTURE_DAYS} days in the future may not be reliable`
        );
      }
    }
  }

  if (trigger.repeats) {
    warnings.push(
      'Date trigger with repeats may not work as expected. Consider using calendar trigger for recurring notifications'
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate time interval trigger
 * @param trigger - Time interval trigger to validate
 * @returns Validation result
 */
function validateTimeIntervalTrigger(trigger: TimeIntervalTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (trigger.seconds === undefined || trigger.seconds === null) {
    errors.push('Seconds is required for time interval trigger');
  } else {
    if (trigger.seconds < 0) {
      errors.push('Seconds must be non-negative');
    } else if (trigger.seconds === 0) {
      warnings.push('Time interval of 0 seconds will trigger immediately');
    } else if (trigger.repeats && trigger.seconds < NOTIFICATION_LIMITS.MIN_INTERVAL_SECONDS) {
      errors.push(
        `Repeating interval must be at least ${NOTIFICATION_LIMITS.MIN_INTERVAL_SECONDS} seconds`
      );
    }

    // Warn about very long intervals
    const oneDaySeconds = 24 * 60 * 60;
    if (trigger.seconds > oneDaySeconds * 30) {
      warnings.push(
        'Very long time intervals may not be reliable. Consider using calendar trigger for distant future notifications'
      );
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate daily trigger
 * @param trigger - Daily trigger to validate
 * @returns Validation result
 */
function validateDailyTrigger(trigger: DailyTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (trigger.hour === undefined || trigger.hour === null) {
    errors.push('Hour is required for daily trigger');
  } else if (trigger.hour < 0 || trigger.hour > 23) {
    errors.push('Hour must be between 0 and 23');
  }

  if (trigger.minute === undefined || trigger.minute === null) {
    errors.push('Minute is required for daily trigger');
  } else if (trigger.minute < 0 || trigger.minute > 59) {
    errors.push('Minute must be between 0 and 59');
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate weekly trigger
 * @param trigger - Weekly trigger to validate
 * @returns Validation result
 */
function validateWeeklyTrigger(trigger: WeeklyTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (trigger.weekday === undefined || trigger.weekday === null) {
    errors.push('Weekday is required for weekly trigger');
  } else if (
    !(
      (trigger.weekday >= 0 && trigger.weekday <= 6) ||
      (trigger.weekday >= 1 && trigger.weekday <= 7)
    )
  ) {
    errors.push('Weekday must be between 0 and 6 or between 1 and 7');
  }

  if (trigger.hour === undefined || trigger.hour === null) {
    errors.push('Hour is required for weekly trigger');
  } else if (trigger.hour < 0 || trigger.hour > 23) {
    errors.push('Hour must be between 0 and 23');
  }

  if (trigger.minute === undefined || trigger.minute === null) {
    errors.push('Minute is required for weekly trigger');
  } else if (trigger.minute < 0 || trigger.minute > 59) {
    errors.push('Minute must be between 0 and 59');
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate calendar trigger
 * @param trigger - Calendar trigger to validate
 * @returns Validation result
 */
function validateCalendarTrigger(trigger: CalendarTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate month
  if (trigger.month !== undefined) {
    if (trigger.month < 1 || trigger.month > 12) {
      errors.push('Month must be between 1 and 12');
    }
  }

  // Validate day
  if (trigger.day !== undefined) {
    if (trigger.day < 1 || trigger.day > 31) {
      errors.push('Day must be between 1 and 31');
    }
  }

  // Validate hour
  if (trigger.hour !== undefined) {
    if (trigger.hour < 0 || trigger.hour > 23) {
      errors.push('Hour must be between 0 and 23');
    }
  }

  // Validate minute
  if (trigger.minute !== undefined) {
    if (trigger.minute < 0 || trigger.minute > 59) {
      errors.push('Minute must be between 0 and 59');
    }
  }

  // Validate second
  if (trigger.second !== undefined) {
    if (trigger.second < 0 || trigger.second > 59) {
      errors.push('Second must be between 0 and 59');
    }
  }

  // Validate weekday
  if (trigger.weekday !== undefined) {
    if (trigger.weekday < 1 || trigger.weekday > 7) {
      errors.push('Weekday must be between 1 (Sunday) and 7 (Saturday)');
    }
  }

  // Check for conflicting fields
  if (trigger.day !== undefined && trigger.weekday !== undefined) {
    warnings.push('Both day and weekday are specified. The trigger may not work as expected');
  }

  // At least one time component should be specified
  if (!trigger.month && !trigger.day && !trigger.hour && !trigger.minute && !trigger.weekday) {
    warnings.push('No time components specified for calendar trigger');
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate monthly trigger
 * @param trigger - Monthly trigger to validate
 * @returns Validation result
 */
function validateMonthlyTrigger(trigger: MonthlyTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!trigger.date || isNaN(trigger.date.getTime())) {
    errors.push('Valid date is required for monthly trigger');
    return { valid: false, errors, warnings };
  }

  const day = trigger.date.getDate();
  if (day < 1 || day > 31) {
    errors.push('Monthly trigger day must be between 1 and 31');
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate yearly trigger
 * @param trigger - Yearly trigger to validate
 * @returns Validation result
 */
function validateYearlyTrigger(trigger: YearlyTrigger): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!trigger.date || isNaN(trigger.date.getTime())) {
    errors.push('Valid date is required for yearly trigger');
    return { valid: false, errors, warnings };
  }

  const month = trigger.date.getMonth() + 1;
  const day = trigger.date.getDate();

  if (month < 1 || month > 12) {
    errors.push('Yearly trigger month must be between 1 and 12');
  }

  if (day < 1 || day > 31) {
    errors.push('Yearly trigger day must be between 1 and 31');
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate notification permissions
 * @param permissions - Permission status to validate
 * @returns Validation result
 */
export function validatePermissions(permissions: NotificationPermissionStatus): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!permissions) {
    errors.push('Permission status is required');
    return { valid: false, errors, warnings };
  }

  if (!permissions.granted) {
    errors.push('Notification permissions are not granted');
  }

  // iOS specific permission checks
  if (Platform.OS === 'ios' && permissions.ios) {
    const iosPerms = permissions.ios;

    if (!iosPerms.alert && !iosPerms.badge && !iosPerms.sound) {
      warnings.push('No iOS notification types are enabled (alert, badge, or sound)');
    }

    if (permissions.status === 'denied') {
      errors.push('Notifications are denied on iOS. User must enable in Settings');
    } else if (permissions.status === 'undetermined') {
      warnings.push('Notification permission has not been requested yet');
    }
  }

  // Android specific permission checks
  if (Platform.OS === 'android' && permissions.android) {
    const androidPerms = permissions.android;

    if (androidPerms.importance !== undefined && androidPerms.importance === 0) {
      warnings.push('Notification importance is set to NONE on Android');
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Check notification limits
 * @param currentCount - Current number of scheduled notifications
 * @returns Validation result
 */
export function checkNotificationLimits(currentCount: number): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (currentCount >= NOTIFICATION_LIMITS.MAX_SCHEDULED_NOTIFICATIONS) {
    errors.push(
      `Maximum number of scheduled notifications (${NOTIFICATION_LIMITS.MAX_SCHEDULED_NOTIFICATIONS}) reached`
    );
  } else if (currentCount >= NOTIFICATION_LIMITS.MAX_SCHEDULED_NOTIFICATIONS * 0.8) {
    warnings.push(
      `Approaching maximum notification limit (${currentCount}/${NOTIFICATION_LIMITS.MAX_SCHEDULED_NOTIFICATIONS})`
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate notification channel (Android)
 * @param channel - Notification channel to validate
 * @returns Validation result
 */
export function validateNotificationChannel(channel: NotificationChannel): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!channel) {
    errors.push('Channel is required');
    return { valid: false, errors, warnings };
  }

  if (!channel.id) {
    errors.push('Channel ID is required');
  }

  if (!channel.name) {
    errors.push('Channel name is required');
  } else if (channel.name.length > NOTIFICATION_LIMITS.ANDROID_CHANNEL_NAME_MAX) {
    errors.push(
      `Channel name exceeds maximum length of ${NOTIFICATION_LIMITS.ANDROID_CHANNEL_NAME_MAX}`
    );
  }

  if (
    channel.description &&
    channel.description.length > NOTIFICATION_LIMITS.ANDROID_CHANNEL_DESC_MAX
  ) {
    warnings.push(
      `Channel description exceeds recommended length of ${NOTIFICATION_LIMITS.ANDROID_CHANNEL_DESC_MAX}`
    );
  }

  if (channel.importance !== undefined) {
    const validImportanceValues = ['none', 'min', 'low', 'default', 'high', 'max'];
    if (!validImportanceValues.includes(channel.importance)) {
      errors.push('Channel importance must be one of: none, min, low, default, high, max');
    }
  }

  if (Platform.OS !== 'android') {
    warnings.push('Notification channels are only supported on Android');
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate complete notification request
 * @param content - Notification content
 * @param trigger - Notification trigger
 * @param permissions - Current permissions
 * @returns Combined validation result
 */
export function validateNotificationRequest(
  content: NotificationContent,
  trigger?: NotificationTrigger,
  permissions?: NotificationPermissionStatus
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate content
  const contentResult = validateNotificationContent(content);
  errors.push(...contentResult.errors);
  warnings.push(...contentResult.warnings);

  // Validate trigger if provided
  if (trigger) {
    const triggerResult = validateNotificationTrigger(trigger);
    errors.push(...triggerResult.errors);
    warnings.push(...triggerResult.warnings);
  }

  // Validate permissions if provided
  if (permissions) {
    const permissionResult = validatePermissions(permissions);
    errors.push(...permissionResult.errors);
    warnings.push(...permissionResult.warnings);
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Helper function to get validation message
 * @param result - Validation result
 * @returns Formatted validation message
 */
export function getValidationMessage(result: ValidationResult): string {
  if (result.valid) {
    if (result.warnings.length > 0) {
      return `Valid with warnings:\n${result.warnings.join('\n')}`;
    }
    return 'Valid';
  }

  let message = 'Validation failed:\n';
  if (result.errors.length > 0) {
    message += `Errors:\n${result.errors.map((e) => `  - ${e}`).join('\n')}`;
  }
  if (result.warnings.length > 0) {
    message += `\nWarnings:\n${result.warnings.map((w) => `  - ${w}`).join('\n')}`;
  }

  return message;
}

export default {
  validateNotificationContent,
  validateNotificationTrigger,
  validatePermissions,
  checkNotificationLimits,
  validateNotificationChannel,
  validateNotificationRequest,
  getValidationMessage,
  NOTIFICATION_LIMITS,
};
