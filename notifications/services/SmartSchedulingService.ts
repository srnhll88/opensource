/**
 * SmartSchedulingService.ts
 * Intelligent notification scheduling based on user behavior
 * Learns optimal times for different notification types
 */

import { logger } from '../../shared/logger';

const log = logger.child('SmartSchedulingService');

import AsyncStorage from '@react-native-async-storage/async-storage';
import { nowUTC, parseDateInput } from '../../localization';
import { NotificationPriority } from '../types';

const SMART_SCHEDULING_KEY = '@smart_scheduling';
const INTERACTION_HISTORY_KEY = '@notification_interactions';
const DEFAULT_QUIET_HOURS = { start: 22, end: 7 }; // 10 PM - 7 AM

/**
 * Time slot for notification scheduling
 */
interface TimeSlot {
  hour: number;
  minute: number;
}

/**
 * Interaction record for learning
 */
interface InteractionRecord {
  timestamp: string;
  hour: number;
  dayOfWeek: number;
  category: string;
  action: 'opened' | 'dismissed' | 'snoozed' | 'actioned';
  responseTimeMs: number;
}

/**
 * User behavior profile
 */
interface UserBehaviorProfile {
  // Most active hours (0-23)
  activeHours: number[];
  // Preferred hours by category
  categoryPreferences: Record<string, number[]>;
  // Average response times by hour
  responseTimesByHour: Record<number, number>;
  // Day of week activity
  dayOfWeekActivity: Record<number, number>;
  // Quiet hours preference
  quietHours: { start: number; end: number };
  // Last updated
  lastUpdated: string;
}

/**
 * Smart scheduling configuration
 */
interface SmartSchedulingConfig {
  enabled: boolean;
  respectQuietHours: boolean;
  learnFromBehavior: boolean;
  minInteractionsForLearning: number;
  preferredDeliveryWindow: { start: number; end: number };
  batchSimilarNotifications: boolean;
  batchWindowMinutes: number;
}

/**
 * Scheduled delivery recommendation
 */
export interface DeliveryRecommendation {
  recommendedTime: Date;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  alternativeTimes: Date[];
}

/**
 * Smart Scheduling Service
 * Provides intelligent notification timing based on user behavior
 */
export class SmartSchedulingService {
  private static instance: SmartSchedulingService | null = null;
  private config: SmartSchedulingConfig;
  private userProfile: UserBehaviorProfile;
  private interactionHistory: InteractionRecord[] = [];
  private initialized: boolean = false;

  private constructor() {
    this.config = {
      enabled: true,
      respectQuietHours: true,
      learnFromBehavior: true,
      minInteractionsForLearning: 10,
      preferredDeliveryWindow: { start: 8, end: 21 },
      batchSimilarNotifications: true,
      batchWindowMinutes: 15,
    };

    this.userProfile = this.getDefaultProfile();
    void this.initialize();
  }

  public static getInstance(): SmartSchedulingService {
    if (!SmartSchedulingService.instance) {
      SmartSchedulingService.instance = new SmartSchedulingService();
    }
    return SmartSchedulingService.instance;
  }

  /**
   * Initialize the service
   */
  public async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Load config
      const storedConfig = await AsyncStorage.getItem(SMART_SCHEDULING_KEY);
      if (storedConfig) {
        this.config = this.normalizeConfig({ ...this.config, ...JSON.parse(storedConfig) });
      }

      // Load user profile
      const storedProfile = await AsyncStorage.getItem(`${SMART_SCHEDULING_KEY}_profile`);
      if (storedProfile) {
        this.userProfile = this.normalizeProfile(JSON.parse(storedProfile));
      }

      // Load interaction history
      const storedHistory = await AsyncStorage.getItem(INTERACTION_HISTORY_KEY);
      if (storedHistory) {
        this.interactionHistory = JSON.parse(storedHistory);
      }

