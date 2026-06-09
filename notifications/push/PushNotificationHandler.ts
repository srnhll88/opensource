/**
 * PushNotificationHandler.ts
 * Handles incoming push notifications
 * Manages foreground/background behavior and deep linking
 */

import { logger } from '../../shared/logger';

const log = logger.child('PushNotificationHandler');

import * as Notifications from 'expo-notifications';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { NotificationAnalytics } from '../core/NotificationAnalytics';
import { DeepLinkService } from '../services/DeepLinkService';
import { SnoozeService } from '../services/SnoozeService';
import { NotificationCategory, NotificationPriority } from '../types';
/**
 * Push notification payload
 */
export interface PushNotificationPayload {
  title?: string;
  body?: string;
  data?: {
    screen?: string;
    params?: Record<string, any>;
    action?: string;
    deepLink?: string;
    image?: string;
    category?: string;
    priority?: string;
    [key: string]: any;
  };
}

/**
 * Notification action result
 */
export interface NotificationActionResult {
  actionId: string;
  notificationId: string;
  userText?: string;
  data?: Record<string, any>;
}

/**
 * Handler configuration
 */
export interface PushHandlerConfig {
  onNotificationReceived?: (notification: Notifications.Notification) => void;
  onNotificationResponse?: (response: Notifications.NotificationResponse) => void;
  onDeepLink?: (screen: string, params?: Record<string, any>) => void;
  onAction?: (action: NotificationActionResult) => void;
  showInForeground?: boolean;
  defaultBehavior?: Notifications.NotificationBehavior;
}

/**
 * PushNotificationHandler - Manages incoming push notifications
 */
export class PushNotificationHandler {
  private static instance: PushNotificationHandler | null = null;
  private config: PushHandlerConfig = {};
  private receivedSubscription: Notifications.Subscription | null = null;
  private responseSubscription: Notifications.Subscription | null = null;
  private appState: AppStateStatus = AppState.currentState;
  private isInitialized: boolean = false;
  private pendingNotification: Notifications.NotificationResponse | null = null;
  private navigationRef: any = null;
  private deepLinkService = DeepLinkService.getInstance();

  constructor() {
    this.setupAppStateListener();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): PushNotificationHandler {
    if (!PushNotificationHandler.instance) {
      PushNotificationHandler.instance = new PushNotificationHandler();
    }
    return PushNotificationHandler.instance;
  }

