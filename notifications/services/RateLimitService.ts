/**
 * RateLimitService.ts
 * Prevents notification spam with rate limiting and throttling
 * Tracks notification frequency per category and user preferences
 */

import { logger } from '../../shared/logger';

const log = logger.child('RateLimitService');

import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  maxPerHour: number;
  maxPerDay: number;
  cooldownMinutes: number;
  burstLimit: number;
  burstWindowSeconds: number;
}

/**
 * Category-specific limits
 */
export interface CategoryLimit {
  category: string;
  config: RateLimitConfig;
}

/**
 * Rate limit check result
 */
export interface RateLimitResult {
  allowed: boolean;
  reason?: string;
  retryAfter?: number; // seconds
  currentCount?: {
    hourly: number;
    daily: number;
    burst: number;
  };
}

/**
 * Notification record for tracking
 */
interface NotificationRecord {
  id: string;
  category: string;
  timestamp: number;
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  RECORDS: '@ratelimit:records',
  SETTINGS: '@ratelimit:settings',
  PAUSED_CATEGORIES: '@ratelimit:paused',
};

/**
 * Default rate limits
 */
const DEFAULT_LIMITS: RateLimitConfig = {
  maxPerHour: 10,
  maxPerDay: 50,
  cooldownMinutes: 5,
  burstLimit: 3,
  burstWindowSeconds: 60,
};

/**
 * Category-specific default limits
 */
const CATEGORY_DEFAULTS: Record<string, Partial<RateLimitConfig>> = {
  urgent: {
    maxPerHour: 20,
    maxPerDay: 100,
    cooldownMinutes: 1,
    burstLimit: 5,
  },
  reminder: {
    maxPerHour: 8,
    maxPerDay: 40,
    cooldownMinutes: 10,
  },
  habit: {
    maxPerHour: 6,
    maxPerDay: 30,
    cooldownMinutes: 15,
  },
  marketing: {
    maxPerHour: 2,
    maxPerDay: 5,
    cooldownMinutes: 60,
    burstLimit: 1,
  },
  system: {
    maxPerHour: 15,
    maxPerDay: 60,
    cooldownMinutes: 2,
  },
};

/**
 * RateLimitService - Controls notification frequency
 */
