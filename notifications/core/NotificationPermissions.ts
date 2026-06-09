/**
 * NotificationPermissions.ts
 * Permission handler for notification permissions on iOS and Android
 * Manages permission requests, status checks, and system settings
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationPermissions');

import * as Notifications from 'expo-notifications';
import { Platform, Linking, Alert } from 'react-native';
import type {
  AndroidNotificationSettings,
  IOSNotificationSettings,
  NotificationPermissionState,
  NotificationPermissionStatus,
} from '../types';

interface PermissionRequest {
  showRationale?: boolean;
  rationale?: {
    title?: string;
    message?: string;
  };
  ios?: {
    alert?: boolean;
    badge?: boolean;
    sound?: boolean;
    announcement?: boolean;
    carPlay?: boolean;
    criticalAlert?: boolean;
    providesAppNotificationSettings?: boolean;
    provisional?: boolean;
  };
}

interface PermissionSettings {
  notifications: {
    enabled: boolean;
    status: NotificationPermissionState;
  };
  ios?: {
    alert: boolean;
    badge: boolean;
    sound: boolean;
    criticalAlert: boolean;
    announcement: boolean;
    carPlay: boolean;
    provisional: boolean;
    providesAppNotificationSettings: boolean;
    showPreviews?: number | string;
    grouping?: number | string;
    lockScreen: boolean;
    notificationCenter: boolean;
  };
  android?: {
    importance?: number;
    interruptionFilter?: number;
  };
}

/**
 * NotificationPermissions - Comprehensive permission handler for notifications
 * Handles permission requests, status checks, and guides users through permission setup
 */
export class NotificationPermissions {
  private static instance: NotificationPermissions | null = null;
  private lastPermissionCheck: Date | null = null;
  private permissionCache: NotificationPermissionStatus | null = null;
  private cacheExpiryMs = 30000; // Cache for 30 seconds

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance of NotificationPermissions
   * @returns {NotificationPermissions} The singleton instance
   */
  public static getInstance(): NotificationPermissions {
    if (!NotificationPermissions.instance) {
      NotificationPermissions.instance = new NotificationPermissions();
    }
    return NotificationPermissions.instance;
  }

  /**
   * Initialize permission handler
   * @private
   */
  private async initialize(): Promise<void> {
    try {
      // Check initial permission status
      await this.getPermissionStatus();
      log.info('[NotificationPermissions] Initialized successfully');
    } catch (error) {
      log.error('[NotificationPermissions] Initialization error:', error);
    }
  }

  /**
   * Request notification permissions
   * @param {PermissionRequest} request - Optional permission request configuration
   * @returns {Promise<PermissionResponse>} The permission response
   */
  public async requestPermissions(
    request?: PermissionRequest
  ): Promise<NotificationPermissionStatus> {
    try {
      log.info('[NotificationPermissions] Requesting notification permissions');

      // Check current status first
      const currentStatus = await this.getPermissionStatus();

      if (currentStatus.granted) {
        log.info('[NotificationPermissions] Permissions already granted');
        return currentStatus;
      }

      // Configure request options
      const requestOptions: Notifications.NotificationPermissionsRequest = {};

      if (Platform.OS === 'ios' && request?.ios) {
        Object.assign(requestOptions, {
          ios: {
            allowAlert: request.ios.alert !== false,
            allowBadge: request.ios.badge !== false,
            allowSound: request.ios.sound !== false,
            allowAnnouncements: request.ios.announcement,
            allowDisplayInCarPlay: request.ios.carPlay,
            allowCriticalAlerts: request.ios.criticalAlert,
            provideAppNotificationSettings: request.ios.providesAppNotificationSettings,
            provisional: request.ios.provisional,
            allowInCarPlay: request.ios.carPlay,
          },
        });
      }

      // Request permissions
      await Notifications.requestPermissionsAsync(requestOptions);

      // Clear cache after permission change
      this.clearCache();

      // Get detailed status
      const detailedStatus = await this.getPermissionStatus(true);

      log.info('[NotificationPermissions] Permission request result:', detailedStatus.granted);

      // Handle denied permissions
      if (!detailedStatus.granted && request?.showRationale !== false) {
        this.handlePermissionDenied(detailedStatus);
      }

      return detailedStatus;
    } catch (error) {
      log.error('[NotificationPermissions] Request permissions error:', error);
      throw new Error(`Failed to request permissions: ${error}`);
    }
  }

