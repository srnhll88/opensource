/**
 * ABTestingService.ts
 * A/B testing for notification content and delivery
 * Tests different variants to optimize engagement
 */

import { logger } from '../../shared/logger';

const log = logger.child('ABTestingService');

import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationContent, NotificationPriority } from '../types';

/**
 * Test variant
 */
export interface TestVariant {
  id: string;
  name: string;
  content: Partial<NotificationContent>;
  weight: number; // Probability weight (0-100)
}

/**
 * A/B Test configuration
 */
export interface ABTest {
  id: string;
  name: string;
  description?: string;
  variants: TestVariant[];
  targetCategory?: string;
  startDate: number;
  endDate?: number;
  isActive: boolean;
  winningVariant?: string;
}

/**
 * Test result metrics
 */
export interface TestMetrics {
  variantId: string;
  impressions: number;
  opened: number;
  actioned: number;
  dismissed: number;
  openRate: number;
  actionRate: number;
}

/**
 * User assignment
 */
interface UserAssignment {
  testId: string;
  variantId: string;
  assignedAt: number;
}

/**
 * Event record
 */
interface TestEvent {
  testId: string;
  variantId: string;
  notificationId: string;
  eventType: 'impression' | 'opened' | 'actioned' | 'dismissed';
  timestamp: number;
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  TESTS: '@abtest:tests',
  ASSIGNMENTS: '@abtest:assignments',
  EVENTS: '@abtest:events',
};

/**
 * ABTestingService - Manages notification A/B tests
 */
