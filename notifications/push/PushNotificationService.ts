/**
 * PushNotificationService.ts
 * Service for sending push notifications via Expo Push API
 * Can be used client-side for testing or server-side via Supabase Edge Functions
 */

import { logger } from '../../shared/logger';

const log = logger.child('PushNotificationService');

import { NotificationPriority, NotificationCategory } from '../types';

/**
 * Expo Push Message format
 */
export interface ExpoPushMessage {
  to: string | string[];
  title?: string;
  subtitle?: string;
  body?: string;
  data?: Record<string, any>;
  sound?: 'default' | null | { critical?: boolean; name?: string; volume?: number };
  ttl?: number;
  expiration?: number;
  priority?: 'default' | 'normal' | 'high';
  badge?: number;
  channelId?: string;
  categoryId?: string;
  mutableContent?: boolean;
  // Rich content
  richContent?: {
    image?: string;
    video?: string;
    actions?: PushAction[];
  };
}

/**
 * Push notification action button
 */
export interface PushAction {
  id: string;
  title: string;
  destructive?: boolean;
  authenticationRequired?: boolean;
  textInput?: {
    placeholder?: string;
    buttonTitle?: string;
  };
}

/**
 * Push ticket from Expo
 */
export interface ExpoPushTicket {
  id?: string;
  status: 'ok' | 'error';
  message?: string;
  details?: {
    error?: 'DeviceNotRegistered' | 'MessageTooBig' | 'MessageRateExceeded' | 'InvalidCredentials';
  };
}

/**
 * Push receipt from Expo
 */
export interface ExpoPushReceipt {
  status: 'ok' | 'error';
  message?: string;
  details?: {
    error?: string;
  };
}

/**
 * Send push result
 */
export interface SendPushResult {
  success: boolean;
  ticketId?: string;
  error?: string;
  failedTokens?: string[];
}

/**
 * Batch send result
 */
export interface BatchSendResult {
  totalSent: number;
  totalFailed: number;
  tickets: ExpoPushTicket[];
  failedTokens: string[];
}

/**
 * PushNotificationService - Handles sending push notifications
 */
export class PushNotificationService {
  private static instance: PushNotificationService | null = null;
  private readonly EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
  private readonly EXPO_RECEIPTS_URL = 'https://exp.host/--/api/v2/push/getReceipts';
  private pendingTickets: Map<string, { token: string; timestamp: number }> = new Map();

  constructor() {
    // Start receipt checker
    this.startReceiptChecker();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): PushNotificationService {
    if (!PushNotificationService.instance) {
      PushNotificationService.instance = new PushNotificationService();
    }
    return PushNotificationService.instance;
  }

