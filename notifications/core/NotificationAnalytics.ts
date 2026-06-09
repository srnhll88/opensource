/**
 * NotificationAnalytics.ts
 * Analytics tracker for notification metrics and insights
 * Tracks notification performance, user engagement, and provides analytics data
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationAnalytics');

import {
  NotificationAnalyticsData,
  NotificationAnalyticsEvent,
  NotificationMetrics,
  SerializedNotificationMetrics,
  CategoryMetrics,
  PriorityMetrics,
  TimeBasedMetrics,
  AnalyticsTimeRange,
  NotificationCategory,
  NotificationPriority,
  ExportFormat,
} from '../types';
import { NotificationStorage } from './NotificationStorage';
import { getLocalDateOnly, nowUTC } from '../../localization';

/**
 * Default analytics configuration
 */
const DEFAULT_CONFIG = {
  MAX_EVENTS: 10000,
  RETENTION_DAYS: 90,
  BATCH_SIZE: 100,
};

/**
 * NotificationAnalytics - Comprehensive analytics tracker for notifications
 * Provides insights into notification performance and user engagement
 */
export class NotificationAnalytics {
  private static instance: NotificationAnalytics | null = null;
  private storage: NotificationStorage;
  private events: NotificationAnalyticsEvent[] = [];
  private metrics: NotificationMetrics;
  private isInitialized: boolean = false;
  private lastCleanup: Date = new Date();

  constructor() {
    this.storage = NotificationStorage.getInstance();
    this.metrics = this.createDefaultMetrics();
    this.initialize();
  }

  /**
   * Get singleton instance of NotificationAnalytics
   * @returns {NotificationAnalytics} The singleton instance
   */
  public static getInstance(): NotificationAnalytics {
    if (!NotificationAnalytics.instance) {
      NotificationAnalytics.instance = new NotificationAnalytics();
    }
    return NotificationAnalytics.instance;
  }

  /**
   * Initialize analytics tracker
   * @private
   */
  private async initialize(): Promise<void> {
    try {
      await this.loadAnalytics();
      await this.cleanupOldEvents();
      this.isInitialized = true;
      log.info('[NotificationAnalytics] Initialized successfully');
    } catch (error) {
      log.error('[NotificationAnalytics] Initialization error:', error);
    }
  }

