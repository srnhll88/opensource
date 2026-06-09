/**
 * NotificationTemplates.ts
 * Pre-built notification templates for common notification types
 * Provides a template factory with variable substitution and customizable defaults
 */

import { NotificationContent, NotificationCategory, NotificationPriority } from '../types';

/**
 * Template variable map for dynamic content substitution
 */
export interface TemplateVariables {
  [key: string]: string | number | boolean | undefined;
}

/**
 * Notification template structure
 */
export interface NotificationTemplate {
  id: string;
  name: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  content: NotificationContent;
  variables?: string[];
  description?: string;
}

/**
 * Pre-built notification templates for common use cases
 */
export const NOTIFICATION_TEMPLATES = {
  // Reminder Templates
  REMINDER_BASIC: {
    id: 'reminder_basic',
    name: 'Basic Reminder',
    category: NotificationCategory.REMINDER,
    priority: NotificationPriority.DEFAULT,
    content: {
      title: 'Reminder',
      body: '{{message}}',
      sound: true,
      data: { type: 'reminder' },
    },
    variables: ['message'],
    description: 'Simple reminder with custom message',
  },

  REMINDER_TIMED: {
    id: 'reminder_timed',
    name: 'Timed Reminder',
    category: NotificationCategory.REMINDER,
    priority: NotificationPriority.HIGH,
    content: {
      title: '⏰ {{title}}',
      body: '{{message}} - Due in {{time}}',
      sound: true,
      vibrate: [0, 250, 250, 250],
      data: { type: 'reminder', timed: true },
    },
    variables: ['title', 'message', 'time'],
    description: 'Reminder with time urgency',
  },

  // Task Templates
  TASK_DUE: {
    id: 'task_due',
    name: 'Task Due',
    category: NotificationCategory.TASK,
    priority: NotificationPriority.HIGH,
    content: {
      title: '📋 Task Due Soon',
      body: '{{taskName}} is due {{dueTime}}',
      sound: true,
      badge: 1,
      data: { type: 'task', taskId: '{{taskId}}' },
    },
    variables: ['taskName', 'dueTime', 'taskId'],
    description: 'Notification for task due dates',
  },

  TASK_COMPLETED: {
    id: 'task_completed',
    name: 'Task Completed',
    category: NotificationCategory.TASK,
    priority: NotificationPriority.LOW,
    content: {
      title: '✅ Task Completed',
      body: 'Great job! You completed "{{taskName}}"',
      sound: false,
      data: { type: 'task_complete' },
    },
    variables: ['taskName'],
    description: 'Confirmation for completed tasks',
  },

  TASK_OVERDUE: {
    id: 'task_overdue',
    name: 'Task Overdue',
    category: NotificationCategory.TASK,
    priority: NotificationPriority.MAX,
    content: {
      title: '⚠️ Overdue Task',
      body: '{{taskName}} was due {{timeAgo}} ago',
      sound: true,
      vibrate: [0, 500, 250, 500],
      sticky: true,
      data: { type: 'task_overdue', taskId: '{{taskId}}' },
    },
    variables: ['taskName', 'timeAgo', 'taskId'],
    description: 'Alert for overdue tasks',
  },

  // Event Templates
  EVENT_REMINDER: {
    id: 'event_reminder',
    name: 'Event Reminder',
    category: NotificationCategory.EVENT,
    priority: NotificationPriority.HIGH,
    content: {
      title: '📅 Event Reminder',
      body: '{{eventName}} starts in {{timeUntil}}',
      subtitle: '{{location}}',
      sound: true,
      data: { type: 'event', eventId: '{{eventId}}' },
    },
    variables: ['eventName', 'timeUntil', 'location', 'eventId'],
    description: 'Reminder for upcoming events',
  },

  EVENT_STARTED: {
    id: 'event_started',
    name: 'Event Started',
    category: NotificationCategory.EVENT,
    priority: NotificationPriority.MAX,
    content: {
      title: '🔴 Event Started',
      body: '{{eventName}} has started!',
      subtitle: '{{location}}',
      sound: true,
      vibrate: [0, 1000],
      data: { type: 'event_started', eventId: '{{eventId}}' },
    },
    variables: ['eventName', 'location', 'eventId'],
    description: 'Alert when event has started',
  },

  // Productivity Templates
  PRODUCTIVITY_BREAK: {
    id: 'productivity_break',
    name: 'Break Reminder',
    category: NotificationCategory.PRODUCTIVITY,
    priority: NotificationPriority.DEFAULT,
    content: {
      title: '☕ Break Time',
      body: "You've been working for {{duration}}. Time for a break!",
      sound: true,
      data: { type: 'break_reminder' },
    },
    variables: ['duration'],
    description: 'Reminder to take breaks',
  },

  PRODUCTIVITY_FOCUS: {
    id: 'productivity_focus',
    name: 'Focus Session',
    category: NotificationCategory.PRODUCTIVITY,
    priority: NotificationPriority.HIGH,
    content: {
      title: '🎯 Focus Session Starting',
      body: '{{sessionName}} for {{duration}}',
      subtitle: 'All notifications will be silenced',
      sound: true,
      data: { type: 'focus_session', sessionId: '{{sessionId}}' },
    },
    variables: ['sessionName', 'duration', 'sessionId'],
    description: 'Start of focus session',
  },

  // Message Templates
  MESSAGE_RECEIVED: {
    id: 'message_received',
    name: 'Message Received',
    category: NotificationCategory.MESSAGE,
    priority: NotificationPriority.HIGH,
    content: {
      title: '💬 {{sender}}',
      body: '{{message}}',
      sound: true,
      badge: 1,
      data: { type: 'message', messageId: '{{messageId}}', sender: '{{sender}}' },
    },
    variables: ['sender', 'message', 'messageId'],
    description: 'Incoming message notification',
  },

  // System Templates
  SYSTEM_UPDATE: {
    id: 'system_update',
    name: 'System Update',
    category: NotificationCategory.SYSTEM,
    priority: NotificationPriority.LOW,
    content: {
      title: '🔄 Update Available',
      body: '{{appName}} version {{version}} is available',
      subtitle: 'Tap to update',
      sound: false,
      data: { type: 'system_update', version: '{{version}}' },
    },
    variables: ['appName', 'version'],
    description: 'System update notification',
  },

  SYSTEM_BACKUP: {
    id: 'system_backup',
    name: 'Backup Complete',
    category: NotificationCategory.SYSTEM,
    priority: NotificationPriority.MIN,
    content: {
      title: '✅ Backup Complete',
      body: 'Your data was backed up successfully',
      sound: false,
      data: { type: 'system_backup' },
    },
    variables: [],
    description: 'Backup completion notification',
  },
} satisfies Record<string, NotificationTemplate>;