  /**
   * Get current permission status with detailed information
   * @param {boolean} skipCache - Skip cached result
   * @returns {Promise<NotificationPermissionStatus>} Detailed permission status
   */
  public async getPermissionStatus(
    skipCache: boolean = false
  ): Promise<NotificationPermissionStatus> {
    try {
      // Check cache
      if (!skipCache && this.permissionCache && this.lastPermissionCheck) {
        const cacheAge = Date.now() - this.lastPermissionCheck.getTime();
        if (cacheAge < this.cacheExpiryMs) {
          return this.permissionCache;
        }
      }

      const permissions = await Notifications.getPermissionsAsync();

      const status: NotificationPermissionStatus = {
        granted: permissions.granted,
        canAskAgain: permissions.canAskAgain,
        expires: permissions.expires ?? 'never',
        status: this.mapPermissionStatus(permissions.status),
        ios: Platform.OS === 'ios' ? this.mapIOSSettings(permissions.ios) : undefined,
        android:
          Platform.OS === 'android' ? this.mapAndroidSettings(permissions.android) : undefined,
      };

      // Update cache
      this.permissionCache = status;
      this.lastPermissionCheck = new Date();

      return status;
    } catch (error) {
      log.error('[NotificationPermissions] Get permission status error:', error);
      throw new Error(`Failed to get permission status: ${error}`);
    }
  }

  /**
   * Check specific permission type
   * @param {string} type - Permission type to check (alert, badge, sound)
   * @returns {Promise<boolean>} Whether the permission is granted
   */
  public async checkPermissionType(type: 'alert' | 'badge' | 'sound'): Promise<boolean> {
    try {
      const status = await this.getPermissionStatus();

      if (Platform.OS === 'ios' && status.ios) {
        switch (type) {
          case 'alert':
            return this.isIOSSettingEnabled(status.ios.alert);
          case 'badge':
            return this.isIOSSettingEnabled(status.ios.badge);
          case 'sound':
            return this.isIOSSettingEnabled(status.ios.sound);
          default:
            return false;
        }
      }

      // On Android, return general permission status
      return status.granted;
    } catch (error) {
      log.error('[NotificationPermissions] Check permission type error:', error);
      return false;
    }
  }

  /**
   * Open app notification settings
   * @returns {Promise<void>}
   */
  public async openSettings(): Promise<void> {
    try {
      log.info('[NotificationPermissions] Opening notification settings');

      if (Platform.OS === 'ios') {
        await Linking.openURL('app-settings:');
      } else if (Platform.OS === 'android') {
        await Linking.openSettings();
      }
    } catch (error) {
      log.error('[NotificationPermissions] Open settings error:', error);

      // Fallback to general settings
      try {
        await Linking.openSettings();
      } catch (fallbackError) {
        Alert.alert(
          'Unable to Open Settings',
          'Please open your device settings manually and navigate to notification settings for this app.',
          [{ text: 'OK' }]
        );
      }
    }
  }

  /**
   * Show permission rationale dialog
   * @param {string} title - Dialog title
   * @param {string} message - Dialog message
   * @returns {Promise<boolean>} User's response
   */
  public async showPermissionRationale(
    title: string = 'Enable Notifications',
    message: string = 'This app needs notification permissions to send you important updates and reminders.'
  ): Promise<boolean> {
    return new Promise((resolve) => {
      Alert.alert(
        title,
        message,
        [
          {
            text: 'Cancel',
            onPress: () => resolve(false),
            style: 'cancel',
          },
          {
            text: 'Enable',
            onPress: () => resolve(true),
          },
        ],
        { cancelable: false }
      );
    });
  }