export class ABTestingService {
  private static instance: ABTestingService | null = null;
  private tests: Map<string, ABTest> = new Map();
  private assignments: Map<string, UserAssignment> = new Map();
  private events: TestEvent[] = [];
  private isInitialized: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ABTestingService {
    if (!ABTestingService.instance) {
      ABTestingService.instance = new ABTestingService();
    }
    return ABTestingService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load tests
      const testsJson = await AsyncStorage.getItem(STORAGE_KEYS.TESTS);
      if (testsJson) {
        const testsArray: ABTest[] = JSON.parse(testsJson);
        testsArray.forEach((test) => {
          this.tests.set(test.id, test);
        });
      }

      // Load assignments
      const assignmentsJson = await AsyncStorage.getItem(STORAGE_KEYS.ASSIGNMENTS);
      if (assignmentsJson) {
        const assignmentsArray: UserAssignment[] = JSON.parse(assignmentsJson);
        assignmentsArray.forEach((assignment) => {
          this.assignments.set(assignment.testId, assignment);
        });
      }

      // Load events
      const eventsJson = await AsyncStorage.getItem(STORAGE_KEYS.EVENTS);
      if (eventsJson) {
        this.events = JSON.parse(eventsJson);
        // Clean old events (older than 30 days)
        this.cleanOldEvents();
      }

      this.isInitialized = true;
      log.info('[ABTestingService] Initialized');
    } catch (error) {
      log.error('[ABTestingService] Initialization error:', error);
    }
  }

  /**
   * Create a new A/B test
   */
  public async createTest(
    name: string,
    variants: Omit<TestVariant, 'id'>[],
    options?: {
      description?: string;
      targetCategory?: string;
      endDate?: number;
    }
  ): Promise<ABTest> {
    const test: ABTest = {
      id: `test_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      name,
      description: options?.description,
      variants: variants.map((v, index) => ({
        ...v,
        id: `variant_${index}_${Math.random().toString(36).substring(2, 9)}`,
      })),
      targetCategory: options?.targetCategory,
      startDate: Date.now(),
      endDate: options?.endDate,
      isActive: true,
    };

    // Validate weights sum to ~100
    const totalWeight = test.variants.reduce((sum, v) => sum + v.weight, 0);
    if (totalWeight !== 100) {
      log.warn(`[ABTestingService] Variant weights sum to ${totalWeight}, not 100`);
    }

    this.tests.set(test.id, test);
    await this.saveTests();

    log.info('[ABTestingService] Created test:', test.id);
    return test;
  }

  /**
   * Get variant for notification
   */
  public getVariant(
    baseContent: NotificationContent,
    category?: string
  ): { content: NotificationContent; testId?: string; variantId?: string } {
    // Find applicable active test
    const activeTest = this.findApplicableTest(category);

    if (!activeTest) {
      return { content: baseContent };
    }

    // Get or assign variant for user
    let assignment = this.assignments.get(activeTest.id);

    if (!assignment) {
      // Assign variant based on weights
      const variant = this.selectVariantByWeight(activeTest.variants);
      assignment = {
        testId: activeTest.id,
        variantId: variant.id,
        assignedAt: Date.now(),
      };
      this.assignments.set(activeTest.id, assignment);
      this.saveAssignments();
    }

    // Get the assigned variant
    const variant = activeTest.variants.find((v) => v.id === assignment!.variantId);

    if (!variant) {
      return { content: baseContent };
    }

    // Merge variant content with base content
    const mergedContent: NotificationContent = {
      ...baseContent,
      ...variant.content,
      data: {
        ...baseContent.data,
        _abTestId: activeTest.id,
        _abVariantId: variant.id,
      },
    };

    return {
      content: mergedContent,
      testId: activeTest.id,
      variantId: variant.id,
    };
  }

  /**
   * Find applicable test for category
   */
  private findApplicableTest(category?: string): ABTest | undefined {
    const now = Date.now();

    for (const test of this.tests.values()) {
      if (!test.isActive) continue;
      if (test.endDate && test.endDate < now) continue;
      if (test.targetCategory && test.targetCategory !== category) continue;

      return test;
    }

    return undefined;
  }

  /**
   * Select variant by weight
   */
  private selectVariantByWeight(variants: TestVariant[]): TestVariant {
    if (variants.length === 0) {
      throw new Error('AB test requires at least one variant');
    }

    const totalWeight = variants.reduce((sum, v) => sum + v.weight, 0);
    let random = Math.random() * totalWeight;

    for (const variant of variants) {
      random -= variant.weight;
      if (random <= 0) {
        return variant;
      }
    }

    const fallbackVariant = variants[variants.length - 1] ?? variants[0];
    if (!fallbackVariant) {
      throw new Error('AB test requires at least one variant');
    }
    return fallbackVariant;
  }

  /**
   * Track impression
   */
  public async trackImpression(
    notificationId: string,
    testId: string,
    variantId: string
  ): Promise<void> {
    await this.trackEvent(notificationId, testId, variantId, 'impression');
  }

  /**
   * Track opened
   */
  public async trackOpened(
    notificationId: string,
    testId: string,
    variantId: string
  ): Promise<void> {
    await this.trackEvent(notificationId, testId, variantId, 'opened');
  }

  /**
   * Track actioned
   */
  public async trackActioned(
    notificationId: string,
    testId: string,
    variantId: string
  ): Promise<void> {
    await this.trackEvent(notificationId, testId, variantId, 'actioned');
  }

  /**
   * Track dismissed
   */
  public async trackDismissed(
    notificationId: string,
    testId: string,
    variantId: string
  ): Promise<void> {
    await this.trackEvent(notificationId, testId, variantId, 'dismissed');
  }

  /**
   * Track event
   */
  private async trackEvent(
    notificationId: string,
    testId: string,
    variantId: string,
    eventType: TestEvent['eventType']
  ): Promise<void> {
    const event: TestEvent = {
      testId,
      variantId,
      notificationId,
      eventType,
      timestamp: Date.now(),
    };

    this.events.push(event);

    // Limit events
    if (this.events.length > 10000) {
      this.events = this.events.slice(-10000);
    }

    await this.saveEvents();
  }

  /**
   * Get test metrics
   */
  public getTestMetrics(testId: string): TestMetrics[] {
    const test = this.tests.get(testId);
    if (!test) return [];

    const metrics: Map<string, TestMetrics> = new Map();

    // Initialize metrics for each variant
    test.variants.forEach((variant) => {
      metrics.set(variant.id, {
        variantId: variant.id,
        impressions: 0,
        opened: 0,
        actioned: 0,
        dismissed: 0,
        openRate: 0,
        actionRate: 0,
      });
    });

    // Count events
    this.events
      .filter((e) => e.testId === testId)
      .forEach((event) => {
        const metric = metrics.get(event.variantId);
        if (metric) {
          switch (event.eventType) {
            case 'impression':
              metric.impressions++;
              break;
            case 'opened':
              metric.opened++;
              break;
            case 'actioned':
              metric.actioned++;
              break;
            case 'dismissed':
              metric.dismissed++;
              break;
          }
        }
      });

    // Calculate rates
    metrics.forEach((metric) => {
      if (metric.impressions > 0) {
        metric.openRate = Math.round((metric.opened / metric.impressions) * 1000) / 10;
        metric.actionRate = Math.round((metric.actioned / metric.impressions) * 1000) / 10;
      }
    });

    return [...metrics.values()];
  }

  /**
   * Get winning variant
   */
  public getWinningVariant(testId: string): {
    variantId: string;
    confidence: number;
    metrics: TestMetrics;
  } | null {
    const metrics = this.getTestMetrics(testId);

    if (metrics.length === 0) return null;

    // Simple winner selection based on open rate
    // TODO: Implement statistical significance testing
    const winner = metrics.reduce((best, current) => {
      if (current.openRate > best.openRate) return current;
      return best;
    });

    // Calculate simple confidence (based on sample size)
    const totalImpressions = metrics.reduce((sum, m) => sum + m.impressions, 0);
    const confidence = Math.min(95, Math.floor((totalImpressions / 1000) * 100));

    return {
      variantId: winner.variantId,
      confidence,
      metrics: winner,
    };
  }

  /**
   * End test and set winner
   */
  public async endTest(testId: string): Promise<void> {
    const test = this.tests.get(testId);
    if (!test) return;

    test.isActive = false;
    test.endDate = Date.now();

    const winner = this.getWinningVariant(testId);
    if (winner) {
      test.winningVariant = winner.variantId;
    }

    await this.saveTests();
    log.info('[ABTestingService] Test ended:', testId);
  }

  /**
   * Get all tests
   */
  public getAllTests(): ABTest[] {
    return [...this.tests.values()];
  }

  /**
   * Get active tests
   */
  public getActiveTests(): ABTest[] {
    const now = Date.now();
    return [...this.tests.values()].filter(
      (test) => test.isActive && (!test.endDate || test.endDate > now)
    );
  }

  /**
   * Get test by ID
   */
  public getTest(testId: string): ABTest | undefined {
    return this.tests.get(testId);
  }

  /**
   * Delete test
   */
  public async deleteTest(testId: string): Promise<void> {
    this.tests.delete(testId);
    this.assignments.delete(testId);
    this.events = this.events.filter((e) => e.testId !== testId);

    await Promise.all([this.saveTests(), this.saveAssignments(), this.saveEvents()]);
    log.info('[ABTestingService] Test deleted:', testId);
  }

  /**
   * Clean old events
   */
  private cleanOldEvents(): void {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const originalLength = this.events.length;
    this.events = this.events.filter((e) => e.timestamp > thirtyDaysAgo);

    if (this.events.length < originalLength) {
      log.info(`[ABTestingService] Cleaned ${originalLength - this.events.length} old events`);
    }
  }

  /**
   * Get statistics
   */
  public getStats(): {
    totalTests: number;
    activeTests: number;
    totalEvents: number;
    totalAssignments: number;
  } {
    return {
      totalTests: this.tests.size,
      activeTests: this.getActiveTests().length,
      totalEvents: this.events.length,
      totalAssignments: this.assignments.size,
    };
  }

  /**
   * Save tests to storage
   */
  private async saveTests(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TESTS, JSON.stringify([...this.tests.values()]));
    } catch (error) {
      log.error('[ABTestingService] Save tests error:', error);
    }
  }

  /**
   * Save assignments to storage
   */
  private async saveAssignments(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.ASSIGNMENTS,
        JSON.stringify([...this.assignments.values()])
      );
    } catch (error) {
      log.error('[ABTestingService] Save assignments error:', error);
    }
  }

  /**
   * Save events to storage
   */
  private async saveEvents(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
    } catch (error) {
      log.error('[ABTestingService] Save events error:', error);
    }
  }

  /**
   * Reset all data
   */
  public async reset(): Promise<void> {
    this.tests.clear();
    this.assignments.clear();
    this.events = [];

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.TESTS,
      STORAGE_KEYS.ASSIGNMENTS,
      STORAGE_KEYS.EVENTS,
    ]);

    log.info('[ABTestingService] Reset complete');
  }
}

export default ABTestingService.getInstance();