type NotificationTemplateId = keyof typeof NOTIFICATION_TEMPLATES;

function getTemplateById(templateId: string): NotificationTemplate | undefined {
  if (Object.prototype.hasOwnProperty.call(NOTIFICATION_TEMPLATES, templateId)) {
    return NOTIFICATION_TEMPLATES[templateId as NotificationTemplateId];
  }

  return undefined;
}

/**
 * Template factory class for creating notifications from templates
 */
export class TemplateFactory {
  /**
   * Create a notification from a template with variable substitution
   * @param templateId - The template identifier
   * @param variables - Variables to substitute in the template
   * @param overrides - Optional overrides for template content
   * @returns The notification content with substituted variables
   */
  public static createFromTemplate(
    templateId: string,
    variables?: TemplateVariables,
    overrides?: Partial<NotificationContent>
  ): NotificationContent {
    const template = getTemplateById(templateId);

    if (!template) {
      throw new Error(`Template not found: ${templateId}`);
    }

    // Deep clone the template content
    let content: NotificationContent = JSON.parse(JSON.stringify(template.content));

    // Apply variable substitution
    if (variables) {
      content = this.substituteVariables(content, variables);
    }

    // Apply overrides
    if (overrides) {
      content = { ...content, ...overrides };
    }

    // Add category if not overridden
    if (!content.data?.category) {
      content.data = {
        ...content.data,
        category: template.category,
      };
    }

    return content;
  }