  /**
   * Initialize the handler with configuration
   */
  public initialize(config: PushHandlerConfig = {}): void {
    if (this.isInitialized) {
      log.warn('[PushNotificationHandler] Already initialized');
      return;
    }

    this.config = config;

    // Configure notification behavior
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const shouldShow = this.shouldShowNotification(notification);

        // Call custom handler if provided
        if (config.onNotificationReceived) {
          config.onNotificationReceived(notification);
        }

        return {
          shouldShowAlert: shouldShow,
          shouldShowBanner: shouldShow,
          shouldShowList: shouldShow,
          shouldPlaySound: shouldShow,
          shouldSetBadge: true,
          ...(config.defaultBehavior || {}),
        };
      },
    });

    // Subscribe to notification received
    this.receivedSubscription = Notifications.addNotificationReceivedListener(
      this.handleNotificationReceived.bind(this)
    );

    // Subscribe to notification response (user interaction)
    this.responseSubscription = Notifications.addNotificationResponseReceivedListener(
      this.handleNotificationResponse.bind(this)
    );

    // Check for notification that launched the app
    this.checkInitialNotification();

    this.isInitialized = true;
    log.info('[PushNotificationHandler] Initialized');
  }

  /**
   * Set navigation reference for deep linking
   */
  public setNavigationRef(ref: any): void {
    this.navigationRef = ref;
    this.deepLinkService.setNavigationRef(ref);

    // Process pending notification if exists
    if (this.pendingNotification) {
      this.processDeepLink(this.pendingNotification);
      this.pendingNotification = null;
    }
  }

  /**
   * Handle notification received (app in foreground)
   */
  private handleNotificationReceived(notification: Notifications.Notification): void {
    log.info('[PushNotificationHandler] Notification received:', notification.request.identifier);

    const payload = this.extractPayload(notification);

    // Track analytics
    this.trackNotificationReceived(notification.request.identifier, payload);

    // Callback
    if (this.config.onNotificationReceived) {
      this.config.onNotificationReceived(notification);
    }
  }

  /**
   * Handle notification response (user tapped notification)
   */
  private handleNotificationResponse(response: Notifications.NotificationResponse): void {
    log.info(
      '[PushNotificationHandler] Notification response:',
      response.notification.request.identifier
    );

    const payload = this.extractPayload(response.notification);

    // Track analytics
    this.trackNotificationOpened(response.notification.request.identifier, payload);

    // Handle action buttons
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      this.handleActionButton(response);
      return;
    }

    // Handle deep link
    if (payload.data?.screen || payload.data?.deepLink) {
      if (this.navigationRef) {
        this.processDeepLink(response);
      } else {
        // Store for later processing
        this.pendingNotification = response;
      }
    }

    // Callback
    if (this.config.onNotificationResponse) {
      this.config.onNotificationResponse(response);
    }
  }

  /**
   * Process deep link navigation
   */
  private processDeepLink(response: Notifications.NotificationResponse): void {
    const payload = this.extractPayload(response.notification);
    const navigationResult = this.deepLinkService.navigateFromNotification(payload.data || {});

    if (!navigationResult.success) {
      log.error('[PushNotificationHandler] Deep link navigation error:', navigationResult.error);
      return;
    }

    if (navigationResult.route && this.config.onDeepLink) {
      this.config.onDeepLink(
        navigationResult.route.screen,
        navigationResult.route.params || navigationResult.route.nested?.params
      );
    }
  }

  /**
   * Handle deep link URL
   */
  private handleDeepLinkUrl(url: string): void {
    const route = this.deepLinkService.parseDeepLinkUrl(url);
    if (route) {
      this.deepLinkService.navigate(route);
    }
  }

  /**
   * Handle action button press
   */
  private handleActionButton(response: Notifications.NotificationResponse): void {
    const actionId = response.actionIdentifier;
    const notificationId = response.notification.request.identifier;
    const payload = this.extractPayload(response.notification);

    // Get user text input if available (iOS)
    let userText: string | undefined;
    if ('userText' in response) {
      userText = (response as any).userText;
    }

    const actionResult: NotificationActionResult = {
      actionId,
      notificationId,
      userText,
      data: payload.data,
    };

    log.info('[PushNotificationHandler] Action button pressed:', actionId);

    // Handle specific actions
    switch (actionId) {
      case 'MARK_COMPLETE':
      case 'COMPLETE':
        this.handleCompleteAction(actionResult);
        break;
      case 'SNOOZE':
        this.handleSnoozeAction(actionResult);
        break;
      case 'DISMISS':
        this.handleDismissAction(actionResult);
        break;
      case 'REPLY':
        this.handleReplyAction(actionResult);
        break;
      default:
        // Custom action
        if (this.config.onAction) {
          this.config.onAction(actionResult);
        }
    }
  }

  /**
   * Handle complete action
   */
  private handleCompleteAction(action: NotificationActionResult): void {
    log.info('[PushNotificationHandler] Complete action:', action.data);

    // Track the completion interaction
    const analytics = NotificationAnalytics.getInstance();
    analytics.trackNotificationInteracted(action.notificationId, 'complete');

    // Navigate to relevant screen if data available
    if (action.data?.screen && this.navigationRef) {
      try {
        this.navigationRef.navigate(action.data.screen, {
          id: action.data.entityId || action.data.taskId || action.data.habitId,
          action: 'complete',
        });
      } catch (error) {
        log.error('[PushNotificationHandler] Complete navigation error:', error);
      }
    }

    // Callback for custom handling
    if (this.config.onAction) {
      this.config.onAction(action);
    }
  }

  /**
   * Handle snooze action
   */
  private async handleSnoozeAction(action: NotificationActionResult): Promise<void> {
    log.info('[PushNotificationHandler] Snooze action:', action.data);

    try {
      const snoozeService = SnoozeService.getInstance();
      await snoozeService.snoozeNotification(
        action.notificationId,
        {
          title: action.data?.title || 'Snoozed Notification',
          body: action.data?.body || 'Reminder',
          sound: true,
          data: action.data,
        },
        15 // Default 15-minute snooze from action button
      );

      // Track snooze interaction
      const analytics = NotificationAnalytics.getInstance();
      analytics.trackNotificationInteracted(action.notificationId, 'snooze');

      log.info('[PushNotificationHandler] Notification snoozed for 15 minutes');
    } catch (error) {
      log.error('[PushNotificationHandler] Snooze error:', error);
    }
  }

  /**
   * Handle dismiss action
   */
  private handleDismissAction(action: NotificationActionResult): void {
    log.info('[PushNotificationHandler] Dismiss action:', action.data);

    // Track dismissal
    const analytics = NotificationAnalytics.getInstance();
    analytics.trackNotificationDismissed(action.notificationId);
  }

  /**
   * Handle reply action (with text input)
   */
  private handleReplyAction(action: NotificationActionResult): void {
    log.info('[PushNotificationHandler] Reply action', {
      userText: action.userText,
      data: action.data,
    });

    // Track reply interaction
    const analytics = NotificationAnalytics.getInstance();
    analytics.trackNotificationInteracted(action.notificationId, 'reply');

    // Forward to custom handler for actual reply processing
    if (this.config.onAction) {
      this.config.onAction(action);
    }
  }

  /**
   * Check for notification that launched the app
   */
  private async checkInitialNotification(): Promise<void> {
    try {
      const response = await Notifications.getLastNotificationResponseAsync();
      if (response) {
        log.info('[PushNotificationHandler] App launched from notification');
        this.handleNotificationResponse(response);
      }
    } catch (error) {
      log.error('[PushNotificationHandler] Check initial notification error:', error);
    }
  }

  /**
   * Setup app state listener
   */
  private setupAppStateListener(): void {
    AppState.addEventListener('change', (nextAppState) => {
      this.appState = nextAppState;
    });
  }

  /**
   * Determine if notification should be shown
   */
  private shouldShowNotification(notification: Notifications.Notification): boolean {
    // Always show if configured
    if (this.config.showInForeground === true) {
      return true;
    }

    // Check if app is in background
    if (this.appState !== 'active') {
      return true;
    }

    // Check notification data for foreground display flag
    const data = notification.request.content.data;
    if (data?._displayInForeground === true) {
      return true;
    }

    // Default: show in foreground
    return this.config.showInForeground !== false;
  }

  /**
   * Extract payload from notification
   */
  private extractPayload(notification: Notifications.Notification): PushNotificationPayload {
    const content = notification.request.content;
    return {
      title: content.title || undefined,
      body: content.body || undefined,
      data: content.data as PushNotificationPayload['data'],
    };
  }

  /**
   * Track notification received (analytics)
   */
  private trackNotificationReceived(
    notificationId: string,
    payload: PushNotificationPayload
  ): void {
    try {
      const analytics = NotificationAnalytics.getInstance();
      const category =
        (payload.data?.category as NotificationCategory) || NotificationCategory.SYSTEM;
      const priority = this.mapPriorityString(payload.data?.priority);
      analytics.trackNotificationSent(notificationId, category, priority);
      analytics.trackNotificationDelivered(notificationId);
    } catch (error) {
      log.error('[PushNotificationHandler] Track received error:', error);
    }
  }

  /**
   * Track notification opened (analytics)
   */
  private trackNotificationOpened(notificationId: string, payload: PushNotificationPayload): void {
    try {
      const analytics = NotificationAnalytics.getInstance();
      analytics.trackNotificationInteracted(notificationId, 'tap');
    } catch (error) {
      log.error('[PushNotificationHandler] Track opened error:', error);
    }
  }

  /**
   * Map priority string to enum value
   */
  private mapPriorityString(priority?: string): NotificationPriority {
    switch (priority?.toLowerCase()) {
      case 'max':
        return NotificationPriority.MAX;
      case 'high':
        return NotificationPriority.HIGH;
      case 'low':
        return NotificationPriority.LOW;
      case 'min':
        return NotificationPriority.MIN;
      default:
        return NotificationPriority.DEFAULT;
    }
  }

  /**
   * Cleanup subscriptions
   */
  public cleanup(): void {
    if (this.receivedSubscription) {
      this.receivedSubscription.remove();
      this.receivedSubscription = null;
    }
    if (this.responseSubscription) {
      this.responseSubscription.remove();
      this.responseSubscription = null;
    }
    this.isInitialized = false;
    log.info('[PushNotificationHandler] Cleaned up');
  }

  /**
   * Get handler status
   */
  public getStatus(): {
    isInitialized: boolean;
    hasNavigationRef: boolean;
    hasPendingNotification: boolean;
    appState: string;
  } {
    return {
      isInitialized: this.isInitialized,
      hasNavigationRef: !!this.navigationRef,
      hasPendingNotification: !!this.pendingNotification,
      appState: this.appState,
    };
  }
}

export default PushNotificationHandler.getInstance();
