/**
 * PreferencesGateService.ts
 * Gate service that checks per-feature and per-category notification preferences
 * before allowing notifications to be sent. Integrates with rate limiting and quiet hours.
 */

import { logger } from '../../shared/logger';

const log = logger.child('PreferencesGateService');

import AsyncStorage from '@react-native-async-storage/async-storage';
import { RateLimitService } from './RateLimitService';

/**
 * Gate check result
 */
export interface GateResult {
  allowed: boolean;
  reason?: string;
  source?: 'preferences' | 'rate_limit' | 'quiet_hours' | 'global';
}

/**
 * Feature preference structure
 */
interface FeaturePreference {
  enabled: boolean;
  categories: Record<string, CategoryPreference>;
}

/**
 * Category preference structure
 */
interface CategoryPreference {
  enabled: boolean;
  push: boolean;
  sound: boolean;
  vibrate: boolean;
}

/**
 * Quiet hours configuration
 */
interface QuietHoursConfig {
  enabled: boolean;
  startHour: number; // 0-23
  startMinute: number;
  endHour: number; // 0-23
  endMinute: number;
  allowUrgent: boolean; // Allow high/max priority during quiet hours
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  FEATURE_PREFERENCES: '@notif_gate:feature_prefs',
  GLOBAL_ENABLED: '@notif_gate:global_enabled',
  QUIET_HOURS: '@notif_gate:quiet_hours',
};

/**
 * Default quiet hours (10 PM to 7 AM)
 */
const DEFAULT_QUIET_HOURS: QuietHoursConfig = {
  enabled: false,
  startHour: 22,
  startMinute: 0,
  endHour: 7,
  endMinute: 0,
  allowUrgent: true,
};

/**
 * Default category preference
 */
const DEFAULT_CATEGORY_PREF: CategoryPreference = {
  enabled: true,
  push: true,
  sound: true,
  vibrate: true,
};

/**
 * PreferencesGateService - Controls notification delivery based on user preferences
 * Sits between callers and NotificationManager to filter unwanted notifications
 */
export class PreferencesGateService {
  private static instance: PreferencesGateService | null = null;
  private featurePreferences: Map<string, FeaturePreference> = new Map();
  private globalEnabled: boolean = true;
  private quietHours: QuietHoursConfig = { ...DEFAULT_QUIET_HOURS };
  private isInitialized: boolean = false;