  /**
   * Send a single push notification
   */
  public async sendPush(
    token: string,
    title: string,
    body: string,
    options?: Partial<ExpoPushMessage>
  ): Promise<SendPushResult> {
    try {
      const message: ExpoPushMessage = {
        to: token,
        title,
        body,
        sound: options?.sound ?? 'default',
        priority: options?.priority ?? 'high',
        data: options?.data,
        badge: options?.badge,
        channelId: options?.channelId ?? 'default',
        categoryId: options?.categoryId,
        ttl: options?.ttl,
        mutableContent: options?.mutableContent,
      };

      const result = await this.sendToExpo([message]);

      if (result.tickets.length > 0) {
        const ticket = result.tickets[0];
        if (ticket && ticket.status === 'ok' && ticket.id) {
          this.pendingTickets.set(ticket.id, { token, timestamp: Date.now() });
          return { success: true, ticketId: ticket.id };
        } else if (ticket) {
          return {
            success: false,
            error: ticket.message || 'Failed to send push notification',
          };
        }
      }

      return { success: false, error: 'No ticket received' };
    } catch (error: any) {
      log.error('[PushNotificationService] Send error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send push to multiple tokens
   */
  public async sendPushToMultiple(
    tokens: string[],
    title: string,
    body: string,
    options?: Partial<ExpoPushMessage>
  ): Promise<BatchSendResult> {
    try {
      // Filter valid Expo push tokens
      const validTokens = tokens.filter((token) => this.isValidExpoPushToken(token));

      if (validTokens.length === 0) {
        return {
          totalSent: 0,
          totalFailed: tokens.length,
          tickets: [],
          failedTokens: tokens,
        };
      }

      // Create messages for each token
      const messages: ExpoPushMessage[] = validTokens.map((token) => ({
        to: token,
        title,
        body,
        sound: options?.sound ?? 'default',
        priority: options?.priority ?? 'high',
        data: options?.data,
        badge: options?.badge,
        channelId: options?.channelId ?? 'default',
        categoryId: options?.categoryId,
        ttl: options?.ttl,
      }));

      // Send in batches of 100
      const results = await this.sendInBatches(messages);

      // Track tickets
      results.tickets.forEach((ticket, index) => {
        if (ticket.status === 'ok' && ticket.id) {
          const ticketToken = validTokens[index];
          if (!ticketToken) {
            return;
          }
          this.pendingTickets.set(ticket.id, {
            token: ticketToken,
            timestamp: Date.now(),
          });
        }
      });

      return results;
    } catch (error: any) {
      log.error('[PushNotificationService] Batch send error:', error);
      return {
        totalSent: 0,
        totalFailed: tokens.length,
        tickets: [],
        failedTokens: tokens,
      };
    }
  }

  /**
   * Send push notification with rich content (image)
   */
  public async sendRichPush(
    token: string,
    title: string,
    body: string,
    imageUrl: string,
    options?: Partial<ExpoPushMessage>
  ): Promise<SendPushResult> {
    return this.sendPush(token, title, body, {
      ...options,
      mutableContent: true,
      data: {
        ...options?.data,
        image: imageUrl,
      },
    });
  }

  /**
   * Send silent/background push
   */
  public async sendSilentPush(token: string, data: Record<string, any>): Promise<SendPushResult> {
    return this.sendPush(token, '', '', {
      data: {
        ...data,
        _contentAvailable: true,
      },
      sound: null,
      priority: 'normal',
    });
  }

  /**
   * Send high priority push (time-sensitive)
   */
  public async sendUrgentPush(
    token: string,
    title: string,
    body: string,
    options?: Partial<ExpoPushMessage>
  ): Promise<SendPushResult> {
    return this.sendPush(token, title, body, {
      ...options,
      priority: 'high',
      sound: { critical: true, name: 'default', volume: 1.0 },
      channelId: 'high-priority',
      data: {
        ...options?.data,
        _displayInForeground: true,
        _timeSensitive: true,
      },
    });
  }

  /**
   * Create notification from template
   */
  public createFromTemplate(
    templateId: string,
    variables: Record<string, string>,
    data?: Record<string, any>
  ): Partial<ExpoPushMessage> {
    // Template mapping (simplified - extend as needed)
    const templates: Record<string, { title: string; body: string }> = {
      REMINDER: {
        title: '${reminderTitle}',
        body: '${reminderMessage}',
      },
      TASK_DUE: {
        title: 'Task Due: ${taskName}',
        body: 'Your task "${taskName}" is due ${dueTime}',
      },
      GOAL_PROGRESS: {
        title: 'Goal Update',
        body: 'You\'ve made ${progress}% progress on "${goalName}"!',
      },
      HABIT_REMINDER: {
        title: 'Habit Reminder',
        body: 'Time for "${habitName}" - Keep your ${streak}-day streak going!',
      },
      SYNC_COMPLETE: {
        title: 'Sync Complete',
        body: 'Your data has been synced successfully',
      },
    };

    const template = templates[templateId];
    if (!template) {
      return { title: 'Notification', body: 'You have a new notification' };
    }

    // Replace variables
    let title = template.title;
    let body = template.body;

    Object.entries(variables).forEach(([key, value]) => {
      title = title.replace(`\${${key}}`, value);
      body = body.replace(`\${${key}}`, value);
    });

    return { title, body, data };
  }

  /**
   * Send to Expo Push API
   */
  private async sendToExpo(messages: ExpoPushMessage[]): Promise<BatchSendResult> {
    try {
      const response = await fetch(this.EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      const result = await response.json();
      const tickets: ExpoPushTicket[] = result.data || [];

      // Count successes and failures
      const failedTokens: string[] = [];
      let totalSent = 0;
      let totalFailed = 0;

      tickets.forEach((ticket, index) => {
        if (ticket.status === 'ok') {
          totalSent++;
        } else {
          totalFailed++;
          const msg = messages[index];
          if (msg && typeof msg.to === 'string') {
            failedTokens.push(msg.to);
          }
        }
      });

      return { totalSent, totalFailed, tickets, failedTokens };
    } catch (error: any) {
      log.error('[PushNotificationService] Expo API error:', error);
      throw error;
    }
  }

  /**
   * Send messages in batches
   */
  private async sendInBatches(
    messages: ExpoPushMessage[],
    batchSize: number = 100
  ): Promise<BatchSendResult> {
    const results: BatchSendResult = {
      totalSent: 0,
      totalFailed: 0,
      tickets: [],
      failedTokens: [],
    };

    for (let i = 0; i < messages.length; i += batchSize) {
      const batch = messages.slice(i, i + batchSize);
      const batchResult = await this.sendToExpo(batch);

      results.totalSent += batchResult.totalSent;
      results.totalFailed += batchResult.totalFailed;
      results.tickets.push(...batchResult.tickets);
      results.failedTokens.push(...batchResult.failedTokens);

      // Small delay between batches to avoid rate limiting
      if (i + batchSize < messages.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    return results;
  }

  /**
   * Check receipts for sent notifications
   */
  public async checkReceipts(ticketIds: string[]): Promise<Map<string, ExpoPushReceipt>> {
    try {
      const response = await fetch(this.EXPO_RECEIPTS_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ids: ticketIds }),
      });

      const result = await response.json();
      return new Map(Object.entries(result.data || {}));
    } catch (error) {
      log.error('[PushNotificationService] Check receipts error:', error);
      return new Map();
    }
  }

  /**
   * Start periodic receipt checker
   */
  private startReceiptChecker(): void {
    setInterval(async () => {
      if (this.pendingTickets.size === 0) return;

      // Get tickets older than 15 seconds
      const now = Date.now();
      const ticketsToCheck: string[] = [];

      this.pendingTickets.forEach((value, ticketId) => {
        if (now - value.timestamp > 15000) {
          ticketsToCheck.push(ticketId);
        }
      });

      if (ticketsToCheck.length === 0) return;

      // Check receipts
      const receipts = await this.checkReceipts(ticketsToCheck);

      // Process receipts
      receipts.forEach((receipt, ticketId) => {
        if (receipt.status === 'error') {
          log.warn('[PushNotificationService] Push delivery failed:', receipt.details?.error);

          // Handle specific errors
          if (receipt.details?.error === 'DeviceNotRegistered') {
            // Token is invalid - should remove from database
            log.warn('[PushNotificationService] Device not registered');
          }
        }

        // Remove from pending
        this.pendingTickets.delete(ticketId);
      });
    }, 30000); // Check every 30 seconds
  }

  /**
   * Validate Expo push token format
   */
  private isValidExpoPushToken(token: string): boolean {
    return /^ExponentPushToken\[.+\]$/.test(token) || /^ExpoPushToken\[.+\]$/.test(token);
  }

  /**
   * Get push statistics
   */
  public getStats(): {
    pendingReceipts: number;
  } {
    return {
      pendingReceipts: this.pendingTickets.size,
    };
  }
}

export default PushNotificationService.getInstance();