  /**
   * Track notification sent event
   * @param {string} notificationId - The notification ID
   * @param {NotificationCategory} category - The notification category
   * @param {NotificationPriority} priority - The notification priority
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<void>}
   */
  public async trackNotificationSent(
    notificationId: string,
    category?: NotificationCategory,
    priority?: NotificationPriority,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const event: NotificationAnalyticsEvent = {
        id: `event_${Date.now()}_${Math.random()}`,
        notificationId,
        eventType: 'sent',
        timestamp: new Date(),
        category,
        priority,
        metadata,
      };

      await this.recordEvent(event);

      // Update metrics
      this.metrics.totalSent++;
      this.updateCategoryMetrics(category, 'sent');
      this.updatePriorityMetrics(priority, 'sent');

      log.info('[NotificationAnalytics] Tracked notification sent:', notificationId);
    } catch (error) {
      log.error('[NotificationAnalytics] Track sent error:', error);
    }
  }

  /**
   * Track notification delivered event
   * @param {string} notificationId - The notification ID
   * @param {NotificationCategory} category - The notification category
   * @param {NotificationPriority} priority - The notification priority
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<void>}
   */
  public async trackNotificationDelivered(
    notificationId: string,
    category?: NotificationCategory,
    priority?: NotificationPriority,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const event: NotificationAnalyticsEvent = {
        id: `event_${Date.now()}_${Math.random()}`,
        notificationId,
        eventType: 'delivered',
        timestamp: new Date(),
        category,
        priority,
        metadata,
      };

      await this.recordEvent(event);

      // Update metrics
      this.metrics.totalDelivered++;
      this.updateCategoryMetrics(category, 'delivered');
      this.updatePriorityMetrics(priority, 'delivered');

      // Calculate delivery rate
      this.metrics.deliveryRate = this.calculateRate(
        this.metrics.totalDelivered,
        this.metrics.totalSent
      );

      log.info('[NotificationAnalytics] Tracked notification delivered:', notificationId);
    } catch (error) {
      log.error('[NotificationAnalytics] Track delivered error:', error);
    }
  }

  /**
   * Track notification interaction event
   * @param {string} notificationId - The notification ID
   * @param {string} actionType - The type of interaction
   * @param {NotificationCategory} category - The notification category
   * @param {NotificationPriority} priority - The notification priority
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<void>}
   */
  public async trackNotificationInteracted(
    notificationId: string,
    actionType: string = 'tap',
    category?: NotificationCategory,
    priority?: NotificationPriority,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const event: NotificationAnalyticsEvent = {
        id: `event_${Date.now()}_${Math.random()}`,
        notificationId,
        eventType: 'interacted',
        timestamp: new Date(),
        category,
        priority,
        metadata: { ...metadata, actionType },
      };

      await this.recordEvent(event);

      // Update metrics
      this.metrics.totalInteracted++;
      this.updateCategoryMetrics(category, 'interacted');
      this.updatePriorityMetrics(priority, 'interacted');

      // Calculate interaction rate
      this.metrics.interactionRate = this.calculateRate(
        this.metrics.totalInteracted,
        this.metrics.totalDelivered
      );

      log.info('[NotificationAnalytics] Tracked notification interaction:', notificationId);
    } catch (error) {
      log.error('[NotificationAnalytics] Track interaction error:', error);
    }
  }

  /**
   * Track notification dismissed event
   * @param {string} notificationId - The notification ID
   * @param {NotificationCategory} category - The notification category
   * @param {NotificationPriority} priority - The notification priority
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<void>}
   */
  public async trackNotificationDismissed(
    notificationId: string,
    category?: NotificationCategory,
    priority?: NotificationPriority,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const event: NotificationAnalyticsEvent = {
        id: `event_${Date.now()}_${Math.random()}`,
        notificationId,
        eventType: 'dismissed',
        timestamp: new Date(),
        category,
        priority,
        metadata,
      };

      await this.recordEvent(event);

      // Update metrics
      this.metrics.totalDismissed++;
      this.updateCategoryMetrics(category, 'dismissed');
      this.updatePriorityMetrics(priority, 'dismissed');

      // Calculate dismissal rate
      this.metrics.dismissalRate = this.calculateRate(
        this.metrics.totalDismissed,
        this.metrics.totalDelivered
      );

      log.info('[NotificationAnalytics] Tracked notification dismissed:', notificationId);
    } catch (error) {
      log.error('[NotificationAnalytics] Track dismissed error:', error);
    }
  }

  /**
   * Track notification error event
   * @param {string} notificationId - The notification ID
   * @param {string} errorType - The type of error
   * @param {string} errorMessage - The error message
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<void>}
   */
  public async trackNotificationError(
    notificationId: string,
    errorType: string,
    errorMessage: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const event: NotificationAnalyticsEvent = {
        id: `event_${Date.now()}_${Math.random()}`,
        notificationId,
        eventType: 'error',
        timestamp: new Date(),
        metadata: {
          ...metadata,
          errorType,
          errorMessage,
        },
      };

      await this.recordEvent(event);

      // Update metrics
      this.metrics.totalErrors++;

      log.info('[NotificationAnalytics] Tracked notification error:', notificationId);
    } catch (error) {
      log.error('[NotificationAnalytics] Track error event error:', error);
    }
  }

  /**
   * Get current metrics
   * @returns {NotificationMetrics} Current notification metrics
   */
  public getMetrics(): NotificationMetrics {
    return { ...this.metrics };
  }

  /**
   * Get metrics by time range
   * @param {AnalyticsTimeRange} range - The time range
   * @returns {Promise<TimeBasedMetrics>} Time-based metrics
   */
  public async getMetricsByTimeRange(range: AnalyticsTimeRange): Promise<TimeBasedMetrics> {
    try {
      const startDate = this.getStartDateForRange(range);
      const endDate = new Date();

      const filteredEvents = this.events.filter((event) => {
        const eventDate = new Date(event.timestamp);
        return eventDate >= startDate && eventDate <= endDate;
      });

      const metrics: TimeBasedMetrics = {
        timeRange: range,
        startDate,
        endDate,
        totalSent: filteredEvents.filter((e) => e.eventType === 'sent').length,
        totalDelivered: filteredEvents.filter((e) => e.eventType === 'delivered').length,
        totalInteracted: filteredEvents.filter((e) => e.eventType === 'interacted').length,
        totalDismissed: filteredEvents.filter((e) => e.eventType === 'dismissed').length,
        totalErrors: filteredEvents.filter((e) => e.eventType === 'error').length,
      };

      // Calculate rates
      metrics.deliveryRate = this.calculateRate(metrics.totalDelivered, metrics.totalSent);
      metrics.interactionRate = this.calculateRate(metrics.totalInteracted, metrics.totalDelivered);
      metrics.dismissalRate = this.calculateRate(metrics.totalDismissed, metrics.totalDelivered);

      // Daily breakdown
      metrics.dailyBreakdown = this.calculateDailyBreakdown(filteredEvents);

      return metrics;
    } catch (error) {
      log.error('[NotificationAnalytics] Get metrics by time range error:', error);
      throw new Error(`Failed to get metrics by time range: ${error}`);
    }
  }

  /**
   * Get category metrics
   * @returns {CategoryMetrics[]} Array of category metrics
   */
  public getCategoryMetrics(): CategoryMetrics[] {
    return Array.from(this.metrics.byCategory.values());
  }

  /**
   * Get priority metrics
   * @returns {PriorityMetrics[]} Array of priority metrics
   */
  public getPriorityMetrics(): PriorityMetrics[] {
    return Array.from(this.metrics.byPriority.values());
  }

  /**
   * Get top performing notifications
   * @param {number} limit - Maximum number of results
   * @returns {Promise<Array>} Top performing notifications
   */
  public async getTopPerformingNotifications(limit: number = 10): Promise<any[]> {
    try {
      const notificationPerformance = new Map<string, any>();

      this.events.forEach((event) => {
        if (!notificationPerformance.has(event.notificationId)) {
          notificationPerformance.set(event.notificationId, {
            notificationId: event.notificationId,
            sent: 0,
            delivered: 0,
            interacted: 0,
            dismissed: 0,
            category: event.category,
            priority: event.priority,
          });
        }

        const perf = notificationPerformance.get(event.notificationId);

        switch (event.eventType) {
          case 'sent':
            perf.sent++;
            break;
          case 'delivered':
            perf.delivered++;
            break;
          case 'interacted':
            perf.interacted++;
            break;
          case 'dismissed':
            perf.dismissed++;
            break;
        }
      });

      // Calculate performance score
      const performances = Array.from(notificationPerformance.values()).map((perf) => ({
        ...perf,
        interactionRate: this.calculateRate(perf.interacted, perf.delivered),
        score: perf.interacted * 3 + perf.delivered * 2 - perf.dismissed * 1,
      }));

      // Sort by score and return top performers
      performances.sort((a, b) => b.score - a.score);

      return performances.slice(0, limit);
    } catch (error) {
      log.error('[NotificationAnalytics] Get top performing error:', error);
      return [];
    }
  }

  /**
   * Export analytics data
   * @param {ExportFormat} format - The export format
   * @returns {Promise<string>} Exported data as string
   */
  public async exportAnalytics(format: ExportFormat = 'json'): Promise<string> {
    try {
      const data = {
        exportDate: nowUTC(),
        metrics: this.metrics,
        events: this.events,
        categoryMetrics: this.getCategoryMetrics(),
        priorityMetrics: this.getPriorityMetrics(),
      };

      switch (format) {
        case 'json':
          return JSON.stringify(data, null, 2);

        case 'csv':
          return this.convertToCSV(data);

        default:
          throw new Error(`Unsupported export format: ${format}`);
      }
    } catch (error) {
      log.error('[NotificationAnalytics] Export analytics error:', error);
      throw new Error(`Failed to export analytics: ${error}`);
    }
  }

  /**
   * Reset analytics data
   * @returns {Promise<void>}
   */
  public async resetAnalytics(): Promise<void> {
    try {
      this.events = [];
      this.metrics = this.createDefaultMetrics();

      await this.saveAnalytics();

      log.info('[NotificationAnalytics] Analytics reset completed');
    } catch (error) {
      log.error('[NotificationAnalytics] Reset analytics error:', error);
      throw new Error(`Failed to reset analytics: ${error}`);
    }
  }

  /**
   * Clear old analytics data
   * @param {number} daysToKeep - Number of days to keep
   * @returns {Promise<void>}
   */
  public async clearOldAnalytics(
    daysToKeep: number = DEFAULT_CONFIG.RETENTION_DAYS
  ): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const originalCount = this.events.length;

      this.events = this.events.filter((event) => {
        const eventDate = new Date(event.timestamp);
        return eventDate > cutoffDate;
      });

      const removedCount = originalCount - this.events.length;

      if (removedCount > 0) {
        await this.recalculateMetrics();
        await this.saveAnalytics();

        log.info(`[NotificationAnalytics] Cleared ${removedCount} old events`);
      }
    } catch (error) {
      log.error('[NotificationAnalytics] Clear old analytics error:', error);
      throw new Error(`Failed to clear old analytics: ${error}`);
    }
  }

  /**
   * Record an analytics event
   * @private
   */
  private async recordEvent(event: NotificationAnalyticsEvent): Promise<void> {
    this.events.push(event);

    // Limit events array size
    if (this.events.length > DEFAULT_CONFIG.MAX_EVENTS) {
      this.events.shift(); // Remove oldest event
    }

    // Save in batches
    if (this.events.length % DEFAULT_CONFIG.BATCH_SIZE === 0) {
      await this.saveAnalytics();
    }

    // Periodic cleanup
    const hoursSinceCleanup = (Date.now() - this.lastCleanup.getTime()) / (1000 * 60 * 60);
    if (hoursSinceCleanup > 24) {
      await this.cleanupOldEvents();
      this.lastCleanup = new Date();
    }
  }

  /**
   * Update category metrics
   * @private
   */
  private updateCategoryMetrics(
    category: NotificationCategory | undefined,
    eventType: string
  ): void {
    if (!category) return;

    if (!this.metrics.byCategory.has(category)) {
      this.metrics.byCategory.set(category, {
        category,
        totalSent: 0,
        totalDelivered: 0,
        totalInteracted: 0,
        totalDismissed: 0,
        interactionRate: 0,
        dismissalRate: 0,
      });
    }

    const categoryMetrics = this.metrics.byCategory.get(category)!;

    switch (eventType) {
      case 'sent':
        categoryMetrics.totalSent++;
        break;
      case 'delivered':
        categoryMetrics.totalDelivered++;
        break;
      case 'interacted':
        categoryMetrics.totalInteracted++;
        categoryMetrics.interactionRate = this.calculateRate(
          categoryMetrics.totalInteracted,
          categoryMetrics.totalDelivered
        );
        break;
      case 'dismissed':
        categoryMetrics.totalDismissed++;
        categoryMetrics.dismissalRate = this.calculateRate(
          categoryMetrics.totalDismissed,
          categoryMetrics.totalDelivered
        );
        break;
    }
  }

  /**
   * Update priority metrics
   * @private
   */
  private updatePriorityMetrics(
    priority: NotificationPriority | undefined,
    eventType: string
  ): void {
    if (!priority) return;

    if (!this.metrics.byPriority.has(priority)) {
      this.metrics.byPriority.set(priority, {
        priority,
        totalSent: 0,
        totalDelivered: 0,
        totalInteracted: 0,
        totalDismissed: 0,
        interactionRate: 0,
        dismissalRate: 0,
      });
    }

    const priorityMetrics = this.metrics.byPriority.get(priority)!;

    switch (eventType) {
      case 'sent':
        priorityMetrics.totalSent++;
        break;
      case 'delivered':
        priorityMetrics.totalDelivered++;
        break;
      case 'interacted':
        priorityMetrics.totalInteracted++;
        priorityMetrics.interactionRate = this.calculateRate(
          priorityMetrics.totalInteracted,
          priorityMetrics.totalDelivered
        );
        break;
      case 'dismissed':
        priorityMetrics.totalDismissed++;
        priorityMetrics.dismissalRate = this.calculateRate(
          priorityMetrics.totalDismissed,
          priorityMetrics.totalDelivered
        );
        break;
    }
  }

  /**
   * Calculate rate percentage
   * @private
   */
  private calculateRate(numerator: number, denominator: number): number {
    if (denominator === 0) return 0;
    return Math.round((numerator / denominator) * 100);
  }

  /**
   * Get start date for time range
   * @private
   */
  private getStartDateForRange(range: AnalyticsTimeRange): Date {
    const now = new Date();
    const startDate = new Date();

    switch (range) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case 'all':
        startDate.setFullYear(2000); // Arbitrary old date
        break;
    }

    return startDate;
  }

  /**
   * Calculate daily breakdown
   * @private
   */
  private calculateDailyBreakdown(events: NotificationAnalyticsEvent[]): Map<string, any> {
    const dailyBreakdown = new Map<string, any>();

    events.forEach((event) => {
      const dateKey = getLocalDateOnly(new Date(event.timestamp));

      if (!dailyBreakdown.has(dateKey)) {
        dailyBreakdown.set(dateKey, {
          date: dateKey,
          sent: 0,
          delivered: 0,
          interacted: 0,
          dismissed: 0,
          errors: 0,
        });
      }

      const dayMetrics = dailyBreakdown.get(dateKey);

      switch (event.eventType) {
        case 'sent':
          dayMetrics.sent++;
          break;
        case 'delivered':
          dayMetrics.delivered++;
          break;
        case 'interacted':
          dayMetrics.interacted++;
          break;
        case 'dismissed':
          dayMetrics.dismissed++;
          break;
        case 'error':
          dayMetrics.errors++;
          break;
      }
    });

    return dailyBreakdown;
  }

  /**
   * Convert data to CSV format
   * @private
   */
  private convertToCSV(data: any): string {
    const csvLines: string[] = [];

    // Header
    csvLines.push('Metric,Value');

    // Overall metrics
    csvLines.push(`Total Sent,${data.metrics.totalSent}`);
    csvLines.push(`Total Delivered,${data.metrics.totalDelivered}`);
    csvLines.push(`Total Interacted,${data.metrics.totalInteracted}`);
    csvLines.push(`Total Dismissed,${data.metrics.totalDismissed}`);
    csvLines.push(`Total Errors,${data.metrics.totalErrors}`);
    csvLines.push(`Delivery Rate,${data.metrics.deliveryRate}%`);
    csvLines.push(`Interaction Rate,${data.metrics.interactionRate}%`);
    csvLines.push(`Dismissal Rate,${data.metrics.dismissalRate}%`);

    // Category breakdown
    csvLines.push('');
    csvLines.push('Category Metrics');
    csvLines.push('Category,Sent,Delivered,Interacted,Dismissed,Interaction Rate');

    data.categoryMetrics.forEach((metric: CategoryMetrics) => {
      csvLines.push(
        `${metric.category},${metric.totalSent},${metric.totalDelivered},${metric.totalInteracted},${metric.totalDismissed},${metric.interactionRate}%`
      );
    });

    return csvLines.join('\n');
  }

  /**
   * Create default metrics object
   * @private
   */
  private createDefaultMetrics(): NotificationMetrics {
    return {
      totalSent: 0,
      totalDelivered: 0,
      totalInteracted: 0,
      totalDismissed: 0,
      totalErrors: 0,
      deliveryRate: 0,
      interactionRate: 0,
      dismissalRate: 0,
      byCategory: new Map(),
      byPriority: new Map(),
      lastUpdated: new Date(),
    };
  }

  /**
   * Recalculate metrics from events
   * @private
   */
  private async recalculateMetrics(): Promise<void> {
    this.metrics = this.createDefaultMetrics();

    this.events.forEach((event) => {
      switch (event.eventType) {
        case 'sent':
          this.metrics.totalSent++;
          this.updateCategoryMetrics(event.category, 'sent');
          this.updatePriorityMetrics(event.priority, 'sent');
          break;
        case 'delivered':
          this.metrics.totalDelivered++;
          this.updateCategoryMetrics(event.category, 'delivered');
          this.updatePriorityMetrics(event.priority, 'delivered');
          break;
        case 'interacted':
          this.metrics.totalInteracted++;
          this.updateCategoryMetrics(event.category, 'interacted');
          this.updatePriorityMetrics(event.priority, 'interacted');
          break;
        case 'dismissed':
          this.metrics.totalDismissed++;
          this.updateCategoryMetrics(event.category, 'dismissed');
          this.updatePriorityMetrics(event.priority, 'dismissed');
          break;
        case 'error':
          this.metrics.totalErrors++;
          break;
      }
    });

    // Recalculate rates
    this.metrics.deliveryRate = this.calculateRate(
      this.metrics.totalDelivered,
      this.metrics.totalSent
    );
    this.metrics.interactionRate = this.calculateRate(
      this.metrics.totalInteracted,
      this.metrics.totalDelivered
    );
    this.metrics.dismissalRate = this.calculateRate(
      this.metrics.totalDismissed,
      this.metrics.totalDelivered
    );

    this.metrics.lastUpdated = new Date();
  }

  /**
   * Load analytics from storage
   * @private
   */
  private async loadAnalytics(): Promise<void> {
    try {
      const analyticsData = await this.storage.getAnalytics();

      if (analyticsData) {
        this.events = analyticsData.events || [];
        this.metrics = analyticsData.metrics
          ? this.deserializeMetrics(analyticsData.metrics)
          : this.createDefaultMetrics();
      }

      log.info('[NotificationAnalytics] Loaded analytics data');
    } catch (error) {
      log.error('[NotificationAnalytics] Load analytics error:', error);
    }
  }

  /**
   * Save analytics to storage
   * @private
   */
  private async saveAnalytics(): Promise<void> {
    try {
      const analyticsData: NotificationAnalyticsData = {
        events: this.events,
        metrics: this.serializeMetrics(),
      };

      await this.storage.saveAnalytics(analyticsData);

      log.info('[NotificationAnalytics] Saved analytics data');
    } catch (error) {
      log.error('[NotificationAnalytics] Save analytics error:', error);
    }
  }

  /**
   * Cleanup old events
   * @private
   */
  private async cleanupOldEvents(): Promise<void> {
    await this.clearOldAnalytics();
  }

  private deserializeMetrics(
    metrics: NotificationMetrics | SerializedNotificationMetrics
  ): NotificationMetrics {
    if (metrics.byCategory instanceof Map && metrics.byPriority instanceof Map) {
      return metrics as NotificationMetrics;
    }

    const serialized = metrics as SerializedNotificationMetrics;

    return {
      ...this.createDefaultMetrics(),
      ...serialized,
      byCategory: new Map(
        Object.entries(serialized.byCategory || {}).map(([category, value]) => [
          category as NotificationCategory,
          value,
        ])
      ),
      byPriority: new Map(
        Object.entries(serialized.byPriority || {}).map(([priority, value]) => [
          priority as NotificationPriority,
          value,
        ])
      ),
      lastUpdated: serialized.lastUpdated ? new Date(serialized.lastUpdated) : new Date(),
    };
  }

  private serializeMetrics(): SerializedNotificationMetrics {
    return {
      ...this.metrics,
      byCategory: Object.fromEntries(this.metrics.byCategory),
      byPriority: Object.fromEntries(this.metrics.byPriority),
    };
  }
}

// Export singleton instance
export default NotificationAnalytics.getInstance();