  /**
   * Check and request permissions with rationale
   * @param {PermissionRequest} request - Permission request configuration
   * @returns {Promise<PermissionResponse>} The permission response
   */
  public async checkAndRequestPermissions(
    request?: PermissionRequest
  ): Promise<NotificationPermissionStatus> {
    try {
      // Check current status
      const currentStatus = await this.getPermissionStatus();

      if (currentStatus.granted) {
        return currentStatus;
      }

      // Show rationale if needed
      if (request?.showRationale !== false && !currentStatus.granted && currentStatus.canAskAgain) {
        const shouldRequest = await this.showPermissionRationale(
          request?.rationale?.title,
          request?.rationale?.message
        );

        if (!shouldRequest) {
          return currentStatus;
        }
      }

      // Request permissions
      return await this.requestPermissions(request);
    } catch (error) {
      log.error('[NotificationPermissions] Check and request permissions error:', error);
      throw new Error(`Failed to check and request permissions: ${error}`);
    }
  }

  /**
   * Get permission settings summary
   * @returns {Promise<PermissionSettings>} Permission settings summary
   */
  public async getPermissionSettings(): Promise<PermissionSettings> {
    try {
      const status = await this.getPermissionStatus();

      const settings: PermissionSettings = {
        notifications: {
          enabled: status.granted,
          status: status.status,
        },
      };

      if (Platform.OS === 'ios' && status.ios) {
        settings.ios = {
          alert: this.isIOSSettingEnabled(status.ios.alert),
          badge: this.isIOSSettingEnabled(status.ios.badge),
          sound: this.isIOSSettingEnabled(status.ios.sound),
          criticalAlert: this.isIOSSettingEnabled(status.ios.criticalAlert),
          announcement: this.isIOSSettingEnabled(status.ios.announcement),
          carPlay: this.isIOSSettingEnabled(status.ios.carPlay),
          provisional: this.isIOSSettingEnabled(status.ios.provisional),
          providesAppNotificationSettings: this.isIOSSettingEnabled(
            status.ios.providesAppNotificationSettings
          ),
          showPreviews: status.ios.showPreviews,
          grouping: status.ios.grouping,
          lockScreen: this.isIOSSettingEnabled(status.ios.lockScreen),
          notificationCenter: this.isIOSSettingEnabled(status.ios.notificationCenter),
        };
      }

      if (Platform.OS === 'android' && status.android) {
        settings.android = {
          importance: status.android.importance,
          interruptionFilter: status.android.interruptionFilter,
        };
      }

      return settings;
    } catch (error) {
      log.error('[NotificationPermissions] Get permission settings error:', error);
      throw new Error(`Failed to get permission settings: ${error}`);
    }
  }

  /**
   * Monitor permission changes
   * @param {Function} callback - Callback when permissions change
   * @returns {Function} Unsubscribe function
   */
  public onPermissionChange(callback: (status: NotificationPermissionStatus) => void): () => void {
    // Set up interval to check permission changes
    const interval = setInterval(async () => {
      try {
        const previousStatus = this.permissionCache;
        const currentStatus = await this.getPermissionStatus(true);

        // Compare with cached status
        if (this.hasPermissionChanged(previousStatus, currentStatus)) {
          callback(currentStatus);
          this.permissionCache = currentStatus;
        }
      } catch (error) {
        log.error('[NotificationPermissions] Permission monitoring error:', error);
      }
    }, 5000); // Check every 5 seconds

    // Return unsubscribe function
    return () => clearInterval(interval);
  }