  private constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): PreferencesGateService {
    if (!PreferencesGateService.instance) {
      PreferencesGateService.instance = new PreferencesGateService();
    }
    return PreferencesGateService.instance;
  }

  /**
   * Initialize the service
   */
  private async initialize(): Promise<void> {
    try {
      // Load global enabled state
      const globalEnabled = await AsyncStorage.getItem(STORAGE_KEYS.GLOBAL_ENABLED);
      if (globalEnabled !== null) {
        this.globalEnabled = globalEnabled === 'true';
      }

      // Load feature preferences
      const prefsJson = await AsyncStorage.getItem(STORAGE_KEYS.FEATURE_PREFERENCES);
      if (prefsJson) {
        const prefs = JSON.parse(prefsJson);
        Object.entries(prefs).forEach(([featureId, pref]) => {
          this.featurePreferences.set(featureId, pref as FeaturePreference);
        });
      }

      // Load quiet hours
      const quietJson = await AsyncStorage.getItem(STORAGE_KEYS.QUIET_HOURS);
      if (quietJson) {
        this.quietHours = { ...DEFAULT_QUIET_HOURS, ...JSON.parse(quietJson) };
      }

      this.isInitialized = true;
      log.info('[PreferencesGateService] Initialized');
    } catch (error) {
      log.error('[PreferencesGateService] Init error:', error);
      this.isInitialized = true; // Allow through on error
    }
  }

  /**
   * Check if a notification should be sent
   * @param category - Notification category/type (e.g., 'habit_reminder', 'game_turn')
   * @param featureId - Feature namespace (e.g., 'tasks')
   * @param priority - Notification priority for quiet hours bypass
   */
  public shouldSend(category: string, featureId?: string, priority?: string): GateResult {
    // 1. Check global enabled
    if (!this.globalEnabled) {
      return { allowed: false, reason: 'Notifications globally disabled', source: 'global' };
    }

    // 2. Check quiet hours
    if (this.isInQuietHours(priority)) {
      return { allowed: false, reason: 'Quiet hours active', source: 'quiet_hours' };
    }

    // 3. Check feature-level preference
    if (featureId) {
      const featurePref = this.featurePreferences.get(featureId);
      if (featurePref && !featurePref.enabled) {
        return {
          allowed: false,
          reason: `Feature "${featureId}" notifications disabled`,
          source: 'preferences',
        };
      }

      // 4. Check category-level preference within feature
      if (featurePref?.categories?.[category]) {
        const catPref = featurePref.categories[category];
        if (!catPref.enabled) {
          return {
            allowed: false,
            reason: `Category "${category}" disabled for "${featureId}"`,
            source: 'preferences',
          };
        }
      }
    }

    // 5. Check rate limit
    const rateLimitService = RateLimitService.getInstance();
    const rateLimitResult = rateLimitService.checkLimit(category);
    if (!rateLimitResult.allowed) {
      return {
        allowed: false,
        reason: rateLimitResult.reason || 'Rate limited',
        source: 'rate_limit',
      };
    }

    return { allowed: true };
  }

  /**
   * Get sound/vibration preferences for a category
   */
  public getSoundPreferences(
    category: string,
    featureId?: string
  ): { sound: boolean; vibrate: boolean } {
    if (featureId) {
      const featurePref = this.featurePreferences.get(featureId);
      if (featurePref?.categories?.[category]) {
        const catPref = featurePref.categories[category];
        return { sound: catPref.sound, vibrate: catPref.vibrate };
      }
    }
    return { sound: true, vibrate: true };
  }

  /**
   * Check if currently in quiet hours
   */
  private isInQuietHours(priority?: string): boolean {
    if (!this.quietHours.enabled) return false;

    // Allow urgent notifications through
    if (this.quietHours.allowUrgent && (priority === 'high' || priority === 'max')) {
      return false;
    }

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const startMinutes = this.quietHours.startHour * 60 + this.quietHours.startMinute;
    const endMinutes = this.quietHours.endHour * 60 + this.quietHours.endMinute;

    // Handle overnight quiet hours (e.g., 22:00 - 07:00)
    if (startMinutes > endMinutes) {
      return currentMinutes >= startMinutes || currentMinutes < endMinutes;
    }

    // Same-day quiet hours (e.g., 13:00 - 14:00)
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }

  // =========================================================================
  // PREFERENCES MANAGEMENT
  // =========================================================================

  /**
   * Set global notifications enabled/disabled
   */
  public async setGlobalEnabled(enabled: boolean): Promise<void> {
    this.globalEnabled = enabled;
    await AsyncStorage.setItem(STORAGE_KEYS.GLOBAL_ENABLED, String(enabled));
    log.info(`[PreferencesGateService] Global notifications: ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Get global enabled state
   */
  public isGlobalEnabled(): boolean {
    return this.globalEnabled;
  }

  /**
   * Set feature-level notification preference
   */
  public async setFeatureEnabled(featureId: string, enabled: boolean): Promise<void> {
    const existing = this.featurePreferences.get(featureId) || {
      enabled: true,
      categories: {},
    };
    existing.enabled = enabled;
    this.featurePreferences.set(featureId, existing);
    await this.savePreferences();
    log.info(
      `[PreferencesGateService] Feature "${featureId}": ${enabled ? 'enabled' : 'disabled'}`
    );
  }

  /**
   * Set category-level preference within a feature
   */
  public async setCategoryPreference(
    featureId: string,
    category: string,
    pref: Partial<CategoryPreference>
  ): Promise<void> {
    const existing = this.featurePreferences.get(featureId) || {
      enabled: true,
      categories: {},
    };

    existing.categories[category] = {
      ...DEFAULT_CATEGORY_PREF,
      ...existing.categories[category],
      ...pref,
    };

    this.featurePreferences.set(featureId, existing);
    await this.savePreferences();
  }

  /**
   * Get category preference
   */
  public getCategoryPreference(featureId: string, category: string): CategoryPreference {
    const featurePref = this.featurePreferences.get(featureId);
    return featurePref?.categories?.[category] || { ...DEFAULT_CATEGORY_PREF };
  }

  /**
   * Set quiet hours configuration
   */
  public async setQuietHours(config: Partial<QuietHoursConfig>): Promise<void> {
    this.quietHours = { ...this.quietHours, ...config };
    await AsyncStorage.setItem(STORAGE_KEYS.QUIET_HOURS, JSON.stringify(this.quietHours));
    log.info('[PreferencesGateService] Quiet hours updated:', this.quietHours);
  }

  /**
   * Get quiet hours configuration
   */
  public getQuietHours(): QuietHoursConfig {
    return { ...this.quietHours };
  }

  /**
   * Get all feature preferences (for settings UI)
   */
  public getAllFeaturePreferences(): Record<string, FeaturePreference> {
    const result: Record<string, FeaturePreference> = {};
    this.featurePreferences.forEach((pref, key) => {
      result[key] = { ...pref };
    });
    return result;
  }

  /**
   * Reset all preferences to defaults
   */
  public async resetAll(): Promise<void> {
    this.featurePreferences.clear();
    this.globalEnabled = true;
    this.quietHours = { ...DEFAULT_QUIET_HOURS };

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.FEATURE_PREFERENCES,
      STORAGE_KEYS.GLOBAL_ENABLED,
      STORAGE_KEYS.QUIET_HOURS,
    ]);

    log.info('[PreferencesGateService] All preferences reset');
  }

  /**
   * Save preferences to storage
   */
  private async savePreferences(): Promise<void> {
    try {
      const prefs: Record<string, FeaturePreference> = {};
      this.featurePreferences.forEach((pref, key) => {
        prefs[key] = pref;
      });
      await AsyncStorage.setItem(STORAGE_KEYS.FEATURE_PREFERENCES, JSON.stringify(prefs));
    } catch (error) {
      log.error('[PreferencesGateService] Save error:', error);
    }
  }
}

export default PreferencesGateService.getInstance();
