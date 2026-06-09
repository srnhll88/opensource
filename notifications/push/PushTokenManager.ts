// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * PushTokenManager.ts
 * Manages Expo Push Notification tokens
 * Handles token registration, refresh, and storage in Supabase
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { nowUTC } from '../../localization';

/**
 * Push token data structure
 */
export interface PushTokenData {
  token: string;
  platform: 'ios' | 'android' | 'web';
  deviceId: string;
  deviceName: string;
  appVersion: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

/**
 * Token registration result
 */
export interface TokenRegistrationResult {
  success: boolean;
  token?: string;
  error?: string;
  isNewToken?: boolean;
}

/**
 * Pending registration for offline queue
 */
interface PendingRegistration {
  token: string;
  timestamp: number;
  attempts: number;
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  PUSH_TOKEN: '@push:token',
  DEVICE_ID: '@push:device_id',
  TOKEN_REGISTERED: '@push:registered',
  LAST_TOKEN_REFRESH: '@push:last_refresh',
  PENDING_REGISTRATION: '@push:pending_registration',
};

const MAX_RETRY_ATTEMPTS = 5;
const RETRY_BASE_DELAY_MS = 2000;

/**
 * PushTokenManager - Manages Expo Push tokens and Supabase storage
 */
export class PushTokenManager {
  private static instance: PushTokenManager | null = null;
  private currentToken: string | null = null;
  private deviceId: string | null = null;
  private isInitialized: boolean = false;
  private supabaseClient: any = null;
  private userId: string | null = null;
  private pendingRegistration: PendingRegistration | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): PushTokenManager {
    if (!PushTokenManager.instance) {
      PushTokenManager.instance = new PushTokenManager();
    }
    return PushTokenManager.instance;
  }

  private async getSensitiveItem(key: string): Promise<string | null> {
    try {
      const secureValue = await SecureStore.getItemAsync(key);
      if (secureValue !== null) {
        return secureValue;
      }
    } catch {}

    const legacyValue = await AsyncStorage.getItem(key);
    if (legacyValue !== null) {
      try {
        await SecureStore.setItemAsync(key, legacyValue);
      } catch {}
      await AsyncStorage.removeItem(key);
    }
    return legacyValue;
  }