export class RateLimitService {
  private static instance: RateLimitService | null = null;
  private records: NotificationRecord[] = [];
  private categoryLimits: Map<string, RateLimitConfig> = new Map();
  private pausedCategories: Set<string> = new Set();
  private isInitialized: boolean = false;
  private globalPaused: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): RateLimitService {
    if (!RateLimitService.instance) {
      RateLimitService.instance = new RateLimitService();
    }
    return RateLimitService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load records
      const recordsJson = await AsyncStorage.getItem(STORAGE_KEYS.RECORDS);
      if (recordsJson) {
        this.records = JSON.parse(recordsJson);
        // Clean old records
        this.cleanOldRecords();
      }

      // Load paused categories
      const pausedJson = await AsyncStorage.getItem(STORAGE_KEYS.PAUSED_CATEGORIES);
      if (pausedJson) {
        this.pausedCategories = new Set(JSON.parse(pausedJson));
      }

      // Load custom settings
      const settingsJson = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (settingsJson) {
        const settings = JSON.parse(settingsJson);
        Object.entries(settings).forEach(([category, config]) => {
          this.categoryLimits.set(category, config as RateLimitConfig);
        });
      }

      this.isInitialized = true;
      log.info('[RateLimitService] Initialized');
    } catch (error) {
      log.error('[RateLimitService] Initialization error:', error);
    }
  }

  /**
   * Check if notification is allowed
   */
  public checkLimit(category: string = 'default'): RateLimitResult {
    // Check global pause
    if (this.globalPaused) {
      return {
        allowed: false,
        reason: 'All notifications are paused',
      };
    }

    // Check category pause
    if (this.pausedCategories.has(category)) {
      return {
        allowed: false,
        reason: `Category "${category}" is paused`,
      };
    }

    const limits = this.getLimitsForCategory(category);
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const burstWindow = now - limits.burstWindowSeconds * 1000;

    // Filter records for this category
    const categoryRecords = this.records.filter((r) => r.category === category);

    // Count notifications in different time windows
    const hourlyCount = categoryRecords.filter((r) => r.timestamp > hourAgo).length;
    const dailyCount = categoryRecords.filter((r) => r.timestamp > dayAgo).length;
    const burstCount = categoryRecords.filter((r) => r.timestamp > burstWindow).length;

    const currentCount = { hourly: hourlyCount, daily: dailyCount, burst: burstCount };

    // Check burst limit
    if (burstCount >= limits.burstLimit) {
      const oldestBurst = categoryRecords
        .filter((r) => r.timestamp > burstWindow)
        .sort((a, b) => a.timestamp - b.timestamp)[0];

      const retryAfter = oldestBurst
        ? Math.ceil((oldestBurst.timestamp + limits.burstWindowSeconds * 1000 - now) / 1000)
        : limits.burstWindowSeconds;

      return {
        allowed: false,
        reason: 'Burst limit exceeded',
        retryAfter,
        currentCount,
      };
    }

    // Check hourly limit
    if (hourlyCount >= limits.maxPerHour) {
      const oldestHourly = categoryRecords
        .filter((r) => r.timestamp > hourAgo)
        .sort((a, b) => a.timestamp - b.timestamp)[0];

      const retryAfter = oldestHourly
        ? Math.ceil((oldestHourly.timestamp + 60 * 60 * 1000 - now) / 1000)
        : 3600;

      return {
        allowed: false,
        reason: 'Hourly limit exceeded',
        retryAfter,
        currentCount,
      };
    }

    // Check daily limit
    if (dailyCount >= limits.maxPerDay) {
      const oldestDaily = categoryRecords
        .filter((r) => r.timestamp > dayAgo)
        .sort((a, b) => a.timestamp - b.timestamp)[0];

      const retryAfter = oldestDaily
        ? Math.ceil((oldestDaily.timestamp + 24 * 60 * 60 * 1000 - now) / 1000)
        : 86400;

      return {
        allowed: false,
        reason: 'Daily limit exceeded',
        retryAfter,
        currentCount,
      };
    }

    // Check cooldown
    const lastNotification = categoryRecords.sort((a, b) => b.timestamp - a.timestamp)[0];
    if (lastNotification) {
      const cooldownMs = limits.cooldownMinutes * 60 * 1000;
      const timeSinceLastms = now - lastNotification.timestamp;

      if (timeSinceLastms < cooldownMs) {
        const retryAfter = Math.ceil((cooldownMs - timeSinceLastms) / 1000);
        return {
          allowed: false,
          reason: 'Cooldown period active',
          retryAfter,
          currentCount,
        };
      }
    }

    return { allowed: true, currentCount };
  }

  /**
   * Record a sent notification
   */
  public async recordNotification(
    notificationId: string,
    category: string = 'default'
  ): Promise<void> {
    const record: NotificationRecord = {
      id: notificationId,
      category,
      timestamp: Date.now(),
    };

    this.records.push(record);

    // Clean old records periodically
    if (this.records.length > 1000) {
      this.cleanOldRecords();
    }

    await this.saveRecords();
  }

  /**
   * Get limits for category
   */
  private getLimitsForCategory(category: string): RateLimitConfig {
    // Check custom limits first
    if (this.categoryLimits.has(category)) {
      return this.categoryLimits.get(category)!;
    }

    // Check category defaults
    const categoryDefaults = CATEGORY_DEFAULTS[category.toLowerCase()];
    if (categoryDefaults) {
      return { ...DEFAULT_LIMITS, ...categoryDefaults };
    }

    return DEFAULT_LIMITS;
  }

  /**
   * Set custom limits for category
   */
  public async setLimitsForCategory(
    category: string,
    config: Partial<RateLimitConfig>
  ): Promise<void> {
    const currentLimits = this.getLimitsForCategory(category);
    this.categoryLimits.set(category, { ...currentLimits, ...config });

    await this.saveSettings();
    log.info(`[RateLimitService] Updated limits for: ${category}`);
  }

  /**
   * Reset limits to defaults
   */
  public async resetLimitsForCategory(category: string): Promise<void> {
    this.categoryLimits.delete(category);
    await this.saveSettings();
    log.info(`[RateLimitService] Reset limits for: ${category}`);
  }

  /**
   * Pause notifications for category
   */
  public async pauseCategory(category: string): Promise<void> {
    this.pausedCategories.add(category);
    await AsyncStorage.setItem(
      STORAGE_KEYS.PAUSED_CATEGORIES,
      JSON.stringify([...this.pausedCategories])
    );
    log.info(`[RateLimitService] Paused category: ${category}`);
  }

  /**
   * Resume notifications for category
   */
  public async resumeCategory(category: string): Promise<void> {
    this.pausedCategories.delete(category);
    await AsyncStorage.setItem(
      STORAGE_KEYS.PAUSED_CATEGORIES,
      JSON.stringify([...this.pausedCategories])
    );
    log.info(`[RateLimitService] Resumed category: ${category}`);
  }

  /**
   * Pause all notifications
   */
  public pauseAll(): void {
    this.globalPaused = true;
    log.info('[RateLimitService] All notifications paused');
  }

  /**
   * Resume all notifications
   */
  public resumeAll(): void {
    this.globalPaused = false;
    log.info('[RateLimitService] All notifications resumed');
  }

  /**
   * Check if category is paused
   */
  public isCategoryPaused(category: string): boolean {
    return this.globalPaused || this.pausedCategories.has(category);
  }

  /**
   * Get statistics
   */
  public getStats(): {
    totalRecorded: number;
    hourlyByCategory: Record<string, number>;
    dailyByCategory: Record<string, number>;
    pausedCategories: string[];
    isGlobalPaused: boolean;
  } {
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    const dayAgo = now - 24 * 60 * 60 * 1000;

    const hourlyByCategory: Record<string, number> = {};
    const dailyByCategory: Record<string, number> = {};

    this.records.forEach((record) => {
      if (record.timestamp > hourAgo) {
        hourlyByCategory[record.category] = (hourlyByCategory[record.category] || 0) + 1;
      }
      if (record.timestamp > dayAgo) {
        dailyByCategory[record.category] = (dailyByCategory[record.category] || 0) + 1;
      }
    });

    return {
      totalRecorded: this.records.length,
      hourlyByCategory,
      dailyByCategory,
      pausedCategories: [...this.pausedCategories],
      isGlobalPaused: this.globalPaused,
    };
  }

  /**
   * Get remaining quota
   */
  public getRemainingQuota(category: string = 'default'): {
    hourly: number;
    daily: number;
  } {
    const limits = this.getLimitsForCategory(category);
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    const dayAgo = now - 24 * 60 * 60 * 1000;

    const categoryRecords = this.records.filter((r) => r.category === category);
    const hourlyCount = categoryRecords.filter((r) => r.timestamp > hourAgo).length;
    const dailyCount = categoryRecords.filter((r) => r.timestamp > dayAgo).length;

    return {
      hourly: Math.max(0, limits.maxPerHour - hourlyCount),
      daily: Math.max(0, limits.maxPerDay - dailyCount),
    };
  }

  /**
   * Clean old records (older than 24 hours)
   */
  private cleanOldRecords(): void {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const originalLength = this.records.length;
    this.records = this.records.filter((r) => r.timestamp > dayAgo);

    if (this.records.length < originalLength) {
      log.info(`[RateLimitService] Cleaned ${originalLength - this.records.length} old records`);
    }
  }

  /**
   * Save records to storage
   */
  private async saveRecords(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(this.records));
    } catch (error) {
      log.error('[RateLimitService] Save records error:', error);
    }
  }

  /**
   * Save settings to storage
   */
  private async saveSettings(): Promise<void> {
    try {
      const settings: Record<string, RateLimitConfig> = {};
      this.categoryLimits.forEach((config, category) => {
        settings[category] = config;
      });
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
      log.error('[RateLimitService] Save settings error:', error);
    }
  }

  /**
   * Clear all records
   */
  public async clearRecords(): Promise<void> {
    this.records = [];
    await AsyncStorage.removeItem(STORAGE_KEYS.RECORDS);
    log.info('[RateLimitService] All records cleared');
  }

  /**
   * Reset all settings
   */
  public async resetAll(): Promise<void> {
    this.records = [];
    this.categoryLimits.clear();
    this.pausedCategories.clear();
    this.globalPaused = false;

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.RECORDS,
      STORAGE_KEYS.SETTINGS,
      STORAGE_KEYS.PAUSED_CATEGORIES,
    ]);

    log.info('[RateLimitService] All settings reset');
  }
}

export default RateLimitService.getInstance();
