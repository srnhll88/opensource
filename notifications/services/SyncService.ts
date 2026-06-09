/**
 * SyncService.ts
 * Syncs notification preferences and history across devices
 * Backs up notification settings to Supabase
 */

import { logger } from '../../shared/logger';

const log = logger.child('SyncService');

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { nowUTC } from '../../localization';

/**
 * Sync data structure
 */
export interface NotificationSyncData {
  version: number;
  timestamp: number;
  deviceId: string;
  platform: 'ios' | 'android';
  preferences: NotificationPreferences;
  categories: CategoryPreference[];
  quietHours: QuietHoursConfig;
  blockedSenders?: string[];
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
  enabled: boolean;
  sound: boolean;
  vibration: boolean;
  badges: boolean;
  lockScreen: boolean;
  banners: boolean;
  globalVolume: number;
  defaultPriority: string;
}

/**
 * Category preference
 */
export interface CategoryPreference {
  category: string;
  enabled: boolean;
  sound: string;
  vibration: boolean;
  priority: string;
  digest: boolean;
}

/**
 * Quiet hours configuration
 */
export interface QuietHoursConfig {
  enabled: boolean;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  allowUrgent: boolean;
  daysOfWeek: number[]; // 0-6, Sunday = 0
}

/**
 * Sync status
 */
export interface SyncStatus {
  lastSyncTime: number | null;
  lastSyncSuccess: boolean;
  pendingChanges: number;
  syncInProgress: boolean;
  error?: string;
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  PREFERENCES: '@sync:preferences',
  CATEGORIES: '@sync:categories',
  QUIET_HOURS: '@sync:quiet_hours',
  SYNC_STATUS: '@sync:status',
  DEVICE_ID: '@sync:device_id',
  PENDING_CHANGES: '@sync:pending',
};

/**
 * Default preferences
 */
const DEFAULT_PREFERENCES: NotificationPreferences = {
  enabled: true,
  sound: true,
  vibration: true,
  badges: true,
  lockScreen: true,
  banners: true,
  globalVolume: 1,
  defaultPriority: 'default',
};

/**
 * Default quiet hours
 */
const DEFAULT_QUIET_HOURS: QuietHoursConfig = {
  enabled: false,
  startTime: '22:00',
  endTime: '07:00',
  allowUrgent: true,
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
};

/**
 * SyncService - Manages notification sync across devices
 */