  private async setSensitiveItem(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      await AsyncStorage.setItem(key, value);
      return;
    }
    await AsyncStorage.removeItem(key);
  }

  private async removeSensitiveItems(keys: string[]): Promise<void> {
    for (const key of keys) {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch {}
      await AsyncStorage.removeItem(key);
    }
  }

  /**
   * Initialize the token manager
   */
  private async initialize(): Promise<void> {
    try {
      // Load cached token
      const cachedToken = await this.getSensitiveItem(STORAGE_KEYS.PUSH_TOKEN);
      if (cachedToken) {
        this.currentToken = cachedToken;
      }

      // Load or generate device ID
      let deviceId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
      if (!deviceId) {
        deviceId = this.generateDeviceId();
        await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
      }
      this.deviceId = deviceId;

      // Load pending registration from offline queue
      const pendingJson = await this.getSensitiveItem(STORAGE_KEYS.PENDING_REGISTRATION);
      if (pendingJson) {
        this.pendingRegistration = JSON.parse(pendingJson);
      }

      this.isInitialized = true;
    } catch {}
  }

  /**
   * Set Supabase client for token storage
   */
  public setSupabaseClient(client: any, userId: string): void {
    this.supabaseClient = client;
    this.userId = userId;

    // Retry any pending registration now that we have connectivity
    if (this.pendingRegistration) {
      this.retryPendingRegistration();
    }
  }

  /**
   * Register for push notifications and get token
   */
  public async registerForPushNotifications(): Promise<TokenRegistrationResult> {
    try {
      // Check if device supports push notifications
      if (!Device.isDevice) {
        return {
          success: false,
          error: 'Push notifications only work on physical devices',
        };
      }

      // Check/request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        return {
          success: false,
          error: 'Push notification permission not granted',
        };
      }

      // Get Expo push token
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: process.env.EXPO_PROJECT_ID || undefined,
      });

      const token = tokenData.data;
      const isNewToken = token !== this.currentToken;

      // Cache token locally
      this.currentToken = token;
      await this.setSensitiveItem(STORAGE_KEYS.PUSH_TOKEN, token);
      await this.setSensitiveItem(STORAGE_KEYS.LAST_TOKEN_REFRESH, nowUTC());

      // Register token with Supabase if client is configured
      if (this.supabaseClient && this.userId) {
        await this.saveTokenToSupabase(token);
      }

      // Configure Android channel
      if (Platform.OS === 'android') {
        await this.configureAndroidChannel();
      }

      return {
        success: true,
        token,
        isNewToken,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to register for push notifications',
      };
    }
  }

  /**
   * Save token to Supabase database
   */
  private async saveTokenToSupabase(token: string): Promise<void> {
    if (!this.supabaseClient || !this.userId) {
      // Queue for later when client is configured
      await this.queuePendingRegistration(token);
      return;
    }

    try {
      const now = nowUTC();

      // Use snake_case to match database columns
      const tokenData = {
        user_id: this.userId,
        device_id: this.deviceId || 'unknown',
        token,
        platform: Platform.OS as 'ios' | 'android',
        device_name: Device.deviceName || 'Unknown Device',
        app_version: Device.osVersion || '1.0.0',
        is_active: true,
        last_used_at: now,
        updated_at: now,
      };

      // Upsert token (insert or update if exists)
      const { error } = await this.supabaseClient.from('push_tokens').upsert(tokenData, {
        onConflict: 'user_id,device_id',
      });

      if (error) {
        // Queue for retry on failure
        await this.queuePendingRegistration(token);
      } else {
        await this.setSensitiveItem(STORAGE_KEYS.TOKEN_REGISTERED, 'true');
        // Clear pending registration on success
        await this.clearPendingRegistration();
      }
    } catch {
      // Queue for retry on network error
      await this.queuePendingRegistration(token);
    }
  }

  /**
   * Configure Android notification channel
   */
  private async configureAndroidChannel(): Promise<void> {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6B6B',
      sound: 'default',
      enableVibrate: true,
      enableLights: true,
    });

    // High priority channel
    await Notifications.setNotificationChannelAsync('high-priority', {
      name: 'High Priority',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
      lightColor: '#FF0000',
      sound: 'default',
      enableVibrate: true,
      enableLights: true,
      bypassDnd: true,
    });

    // Silent channel
    await Notifications.setNotificationChannelAsync('silent', {
      name: 'Silent',
      importance: Notifications.AndroidImportance.LOW,
      sound: null,
      enableVibrate: false,
      enableLights: false,
    });
  }

  /**
   * Get current push token
   */
  public getToken(): string | null {
    return this.currentToken;
  }

  /**
   * Get device ID
   */
  public getDeviceId(): string | null {
    return this.deviceId;
  }

  /**
   * Check if token needs refresh (older than 7 days)
   */
  public async needsTokenRefresh(): Promise<boolean> {
    try {
      const lastRefresh = await this.getSensitiveItem(STORAGE_KEYS.LAST_TOKEN_REFRESH);
      if (!lastRefresh) return true;

      const lastRefreshDate = new Date(lastRefresh);
      const daysSinceRefresh = (Date.now() - lastRefreshDate.getTime()) / (1000 * 60 * 60 * 24);

      return daysSinceRefresh > 7;
    } catch {
      return true;
    }
  }

  /**
   * Refresh token if needed
   */
  public async refreshTokenIfNeeded(): Promise<TokenRegistrationResult | null> {
    const needsRefresh = await this.needsTokenRefresh();
    if (needsRefresh) {
      return this.registerForPushNotifications();
    }
    return null;
  }

  /**
   * Unregister push token (logout scenario)
   */
  public async unregisterToken(): Promise<void> {
    try {
      // Deactivate token in Supabase
      if (this.supabaseClient && this.userId && this.deviceId) {
        await this.supabaseClient
          .from('push_tokens')
          .update({ is_active: false, updated_at: nowUTC() })
          .eq('user_id', this.userId)
          .eq('device_id', this.deviceId);
      }

      // Clear local storage
      await this.removeSensitiveItems([
        STORAGE_KEYS.PUSH_TOKEN,
        STORAGE_KEYS.TOKEN_REGISTERED,
        STORAGE_KEYS.LAST_TOKEN_REFRESH,
      ]);

      this.currentToken = null;
    } catch {}
  }

  // =========================================================================
  // OFFLINE QUEUE
  // =========================================================================

  /**
   * Queue a token registration for retry
   */
  private async queuePendingRegistration(token: string): Promise<void> {
    const existing = this.pendingRegistration;
    this.pendingRegistration = {
      token,
      timestamp: Date.now(),
      attempts: existing?.token === token ? existing.attempts : 0,
    };
    await this.setSensitiveItem(
      STORAGE_KEYS.PENDING_REGISTRATION,
      JSON.stringify(this.pendingRegistration)
    );
  }

  /**
   * Clear pending registration
   */
  private async clearPendingRegistration(): Promise<void> {
    this.pendingRegistration = null;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    await this.removeSensitiveItems([STORAGE_KEYS.PENDING_REGISTRATION]);
  }

  /**
   * Retry pending registration with exponential backoff
   */
  private async retryPendingRegistration(): Promise<void> {
    if (!this.pendingRegistration) return;
    if (this.pendingRegistration.attempts >= MAX_RETRY_ATTEMPTS) {
      await this.clearPendingRegistration();
      return;
    }

    const attempt = this.pendingRegistration.attempts + 1;
    const delayMs = Math.min(
      RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1),
      30000 // Max 30 seconds
    );

    this.retryTimer = setTimeout(async () => {
      if (!this.pendingRegistration) return;

      this.pendingRegistration.attempts = attempt;
      await this.setSensitiveItem(
        STORAGE_KEYS.PENDING_REGISTRATION,
        JSON.stringify(this.pendingRegistration)
      );

      try {
        await this.saveTokenToSupabase(this.pendingRegistration.token);
      } catch {
        // saveTokenToSupabase will re-queue on failure
      }
    }, delayMs);
  }

  /**
   * Manually trigger retry of pending registration (e.g., on connectivity change)
   */
  public async onConnectivityRestored(): Promise<void> {
    if (this.pendingRegistration && this.supabaseClient && this.userId) {
      this.pendingRegistration.attempts = 0; // Reset attempts on fresh connectivity
      await this.retryPendingRegistration();
    }
  }

  /**
   * Generate unique device ID
   */
  private generateDeviceId(): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substring(2, 15);
    return `${Platform.OS}_${timestamp}_${randomPart}`;
  }

  /**
   * Listen for token refresh events
   */
  public addTokenRefreshListener(callback: (token: string) => void): () => void {
    const subscription = Notifications.addPushTokenListener((tokenData) => {
      const newToken = tokenData.data;
      if (newToken !== this.currentToken) {
        this.currentToken = newToken;
        void this.setSensitiveItem(STORAGE_KEYS.PUSH_TOKEN, newToken);
        callback(newToken);
      }
    });

    return () => subscription.remove();
  }

  /**
   * Get token status
   */
  public async getTokenStatus(): Promise<{
    hasToken: boolean;
    isRegistered: boolean;
    token: string | null;
    deviceId: string | null;
    lastRefresh: string | null;
  }> {
    const isRegistered = await this.getSensitiveItem(STORAGE_KEYS.TOKEN_REGISTERED);
    const lastRefresh = await this.getSensitiveItem(STORAGE_KEYS.LAST_TOKEN_REFRESH);

    return {
      hasToken: !!this.currentToken,
      isRegistered: isRegistered === 'true',
      token: this.currentToken,
      deviceId: this.deviceId,
      lastRefresh,
    };
  }
}

export default PushTokenManager.getInstance();
