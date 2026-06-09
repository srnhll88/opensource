/**
 * GroupingService.ts
 * Groups related notifications together
 * Implements Android notification stacking and iOS threading
 */

import { logger } from '../../shared/logger';

const log = logger.child('GroupingService');

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationContent } from '../types';

/**
 * Notification group configuration
 */
export interface NotificationGroup {
  id: string;
  key: string;
  title: string;
  category: string;
  notifications: GroupedNotification[];
  createdAt: number;
  updatedAt: number;
  isExpanded: boolean;
  summaryContent?: NotificationContent;
}

/**
 * Individual notification in a group
 */
export interface GroupedNotification {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  data?: Record<string, any>;
  isRead: boolean;
}

/**
 * Group summary for display
 */
export interface GroupSummary {
  groupKey: string;
  title: string;
  count: number;
  latestMessage: string;
  category: string;
}

/**
 * Grouping rules
 */
export interface GroupingRule {
  category: string;
  groupByField: string; // Field in notification data to group by
  maxPerGroup: number;
  summaryTemplate: string;
  autoCollapse: boolean;
  collapseAfter: number; // Number of notifications before auto-collapse
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  GROUPS: '@grouping:groups',
  RULES: '@grouping:rules',
};

/**
 * Default grouping rules
 */
const DEFAULT_RULES: GroupingRule[] = [
  {
    category: 'message',
    groupByField: 'conversationId',
    maxPerGroup: 10,
    summaryTemplate: '${count} new messages',
    autoCollapse: true,
    collapseAfter: 3,
  },
  {
    category: 'reminder',
    groupByField: 'category',
    maxPerGroup: 5,
    summaryTemplate: '${count} reminders',
    autoCollapse: true,
    collapseAfter: 3,
  },
  {
    category: 'task',
    groupByField: 'projectId',
    maxPerGroup: 10,
    summaryTemplate: '${count} task updates',
    autoCollapse: true,
    collapseAfter: 5,
  },
  {
    category: 'habit',
    groupByField: 'category',
    maxPerGroup: 8,
    summaryTemplate: '${count} habit reminders',
    autoCollapse: false,
    collapseAfter: 5,
  },
];

/**
 * GroupingService - Manages notification grouping
 */