  /**
   * Handle permission denied scenario
   * @private
   */
  private handlePermissionDenied(status: NotificationPermissionStatus): void {
    const canAskAgain = status.canAskAgain;

    if (!canAskAgain) {
      // User has permanently denied, must go to settings
      Alert.alert(
        'Notification Permissions Required',
        'You have denied notification permissions. Please enable them in your device settings to receive notifications.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open Settings',
            onPress: () => this.openSettings(),
          },
        ]
      );
    } else {
      // Can still ask again
      Alert.alert(
        'Notifications Disabled',
        "You won't receive important updates and reminders. You can enable notifications anytime in the app settings.",
        [{ text: 'OK' }]
      );
    }
  }

  /**
   * Map permission status
   * @private
   */
  private mapPermissionStatus(status: Notifications.PermissionStatus): NotificationPermissionState {
    switch (status) {
      case Notifications.PermissionStatus.UNDETERMINED:
        return 'undetermined';
      case Notifications.PermissionStatus.GRANTED:
        return 'granted';
      case Notifications.PermissionStatus.DENIED:
        return 'denied';
      default:
        return 'undetermined';
    }
  }

  /**
   * Map iOS settings
   * @private
   */
  private mapIOSSettings(ios?: any): IOSNotificationSettings | undefined {
    if (!ios) return undefined;

    return {
      alert: ios.allowsAlert,
      badge: ios.allowsBadge,
      sound: ios.allowsSound,
      criticalAlert: ios.allowsCriticalAlerts,
      carPlay: ios.allowsDisplayInCarPlay,
      lockScreen: ios.allowsDisplayOnLockScreen,
      notificationCenter: ios.allowsDisplayInNotificationCenter,
      announcement: ios.allowsAnnouncements,
      showPreviews: ios.alertSetting,
      grouping: ios.notificationCenterSetting,
      providesAppNotificationSettings: ios.providesAppNotificationSettings,
      provisional: ios.provisional,
      alertStyle: ios.alertStyle,
    };
  }

  /**
   * Map Android settings
   * @private
   */
  private mapAndroidSettings(android?: any): AndroidNotificationSettings | undefined {
    if (!android) return undefined;

    return {
      importance: android.importance,
      interruptionFilter: android.interruptionFilter,
    };
  }

  private isIOSSettingEnabled(value?: boolean | number): boolean {
    return value === true || value === 2 || value === 3;
  }

  /**
   * Check if permissions have changed
   * @private
   */
  private hasPermissionChanged(
    oldStatus: NotificationPermissionStatus | null,
    newStatus: NotificationPermissionStatus
  ): boolean {
    if (!oldStatus) return true;

    return (
      oldStatus.granted !== newStatus.granted ||
      oldStatus.status !== newStatus.status ||
      JSON.stringify(oldStatus.ios) !== JSON.stringify(newStatus.ios) ||
      JSON.stringify(oldStatus.android) !== JSON.stringify(newStatus.android)
    );
  }

  /**
   * Clear permission cache
   * @private
   */
  private clearCache(): void {
    this.permissionCache = null;
    this.lastPermissionCheck = null;
  }

  /**
   * Get a user-friendly description of current permission status
   * @returns {Promise<string>} Description of permission status
   */
  public async getPermissionDescription(): Promise<string> {
    try {
      const status = await this.getPermissionStatus();

      if (status.granted) {
        const details: string[] = ['Notifications are enabled'];

        if (Platform.OS === 'ios' && status.ios) {
          const iosDetails: string[] = [];
          if (this.isIOSSettingEnabled(status.ios.alert)) iosDetails.push('Alerts');
          if (this.isIOSSettingEnabled(status.ios.badge)) iosDetails.push('Badges');
          if (this.isIOSSettingEnabled(status.ios.sound)) iosDetails.push('Sounds');

          if (iosDetails.length > 0) {
            details.push(`(${iosDetails.join(', ')})`);
          }
        }

        return details.join(' ');
      } else if (status.status === 'denied') {
        return status.canAskAgain
          ? 'Notifications are disabled. Tap to enable.'
          : 'Notifications are disabled. Please enable in Settings.';
      } else {
        return 'Notification permissions not yet requested.';
      }
    } catch (error) {
      log.error('[NotificationPermissions] Get permission description error:', error);
      return 'Unable to determine notification permission status.';
    }
  }

  /**
   * Reset permission handler
   */
  public reset(): void {
    this.clearCache();
    log.info('[NotificationPermissions] Reset completed');
  }
}

// Export singleton instance
export default NotificationPermissions.getInstance();
