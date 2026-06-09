/**
 * Query Performance Monitoring
 *
 * Tracks query execution times and logs slow queries to help identify bottlenecks.
 * Based on Postgres best practices for AI agents.
 */

import { nowUTC } from '../../localization';
import { logger } from '../../shared/logger';

const log = logger.child('QueryMonitor');

export interface QueryMetrics {
  name: string;
  duration: number;
  query: string;
  paramCount: number;
  timestamp: string;
}

export interface SlowQueryLog extends QueryMetrics {
  params?: any[];
  stackTrace?: string;
}

class QueryMonitorService {
  private static instance: QueryMonitorService;
  private slowQueryThreshold: number = 1000; // 1 second
  private enableLogging: boolean = true;
  private metrics: QueryMetrics[] = [];
  private maxMetricsSize: number = 1000;

  private constructor() {}

  static getInstance(): QueryMonitorService {
    if (!QueryMonitorService.instance) {
      QueryMonitorService.instance = new QueryMonitorService();
    }
    return QueryMonitorService.instance;
  }

  /**
   * Set the threshold for slow query warnings (in milliseconds)
   */
  setSlowQueryThreshold(ms: number): void {
    this.slowQueryThreshold = ms;
  }

  /**
   * Enable or disable query logging
   */
  setLogging(enabled: boolean): void {
    this.enableLogging = enabled;
  }

  /**
   * Measure query execution time and log if slow
   */
  async measureQuery<T>(
    queryName: string,
    query: string,
    params: any[],
    execute: () => Promise<T>
  ): Promise<T> {
    const start = performance.now();
    const timestamp = nowUTC();

    try {
      const result = await execute();
      const duration = performance.now() - start;

      // Record metrics
      this.recordMetric({
        name: queryName,
        duration,
        query: query.substring(0, 200), // Store first 200 chars
        paramCount: params.length,
        timestamp,
      });

      // Log slow queries
      if (duration > this.slowQueryThreshold && this.enableLogging) {
        this.logSlowQuery({
          name: queryName,
          duration,
          query: query.substring(0, 500),
          paramCount: params.length,
          timestamp,
          params: params.slice(0, 5), // First 5 params only
        });
      }

      return result;
    } catch (error) {
      const duration = performance.now() - start;

      // Log failed queries
      if (this.enableLogging) {
        log.error('❌ Query failed', {
          name: queryName,
          duration: `${duration.toFixed(2)}ms`,
          query: query.substring(0, 200),
          paramCount: params.length,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      throw error;
    }
  }

  /**
   * Record query metrics for analytics
   */
  private recordMetric(metric: QueryMetrics): void {
    this.metrics.push(metric);

    // Keep metrics size under control
    if (this.metrics.length > this.maxMetricsSize) {
      this.metrics = this.metrics.slice(-this.maxMetricsSize);
    }
  }

  /**
   * Log slow query with details
   */
  private logSlowQuery(slowLog: SlowQueryLog): void {
    log.warn('⚠️ Slow query detected', {
      name: slowLog.name,
      duration: `${slowLog.duration.toFixed(2)}ms`,
      threshold: `${this.slowQueryThreshold}ms`,
      query: slowLog.query,
      paramCount: slowLog.paramCount,
      params: slowLog.params,
      timestamp: slowLog.timestamp,
    });
  }

  /**
   * Get query statistics
   */
  getStatistics(): {
    totalQueries: number;
    averageDuration: number;
    slowestQuery: QueryMetrics | null;
    slowQueryCount: number;
    queryBreakdown: Record<string, { count: number; avgDuration: number }>;
  } {
    if (this.metrics.length === 0) {
      return {
        totalQueries: 0,
        averageDuration: 0,
        slowestQuery: null,
        slowQueryCount: 0,
        queryBreakdown: {},
      };
    }

    const totalDuration = this.metrics.reduce((sum, m) => sum + m.duration, 0);
    const averageDuration = totalDuration / this.metrics.length;
    const slowestQuery = this.metrics.reduce((slowest, current) =>
      current.duration > slowest.duration ? current : slowest
    );
    const slowQueryCount = this.metrics.filter((m) => m.duration > this.slowQueryThreshold).length;

    // Breakdown by query name
    const queryBreakdown: Record<string, { count: number; totalDuration: number }> = {};
    this.metrics.forEach((m) => {
      const bucket = queryBreakdown[m.name] ?? { count: 0, totalDuration: 0 };
      bucket.count++;
      bucket.totalDuration += m.duration;
      queryBreakdown[m.name] = bucket;
    });

    const breakdown: Record<string, { count: number; avgDuration: number }> = {};
    Object.entries(queryBreakdown).forEach(([name, stats]) => {
      breakdown[name] = {
        count: stats.count,
        avgDuration: stats.totalDuration / stats.count,
      };
    });

    return {
      totalQueries: this.metrics.length,
      averageDuration,
      slowestQuery,
      slowQueryCount,
      queryBreakdown: breakdown,
    };
  }

  /**
   * Get recent slow queries
   */
  getRecentSlowQueries(limit: number = 10): QueryMetrics[] {
    return this.metrics
      .filter((m) => m.duration > this.slowQueryThreshold)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, limit);
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics = [];
  }

  /**
   * Export metrics for analysis
   */
  exportMetrics(): QueryMetrics[] {
    return [...this.metrics];
  }
}

// Export singleton instance
export const queryMonitor = QueryMonitorService.getInstance();

/**
 * Decorator for measuring service methods
 * Use this to automatically track query performance
 */
export function measureQuery(queryName?: string) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;
    const name = queryName || `${target.constructor.name}.${propertyKey}`;

    descriptor.value = async function (...args: any[]) {
      const start = performance.now();

      try {
        const result = await originalMethod.apply(this, args);
        const duration = performance.now() - start;

        if (duration > queryMonitor['slowQueryThreshold']) {
          log.warn(`⚠️ Slow method: ${name} took ${duration.toFixed(2)}ms`);
        }

        return result;
      } catch (error) {
        const duration = performance.now() - start;
        log.error(`❌ Method failed: ${name} (${duration.toFixed(2)}ms)`, error);
        throw error;
      }
    };

    return descriptor;
  };
}