export class SyncService {
  private static instance: SyncService | null = null;
  private preferences: NotificationPreferences = DEFAULT_PREFERENCES;
  private categories: Map<string, CategoryPreference> = new Map();
  private quietHours: QuietHoursConfig = DEFAULT_QUIET_HOURS;
  private pendingChanges: string[] = [];
  private syncStatus: SyncStatus = {
    lastSyncTime: null,
    lastSyncSuccess: false,
    pendingChanges: 0,
    syncInProgress: false,
  };
  private deviceId: string = '';
  private supabaseClient: any = null;
  private userId: string | null = null;
  private isInitialized: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Generate or load device ID
      let deviceId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
      if (!deviceId) {
        deviceId = `device_${Platform.OS}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
      }
      this.deviceId = deviceId;

      // Load preferences
      const prefsJson = await AsyncStorage.getItem(STORAGE_KEYS.PREFERENCES);
      if (prefsJson) {
        this.preferences = { ...DEFAULT_PREFERENCES, ...JSON.parse(prefsJson) };
      }

      // Load categories
      const catsJson = await AsyncStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (catsJson) {
        const catsArray: CategoryPreference[] = JSON.parse(catsJson);
        catsArray.forEach((cat) => {
          this.categories.set(cat.category, cat);
        });
      }

      // Load quiet hours
      const quietJson = await AsyncStorage.getItem(STORAGE_KEYS.QUIET_HOURS);
      if (quietJson) {
        this.quietHours = { ...DEFAULT_QUIET_HOURS, ...JSON.parse(quietJson) };
      }

      // Load sync status
      const statusJson = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_STATUS);
      if (statusJson) {
        this.syncStatus = JSON.parse(statusJson);
      }

      // Load pending changes
      const pendingJson = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_CHANGES);
      if (pendingJson) {
        this.pendingChanges = JSON.parse(pendingJson);
      }

      this.isInitialized = true;
      log.info('[SyncService] Initialized with device ID:', this.deviceId);
    } catch (error) {
      log.error('[SyncService] Initialization error:', error);
    }
  }

  /**
   * Set Supabase client for sync
   */
  public setSupabaseClient(client: any, userId: string): void {
    this.supabaseClient = client;
    this.userId = userId;
    log.info('[SyncService] Supabase client set for user:', userId);
  }

  /**
   * Get current preferences
   */
  public getPreferences(): NotificationPreferences {
    return { ...this.preferences };
  }

  /**
   * Update preferences
   */
  public async updatePreferences(updates: Partial<NotificationPreferences>): Promise<void> {
    this.preferences = { ...this.preferences, ...updates };
    await AsyncStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(this.preferences));
    await this.markPendingChange('preferences');
    log.info('[SyncService] Preferences updated');
  }

  /**
   * Get category preference
   */
  public getCategoryPreference(category: string): CategoryPreference | undefined {
    return this.categories.get(category);
  }

  /**
   * Get all category preferences
   */
  public getAllCategoryPreferences(): CategoryPreference[] {
    return [...this.categories.values()];
  }

  /**
   * Set category preference
   */
  public async setCategoryPreference(
    category: string,
    prefs: Partial<CategoryPreference>
  ): Promise<void> {
    const existing = this.categories.get(category);
    const updated: CategoryPreference = {
      category,
      enabled: true,
      sound: 'default',
      vibration: true,
      priority: 'default',
      digest: false,
      ...existing,
      ...prefs,
    };

    this.categories.set(category, updated);
    await AsyncStorage.setItem(
      STORAGE_KEYS.CATEGORIES,
      JSON.stringify([...this.categories.values()])
    );
    await this.markPendingChange('categories');
    log.info('[SyncService] Category preference updated:', category);
  }

  /**
   * Get quiet hours config
   */
  public getQuietHours(): QuietHoursConfig {
    return { ...this.quietHours };
  }

  /**
   * Update quiet hours
   */
  public async updateQuietHours(updates: Partial<QuietHoursConfig>): Promise<void> {
    this.quietHours = { ...this.quietHours, ...updates };
    await AsyncStorage.setItem(STORAGE_KEYS.QUIET_HOURS, JSON.stringify(this.quietHours));
    await this.markPendingChange('quietHours');
    log.info('[SyncService] Quiet hours updated');
  }

  /**
   * Check if currently in quiet hours
   */
  public isInQuietHours(): boolean {
    if (!this.quietHours.enabled) return false;

    const now = new Date();
    const currentDay = now.getDay();

    // Check if current day is enabled
    if (!this.quietHours.daysOfWeek.includes(currentDay)) {
      return false;
    }

    const currentTime = now.getHours() * 60 + now.getMinutes();
    const [startHour, startMin] = this.quietHours.startTime.split(':').map(Number);
    const [endHour, endMin] = this.quietHours.endTime.split(':').map(Number);
    const safeStartHour = startHour ?? 0;
    const safeStartMin = startMin ?? 0;
    const safeEndHour = endHour ?? 23;
    const safeEndMin = endMin ?? 59;

    const startTime = safeStartHour * 60 + safeStartMin;
    const endTime = safeEndHour * 60 + safeEndMin;

    // Handle overnight quiet hours (e.g., 22:00 to 07:00)
    if (startTime > endTime) {
      return currentTime >= startTime || currentTime < endTime;
    }

    return currentTime >= startTime && currentTime < endTime;
  }

  /**
   * Mark a change as pending sync
   */
  private async markPendingChange(changeType: string): Promise<void> {
    if (!this.pendingChanges.includes(changeType)) {
      this.pendingChanges.push(changeType);
      this.syncStatus.pendingChanges = this.pendingChanges.length;
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_CHANGES, JSON.stringify(this.pendingChanges));
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_STATUS, JSON.stringify(this.syncStatus));
    }
  }

  /**
   * Sync to cloud (Supabase)
   */
  public async syncToCloud(): Promise<boolean> {
    if (!this.supabaseClient || !this.userId) {
      log.warn('[SyncService] Cannot sync - no Supabase client or user');
      return false;
    }

    if (this.syncStatus.syncInProgress) {
      log.info('[SyncService] Sync already in progress');
      return false;
    }

    this.syncStatus.syncInProgress = true;
    await AsyncStorage.setItem(STORAGE_KEYS.SYNC_STATUS, JSON.stringify(this.syncStatus));

    try {
      const syncData: NotificationSyncData = {
        version: 1,
        timestamp: Date.now(),
        deviceId: this.deviceId,
        platform: Platform.OS as 'ios' | 'android',
        preferences: this.preferences,
        categories: [...this.categories.values()],
        quietHours: this.quietHours,
      };

      // Upsert to Supabase
      const { error } = await this.supabaseClient.from('notification_preferences').upsert(
        {
          user_id: this.userId,
          device_id: this.deviceId,
          preferences: JSON.stringify(syncData),
          updated_at: nowUTC(),
        },
        {
          onConflict: 'user_id,device_id',
        }
      );

      if (error) throw error;

      // Clear pending changes
      this.pendingChanges = [];
      this.syncStatus = {
        lastSyncTime: Date.now(),
        lastSyncSuccess: true,
        pendingChanges: 0,
        syncInProgress: false,
      };

      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_CHANGES, '[]');
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_STATUS, JSON.stringify(this.syncStatus));

      log.info('[SyncService] Sync to cloud successful');
      return true;
    } catch (error: any) {
      this.syncStatus = {
        ...this.syncStatus,
        lastSyncSuccess: false,
        syncInProgress: false,
        error: error.message,
      };
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_STATUS, JSON.stringify(this.syncStatus));

      log.error('[SyncService] Sync to cloud error:', error);
      return false;
    }
  }

  /**
   * Sync from cloud (Supabase)
   */
  public async syncFromCloud(): Promise<boolean> {
    if (!this.supabaseClient || !this.userId) {
      log.warn('[SyncService] Cannot sync - no Supabase client or user');
      return false;
    }

    try {
      const { data, error } = await this.supabaseClient
        .from('notification_preferences')
        .select('preferences, updated_at')
        .eq('user_id', this.userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No data found - that's okay
          log.info('[SyncService] No cloud data found');
          return true;
        }
        throw error;
      }

      if (data?.preferences) {
        const syncData: NotificationSyncData = JSON.parse(data.preferences);

        // Apply preferences
        this.preferences = syncData.preferences;
        await AsyncStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(this.preferences));

        // Apply categories
        this.categories.clear();
        syncData.categories.forEach((cat) => {
          this.categories.set(cat.category, cat);
        });
        await AsyncStorage.setItem(
          STORAGE_KEYS.CATEGORIES,
          JSON.stringify([...this.categories.values()])
        );

        // Apply quiet hours
        this.quietHours = syncData.quietHours;
        await AsyncStorage.setItem(STORAGE_KEYS.QUIET_HOURS, JSON.stringify(this.quietHours));

        log.info('[SyncService] Sync from cloud successful');
      }

      return true;
    } catch (error) {
      log.error('[SyncService] Sync from cloud error:', error);
      return false;
    }
  }

  /**
   * Get sync status
   */
  public getSyncStatus(): SyncStatus {
    return { ...this.syncStatus };
  }

  /**
   * Get device ID
   */
  public getDeviceId(): string {
    return this.deviceId;
  }

  /**
   * Export all settings
   */
  public exportSettings(): NotificationSyncData {
    return {
      version: 1,
      timestamp: Date.now(),
      deviceId: this.deviceId,
      platform: Platform.OS as 'ios' | 'android',
      preferences: this.preferences,
      categories: [...this.categories.values()],
      quietHours: this.quietHours,
    };
  }

  /**
   * Import settings
   */
  public async importSettings(data: NotificationSyncData): Promise<void> {
    try {
      // Validate version
      if (data.version !== 1) {
        log.warn('[SyncService] Unsupported sync data version:', data.version);
        return;
      }

      this.preferences = data.preferences;
      await AsyncStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(this.preferences));

      this.categories.clear();
      data.categories.forEach((cat) => {
        this.categories.set(cat.category, cat);
      });
      await AsyncStorage.setItem(
        STORAGE_KEYS.CATEGORIES,
        JSON.stringify([...this.categories.values()])
      );

      this.quietHours = data.quietHours;
      await AsyncStorage.setItem(STORAGE_KEYS.QUIET_HOURS, JSON.stringify(this.quietHours));

      log.info('[SyncService] Settings imported');
    } catch (error) {
      log.error('[SyncService] Import settings error:', error);
      throw error;
    }
  }

  /**
   * Get statistics
   */
  public getStats(): {
    hasCloudSync: boolean;
    pendingChanges: number;
    lastSyncTime: number | null;
    totalCategories: number;
    quietHoursEnabled: boolean;
    notificationsEnabled: boolean;
  } {
    return {
      hasCloudSync: !!this.supabaseClient && !!this.userId,
      pendingChanges: this.pendingChanges.length,
      lastSyncTime: this.syncStatus.lastSyncTime,
      totalCategories: this.categories.size,
      quietHoursEnabled: this.quietHours.enabled,
      notificationsEnabled: this.preferences.enabled,
    };
  }

  /**
   * Reset all settings to defaults
   */
  public async resetToDefaults(): Promise<void> {
    this.preferences = DEFAULT_PREFERENCES;
    this.categories.clear();
    this.quietHours = DEFAULT_QUIET_HOURS;
    this.pendingChanges = [];
    this.syncStatus = {
      lastSyncTime: null,
      lastSyncSuccess: false,
      pendingChanges: 0,
      syncInProgress: false,
    };

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.PREFERENCES,
      STORAGE_KEYS.CATEGORIES,
      STORAGE_KEYS.QUIET_HOURS,
      STORAGE_KEYS.PENDING_CHANGES,
    ]);

    await AsyncStorage.setItem(STORAGE_KEYS.SYNC_STATUS, JSON.stringify(this.syncStatus));
    log.info('[SyncService] Reset to defaults');
  }
}

export default SyncService.getInstance();