export class GroupingService {
  private static instance: GroupingService | null = null;
  private groups: Map<string, NotificationGroup> = new Map();
  private rules: Map<string, GroupingRule> = new Map();
  private isInitialized: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): GroupingService {
    if (!GroupingService.instance) {
      GroupingService.instance = new GroupingService();
    }
    return GroupingService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load groups
      const groupsJson = await AsyncStorage.getItem(STORAGE_KEYS.GROUPS);
      if (groupsJson) {
        const groupsArray: NotificationGroup[] = JSON.parse(groupsJson);
        groupsArray.forEach((group) => {
          this.groups.set(group.key, group);
        });
      }

      // Load custom rules
      const rulesJson = await AsyncStorage.getItem(STORAGE_KEYS.RULES);
      if (rulesJson) {
        const rulesArray: GroupingRule[] = JSON.parse(rulesJson);
        rulesArray.forEach((rule) => {
          this.rules.set(rule.category, rule);
        });
      }

      // Add default rules if not customized
      DEFAULT_RULES.forEach((rule) => {
        if (!this.rules.has(rule.category)) {
          this.rules.set(rule.category, rule);
        }
      });

      // Clean old groups
      this.cleanOldGroups();

      this.isInitialized = true;
      log.info('[GroupingService] Initialized');
    } catch (error) {
      log.error('[GroupingService] Initialization error:', error);
    }
  }

  /**
   * Add notification to appropriate group
   */
  public async addToGroup(
    notificationId: string,
    content: NotificationContent,
    data?: Record<string, any>
  ): Promise<NotificationGroup | null> {
    const category = (data?.category || content.data?.category || 'default') as string;
    const rule = this.rules.get(category);

    if (!rule) {
      // No grouping rule for this category
      return null;
    }

    // Determine group key
    const groupByValue = data?.[rule.groupByField] || content.data?.[rule.groupByField];
    const groupKey = groupByValue ? `${category}_${groupByValue}` : `${category}_default`;

    // Get or create group
    let group = this.groups.get(groupKey);

    if (!group) {
      group = {
        id: `group_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        key: groupKey,
        title: content.title || category,
        category,
        notifications: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isExpanded: true,
      };
    }

    // Add notification to group
    const groupedNotification: GroupedNotification = {
      id: notificationId,
      title: content.title || '',
      body: content.body || '',
      timestamp: Date.now(),
      data,
      isRead: false,
    };

    group.notifications.push(groupedNotification);
    group.updatedAt = Date.now();

    // Enforce max per group
    if (group.notifications.length > rule.maxPerGroup) {
      group.notifications = group.notifications.slice(-rule.maxPerGroup);
    }

    // Auto-collapse if needed
    if (rule.autoCollapse && group.notifications.length >= rule.collapseAfter) {
      group.isExpanded = false;
      group.summaryContent = this.createSummaryContent(group, rule);
    }

    this.groups.set(groupKey, group);
    await this.saveGroups();

    return group;
  }

  /**
   * Create summary notification content
   */
  private createSummaryContent(group: NotificationGroup, rule: GroupingRule): NotificationContent {
    const count = group.notifications.length;
    const latestNotification = group.notifications[group.notifications.length - 1];

    // Replace template variables
    let summaryText = rule.summaryTemplate
      .replace('${count}', count.toString())
      .replace('${category}', group.category)
      .replace('${title}', group.title);

    return {
      title: group.title,
      body: summaryText,
      data: {
        groupKey: group.key,
        count,
        isGroupSummary: true,
        category: group.category,
      },
    };
  }

  /**
   * Get group by key
   */
  public getGroup(groupKey: string): NotificationGroup | undefined {
    return this.groups.get(groupKey);
  }

  /**
   * Get all groups
   */
  public getAllGroups(): NotificationGroup[] {
    return [...this.groups.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Get groups by category
   */
  public getGroupsByCategory(category: string): NotificationGroup[] {
    return [...this.groups.values()]
      .filter((g) => g.category === category)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Get group summaries
   */
  public getGroupSummaries(): GroupSummary[] {
    return [...this.groups.values()].map((group) => ({
      groupKey: group.key,
      title: group.title,
      count: group.notifications.length,
      latestMessage: group.notifications[group.notifications.length - 1]?.body || '',
      category: group.category,
    }));
  }

  /**
   * Expand group
   */
  public async expandGroup(groupKey: string): Promise<void> {
    const group = this.groups.get(groupKey);
    if (group) {
      group.isExpanded = true;
      await this.saveGroups();
    }
  }

  /**
   * Collapse group
   */
  public async collapseGroup(groupKey: string): Promise<void> {
    const group = this.groups.get(groupKey);
    if (group) {
      group.isExpanded = false;
      const rule = this.rules.get(group.category);
      if (rule) {
        group.summaryContent = this.createSummaryContent(group, rule);
      }
      await this.saveGroups();
    }
  }

  /**
   * Mark notification as read in group
   */
  public async markAsRead(groupKey: string, notificationId: string): Promise<void> {
    const group = this.groups.get(groupKey);
    if (group) {
      const notification = group.notifications.find((n) => n.id === notificationId);
      if (notification) {
        notification.isRead = true;
        await this.saveGroups();
      }
    }
  }

  /**
   * Mark all in group as read
   */
  public async markGroupAsRead(groupKey: string): Promise<void> {
    const group = this.groups.get(groupKey);
    if (group) {
      group.notifications.forEach((n) => (n.isRead = true));
      await this.saveGroups();
    }
  }

  /**
   * Remove notification from group
   */
  public async removeFromGroup(groupKey: string, notificationId: string): Promise<void> {
    const group = this.groups.get(groupKey);
    if (group) {
      group.notifications = group.notifications.filter((n) => n.id !== notificationId);

      if (group.notifications.length === 0) {
        this.groups.delete(groupKey);
      } else {
        group.updatedAt = Date.now();
      }

      await this.saveGroups();
    }
  }

  /**
   * Clear group
   */
  public async clearGroup(groupKey: string): Promise<void> {
    this.groups.delete(groupKey);
    await this.saveGroups();
    log.info(`[GroupingService] Cleared group: ${groupKey}`);
  }

  /**
   * Clear all groups
   */
  public async clearAllGroups(): Promise<void> {
    this.groups.clear();
    await AsyncStorage.removeItem(STORAGE_KEYS.GROUPS);
    log.info('[GroupingService] All groups cleared');
  }

  /**
   * Set custom grouping rule
   */
  public async setGroupingRule(rule: GroupingRule): Promise<void> {
    this.rules.set(rule.category, rule);
    await this.saveRules();
    log.info(`[GroupingService] Updated rule for: ${rule.category}`);
  }

  /**
   * Get grouping rule for category
   */
  public getGroupingRule(category: string): GroupingRule | undefined {
    return this.rules.get(category);
  }

  /**
   * Get Android notification group key
   */
  public getAndroidGroupKey(category: string, groupByValue?: string): string {
    return groupByValue ? `${category}_${groupByValue}` : category;
  }

  /**
   * Get iOS thread identifier
   */
  public getIOSThreadId(category: string, groupByValue?: string): string {
    return groupByValue ? `${category}-${groupByValue}` : category;
  }

  /**
   * Get unread count
   */
  public getUnreadCount(groupKey?: string): number {
    if (groupKey) {
      const group = this.groups.get(groupKey);
      return group ? group.notifications.filter((n) => !n.isRead).length : 0;
    }

    let total = 0;
    this.groups.forEach((group) => {
      total += group.notifications.filter((n) => !n.isRead).length;
    });
    return total;
  }

  /**
   * Get statistics
   */
  public getStats(): {
    totalGroups: number;
    totalNotifications: number;
    unreadCount: number;
    groupsByCategory: Record<string, number>;
  } {
    const groupsByCategory: Record<string, number> = {};
    let totalNotifications = 0;
    let unreadCount = 0;

    this.groups.forEach((group) => {
      groupsByCategory[group.category] = (groupsByCategory[group.category] || 0) + 1;
      totalNotifications += group.notifications.length;
      unreadCount += group.notifications.filter((n) => !n.isRead).length;
    });

    return {
      totalGroups: this.groups.size,
      totalNotifications,
      unreadCount,
      groupsByCategory,
    };
  }

  /**
   * Clean old groups (older than 7 days with all read)
   */
  private cleanOldGroups(): void {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const keysToDelete: string[] = [];

    this.groups.forEach((group, key) => {
      const allRead = group.notifications.every((n) => n.isRead);
      if (group.updatedAt < weekAgo && allRead) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => this.groups.delete(key));

    if (keysToDelete.length > 0) {
      log.info(`[GroupingService] Cleaned ${keysToDelete.length} old groups`);
    }
  }

  /**
   * Save groups to storage
   */
  private async saveGroups(): Promise<void> {
    try {
      const groupsArray = [...this.groups.values()];
      await AsyncStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groupsArray));
    } catch (error) {
      log.error('[GroupingService] Save groups error:', error);
    }
  }

  /**
   * Save rules to storage
   */
  private async saveRules(): Promise<void> {
    try {
      const rulesArray = [...this.rules.values()];
      await AsyncStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rulesArray));
    } catch (error) {
      log.error('[GroupingService] Save rules error:', error);
    }
  }
}

export default GroupingService.getInstance();