      this.initialized = true;
    } catch (error) {
      log.error('Failed to initialize SmartSchedulingService:', error);
    }
  }

  /**
   * Get default user profile
   */
  private getDefaultProfile(): UserBehaviorProfile {
    return {
      activeHours: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      categoryPreferences: {},
      responseTimesByHour: {},
      dayOfWeekActivity: { 0: 0.7, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 0.8 },
      quietHours: DEFAULT_QUIET_HOURS,
      lastUpdated: nowUTC(),
    };
  }

  /**
   * Update configuration
   */
  public async updateConfig(updates: Partial<SmartSchedulingConfig>): Promise<void> {
    this.config = this.normalizeConfig({ ...this.config, ...updates });
    await AsyncStorage.setItem(SMART_SCHEDULING_KEY, JSON.stringify(this.config));
  }

  /**
   * Get current configuration
   */
  public getConfig(): SmartSchedulingConfig {
    return { ...this.config };
  }

  /**
   * Record a notification interaction for learning
   */
  public async recordInteraction(
    category: string,
    action: InteractionRecord['action'],
    responseTimeMs: number
  ): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!this.config.learnFromBehavior) return;

    const now = new Date();
    const record: InteractionRecord = {
      timestamp: now.toISOString(),
      hour: now.getHours(),
      dayOfWeek: now.getDay(),
      category,
      action,
      responseTimeMs,
    };

    this.interactionHistory.push(record);

    // Keep only last 500 interactions
    if (this.interactionHistory.length > 500) {
      this.interactionHistory = this.interactionHistory.slice(-500);
    }

    await AsyncStorage.setItem(INTERACTION_HISTORY_KEY, JSON.stringify(this.interactionHistory));

    // Update user profile if we have enough data
    if (this.interactionHistory.length >= this.config.minInteractionsForLearning) {
      await this.updateUserProfile();
    }
  }

  /**
   * Update user profile based on interaction history
   */
  private async updateUserProfile(): Promise<void> {
    // Analyze interactions to find active hours
    const hourCounts: Record<number, { opened: number; total: number }> = {};
    const categoryHours: Record<string, Record<number, number>> = {};
    const responseTimes: Record<number, number[]> = {};
    const dayActivity: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

    for (const interaction of this.interactionHistory) {
      // Hour analysis
      const hourStats = hourCounts[interaction.hour] ?? { opened: 0, total: 0 };
      hourStats.total++;
      if (interaction.action === 'opened' || interaction.action === 'actioned') {
        hourStats.opened++;
      }
      hourCounts[interaction.hour] = hourStats;

      // Category preferences
      const categoryHourCounts = categoryHours[interaction.category] ?? {};
      const currentCategoryHourCount = categoryHourCounts[interaction.hour] ?? 0;
      if (interaction.action === 'opened' || interaction.action === 'actioned') {
        categoryHourCounts[interaction.hour] = currentCategoryHourCount + 1;
      }
      categoryHours[interaction.category] = categoryHourCounts;

      // Response times
      const hourResponseTimes = responseTimes[interaction.hour] ?? [];
      hourResponseTimes.push(interaction.responseTimeMs);
      responseTimes[interaction.hour] = hourResponseTimes;

      // Day of week
      dayActivity[interaction.dayOfWeek] = (dayActivity[interaction.dayOfWeek] ?? 0) + 1;
    }

    // Calculate active hours (hours with >50% engagement rate)
    const activeHours: number[] = [];
    for (const [hour, counts] of Object.entries(hourCounts)) {
      const rate = counts.opened / counts.total;
      if (rate > 0.5) {
        activeHours.push(parseInt(hour));
      }
    }

    // Calculate category preferences
    const categoryPreferences: Record<string, number[]> = {};
    for (const [category, hours] of Object.entries(categoryHours)) {
      const sortedHours = Object.entries(hours)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([h]) => parseInt(h));
      categoryPreferences[category] = sortedHours;
    }

    // Calculate average response times by hour
    const responseTimesByHour: Record<number, number> = {};
    for (const [hour, times] of Object.entries(responseTimes)) {
      responseTimesByHour[parseInt(hour)] = times.reduce((a, b) => a + b, 0) / times.length;
    }

    // Normalize day activity
    const maxDayActivity = Math.max(...Object.values(dayActivity));
    const normalizedDayActivity: Record<number, number> = {};
    for (const [day, count] of Object.entries(dayActivity)) {
      normalizedDayActivity[parseInt(day)] = maxDayActivity > 0 ? count / maxDayActivity : 0.5;
    }

    this.userProfile = {
      activeHours: activeHours.length > 0 ? activeHours : this.userProfile.activeHours,
      categoryPreferences,
      responseTimesByHour,
      dayOfWeekActivity: normalizedDayActivity,
      quietHours: this.userProfile.quietHours,
      lastUpdated: nowUTC(),
    };

    await AsyncStorage.setItem(`${SMART_SCHEDULING_KEY}_profile`, JSON.stringify(this.userProfile));
  }

  /**
   * Get optimal delivery time for a notification
   */
  public getOptimalDeliveryTime(
    category: string,
    priority: NotificationPriority,
    preferredDate?: Date
  ): DeliveryRecommendation {
    if (!this.initialized) {
      void this.initialize();
    }

    const now = new Date();
    const targetDate = preferredDate || now;

    // High priority notifications should go immediately (unless quiet hours)
    if (priority === NotificationPriority.MAX || priority === NotificationPriority.HIGH) {
      if (this.config.respectQuietHours && this.isQuietHours(now)) {
        const quietEnd = this.getQuietHoursEnd(now);
        return {
          recommendedTime: quietEnd,
          confidence: 'high',
          reason: 'High priority notification delayed until quiet hours end',
          alternativeTimes: [],
        };
      }
      return {
        recommendedTime: now,
        confidence: 'high',
        reason: 'High priority - immediate delivery',
        alternativeTimes: [],
      };
    }

    // Get best hours for this category
    const preferredHours = this.getBestHoursForCategory(category);
    const alternatives: Date[] = [];

    // Find the next optimal time
    let recommendedTime = parseDateInput(targetDate);
    let confidence: 'high' | 'medium' | 'low' = 'medium';
    let reason = '';

    // Check if current hour is good
    const currentHour = targetDate.getHours();
    if (preferredHours.includes(currentHour) && !this.isQuietHours(targetDate)) {
      recommendedTime = parseDateInput(targetDate);
      confidence = 'high';
      reason = `Optimal hour based on your ${category} notification engagement`;
    } else {
      // Find next optimal hour
      for (let i = 1; i <= 24; i++) {
        const checkTime = parseDateInput(targetDate);
        checkTime.setHours(checkTime.getHours() + i);
        const checkHour = checkTime.getHours();

        if (preferredHours.includes(checkHour) && !this.isQuietHours(checkTime)) {
          if (recommendedTime.getTime() === targetDate.getTime()) {
            recommendedTime = checkTime;
            confidence = 'high';
            reason = `Scheduled for your preferred ${category} notification time`;
          } else {
            alternatives.push(checkTime);
            if (alternatives.length >= 3) break;
          }
        }
      }

      // If no preferred hours found, use delivery window
      if (recommendedTime.getTime() === targetDate.getTime()) {
        recommendedTime = this.getNextDeliveryWindowTime(targetDate);
        confidence = 'low';
        reason = 'Scheduled within your preferred delivery window';
      }
    }

    const constrainedRecommendation = this.findNextAllowedTime(recommendedTime, preferredHours);
    if (constrainedRecommendation.getTime() !== recommendedTime.getTime()) {
      recommendedTime = constrainedRecommendation;
      if (!reason.includes('quiet hours')) {
        reason = `${reason || 'Scheduled'} with quiet-hours and delivery-window safeguards`;
      }
      confidence = confidence === 'high' ? 'medium' : confidence;
    }

    const constrainedAlternatives = alternatives
      .map((time) => this.findNextAllowedTime(time, preferredHours))
      .filter(
        (time, index, array) =>
          time.getTime() !== recommendedTime.getTime() &&
          array.findIndex((candidate) => candidate.getTime() === time.getTime()) === index
      )
      .slice(0, 3);

    return {
      recommendedTime,
      confidence,
      reason,
      alternativeTimes: constrainedAlternatives,
    };
  }

  /**
   * Get best hours for a category
   */
  private getBestHoursForCategory(category: string): number[] {
    // Check if we have learned preferences for this category
    const preferredHours = this.userProfile.categoryPreferences[category];
    if (preferredHours && preferredHours.length > 0) {
      return preferredHours;
    }

    // Fall back to general active hours
    if (this.userProfile.activeHours.length > 0) {
      return this.normalizeHoursArray(this.userProfile.activeHours);
    }

    // Fall back to default delivery window
    return this.getDeliveryWindowHours();
  }

  /**
   * Check if current time is within quiet hours
   */
  public isQuietHours(date: Date = new Date()): boolean {
    if (!this.config.respectQuietHours) return false;

    const hour = date.getHours();
    const { start, end } = this.normalizeQuietHours(this.userProfile.quietHours);

    if (start > end) {
      // Quiet hours span midnight (e.g., 22:00 - 07:00)
      return hour >= start || hour < end;
    } else {
      // Quiet hours within same day
      return hour >= start && hour < end;
    }
  }

  /**
   * Get the end of quiet hours
   */
  private getQuietHoursEnd(from: Date): Date {
    const result = new Date(from);
    const { end } = this.userProfile.quietHours;

    result.setHours(end, 0, 0, 0);

    // If we're past quiet hours end, it means next day
    if (result <= from) {
      result.setDate(result.getDate() + 1);
    }

    return result;
  }

  /**
   * Get next time within delivery window
   */
  private getNextDeliveryWindowTime(from: Date): Date {
    return this.findNextAllowedTime(from);
  }

  /**
   * Set quiet hours
   */
  public async setQuietHours(start: number, end: number): Promise<void> {
    this.userProfile.quietHours = this.normalizeQuietHours({ start, end });
    this.userProfile.lastUpdated = nowUTC();
    await this.persistProfile();
  }

  /**
   * Get quiet hours
   */
  public getQuietHours(): { start: number; end: number } {
    return { ...this.normalizeQuietHours(this.userProfile.quietHours) };
  }

  /**
   * Get user behavior profile
   */
  public getUserProfile(): UserBehaviorProfile {
    return { ...this.userProfile };
  }

  /**
   * Get interaction statistics
   */
  public getInteractionStats(): {
    totalInteractions: number;
    openRate: number;
    averageResponseTime: number;
    mostActiveHour: number;
    mostActiveDay: string;
  } {
    const total = this.interactionHistory.length;
    const opened = this.interactionHistory.filter(
      (i) => i.action === 'opened' || i.action === 'actioned'
    ).length;

    const avgResponse =
      total > 0 ? this.interactionHistory.reduce((sum, i) => sum + i.responseTimeMs, 0) / total : 0;

    // Find most active hour
    const hourCounts: Record<number, number> = {};
    this.interactionHistory.forEach((i) => {
      hourCounts[i.hour] = (hourCounts[i.hour] || 0) + 1;
    });
    const mostActiveHour = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '12';

    // Find most active day
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayCounts: Record<number, number> = {};
    this.interactionHistory.forEach((i) => {
      dayCounts[i.dayOfWeek] = (dayCounts[i.dayOfWeek] || 0) + 1;
    });
    const mostActiveDayNum = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '1';

    return {
      totalInteractions: total,
      openRate: total > 0 ? opened / total : 0,
      averageResponseTime: avgResponse,
      mostActiveHour: parseInt(mostActiveHour),
      mostActiveDay: dayNames[parseInt(mostActiveDayNum)] || 'Monday',
    };
  }

  /**
   * Batch similar notifications
   */
  public shouldBatchNotification(
    category: string,
    lastNotificationTime?: Date
  ): { shouldBatch: boolean; waitUntil?: Date } {
    if (!this.config.batchSimilarNotifications || !lastNotificationTime) {
      return { shouldBatch: false };
    }

    const now = new Date();
    const timeSinceLastMs = now.getTime() - lastNotificationTime.getTime();
    const batchWindowMs = this.config.batchWindowMinutes * 60 * 1000;

    if (timeSinceLastMs < batchWindowMs) {
      const waitUntil = new Date(lastNotificationTime.getTime() + batchWindowMs);
      return { shouldBatch: true, waitUntil };
    }

    return { shouldBatch: false };
  }

  /**
   * Reset learning data
   */
  public async resetLearning(): Promise<void> {
    this.interactionHistory = [];
    this.userProfile = this.getDefaultProfile();
    await AsyncStorage.multiRemove([INTERACTION_HISTORY_KEY, `${SMART_SCHEDULING_KEY}_profile`]);
  }

  private normalizeConfig(config: SmartSchedulingConfig): SmartSchedulingConfig {
    const start = this.normalizeHour(config.preferredDeliveryWindow.start);
    const end = this.normalizeHour(config.preferredDeliveryWindow.end);

    return {
      ...config,
      minInteractionsForLearning: Math.max(1, Math.floor(config.minInteractionsForLearning)),
      batchWindowMinutes: Math.max(1, Math.floor(config.batchWindowMinutes)),
      preferredDeliveryWindow: { start, end },
    };
  }

  private normalizeProfile(profile: UserBehaviorProfile): UserBehaviorProfile {
    return {
      ...this.getDefaultProfile(),
      ...profile,
      activeHours: this.normalizeHoursArray(
        profile.activeHours || this.getDefaultProfile().activeHours
      ),
      categoryPreferences: Object.fromEntries(
        Object.entries(profile.categoryPreferences || {}).map(([category, hours]) => [
          category,
          this.normalizeHoursArray(hours),
        ])
      ),
      quietHours: this.normalizeQuietHours(profile.quietHours || DEFAULT_QUIET_HOURS),
      lastUpdated: profile.lastUpdated || nowUTC(),
    };
  }

  private normalizeHour(value: number): number {
    if (!Number.isFinite(value)) {
      return 0;
    }

    const normalized = Math.floor(value) % 24;
    return normalized < 0 ? normalized + 24 : normalized;
  }

  private normalizeHoursArray(hours: number[]): number[] {
    return Array.from(new Set(hours.map((hour) => this.normalizeHour(hour)))).sort((a, b) => a - b);
  }

  private normalizeQuietHours(quietHours: { start: number; end: number }): {
    start: number;
    end: number;
  } {
    return {
      start: this.normalizeHour(quietHours.start),
      end: this.normalizeHour(quietHours.end),
    };
  }

  private getDeliveryWindowHours(): number[] {
    const { start, end } = this.config.preferredDeliveryWindow;
    const hours: number[] = [start];

    let current = start;
    while (current !== end) {
      current = (current + 1) % 24;
      hours.push(current);
      if (hours.length > 24) {
        break;
      }
    }

    return hours;
  }

  private findNextAllowedTime(from: Date, preferredHours?: number[]): Date {
    const deliveryHours = this.getDeliveryWindowHours();
    const normalizedPreferredHours =
      preferredHours && preferredHours.length > 0
        ? this.normalizeHoursArray(preferredHours)
        : undefined;

    for (let offset = 0; offset <= 72; offset++) {
      const candidate = new Date(from);
      candidate.setHours(from.getHours() + offset, from.getMinutes(), 0, 0);
      const hour = candidate.getHours();
      const matchesPreferred = !normalizedPreferredHours || normalizedPreferredHours.includes(hour);
      const matchesDeliveryWindow = deliveryHours.includes(hour);

      if (matchesPreferred && matchesDeliveryWindow && !this.isQuietHours(candidate)) {
        return candidate;
      }
    }

    return this.getQuietHoursEnd(from);
  }

  private async persistProfile(): Promise<void> {
    await AsyncStorage.setItem(`${SMART_SCHEDULING_KEY}_profile`, JSON.stringify(this.userProfile));
  }
}

export default SmartSchedulingService;