  /**
   * Substitute variables in the notification content
   * @param content - The notification content
   * @param variables - Variables to substitute
   * @returns Content with substituted variables
   */
  private static substituteVariables(
    content: NotificationContent,
    variables: TemplateVariables
  ): NotificationContent {
    return {
      ...content,
      title:
        typeof content.title === 'string'
          ? this.replaceVariables(content.title, variables)
          : content.title,
      body:
        typeof content.body === 'string'
          ? this.replaceVariables(content.body, variables)
          : content.body,
      subtitle:
        typeof content.subtitle === 'string'
          ? this.replaceVariables(content.subtitle, variables)
          : content.subtitle,
      data: content.data
        ? (this.substituteInObject(content.data, variables) as Record<string, any>)
        : content.data,
    };
  }

  /**
   * Replace variables in a string using {{variable}} syntax
   * @param str - The string with variables
   * @param variables - Variables to substitute
   * @returns String with substituted variables
   */
  private static replaceVariables(str: string, variables: TemplateVariables): string {
    return str.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return variables[key]?.toString() || match;
    });
  }

  /**
   * Recursively substitute variables in an object
   * @param obj - The object containing variables
   * @param variables - Variables to substitute
   * @returns Object with substituted variables
   */
  private static substituteInObject(obj: unknown, variables: TemplateVariables): unknown {
    if (typeof obj === 'string') {
      return this.replaceVariables(obj, variables);
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.substituteInObject(item, variables));
    }

    if (typeof obj === 'object' && obj !== null) {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.substituteInObject(value, variables);
      }
      return result;
    }

    return obj;
  }

  /**
   * Get all templates for a specific category
   * @param category - The notification category
   * @returns Array of templates for the category
   */
  public static getTemplatesByCategory(category: NotificationCategory): NotificationTemplate[] {
    return Object.values(NOTIFICATION_TEMPLATES).filter(
      (template) => template.category === category
    );
  }

  /**
   * Get template by ID
   * @param templateId - The template identifier
   * @returns The notification template or undefined
   */
  public static getTemplate(templateId: string): NotificationTemplate | undefined {
    return getTemplateById(templateId);
  }

  /**
   * Get all available template IDs
   * @returns Array of template identifiers
   */
  public static getTemplateIds(): string[] {
    return Object.keys(NOTIFICATION_TEMPLATES);
  }

  /**
   * Validate variables for a template
   * @param templateId - The template identifier
   * @param variables - Variables to validate
   * @returns Validation result with missing variables
   */
  public static validateTemplateVariables(
    templateId: string,
    variables: TemplateVariables
  ): { valid: boolean; missing: string[] } {
    const template = getTemplateById(templateId);

    if (!template) {
      return { valid: false, missing: [] };
    }

    const required = template.variables || [];
    const missing = required.filter((variableName: string) => {
      if (!(variableName in variables)) {
        return true;
      }

      const value = variables[variableName];
      if (value === null || value === undefined) {
        return true;
      }

      if (typeof value === 'string') {
        return value.trim().length === 0;
      }

      return false;
    });

    return {
      valid: missing.length === 0,
      missing,
    };
  }
}

/**
 * Create custom notification templates
 * @param templates - Custom templates to add
 */
export function addCustomTemplates(templates: Record<string, NotificationTemplate>): void {
  Object.assign(NOTIFICATION_TEMPLATES as Record<string, NotificationTemplate>, templates);
}

/**
 * Get notification content for quick use
 */
export const QuickNotifications = {
  /**
   * Create a simple reminder
   */
  reminder: (message: string): NotificationContent =>
    TemplateFactory.createFromTemplate('REMINDER_BASIC', { message }),

  /**
   * Create a task due notification
   */
  taskDue: (taskName: string, dueTime: string, taskId?: string): NotificationContent =>
    TemplateFactory.createFromTemplate('TASK_DUE', {
      taskName,
      dueTime,
      taskId: taskId || 'unknown',
    }),

  /**
   * Create an event reminder
   */
  eventReminder: (
    eventName: string,
    timeUntil: string,
    location?: string,
    eventId?: string
  ): NotificationContent =>
    TemplateFactory.createFromTemplate('EVENT_REMINDER', {
      eventName,
      timeUntil,
      location: location || '',
      eventId: eventId || 'unknown',
    }),
};

export default TemplateFactory;
