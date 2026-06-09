/**
 * @fileoverview Accessibility Announcer Utility
 * @module a11yAnnouncer
 */

import { announceAccessibility } from '../../hooks/accessibilityShared';

export type AnnouncementVisualType = 'info' | 'success' | 'warning' | 'error';

export type AnnouncementPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Announcement {
  id: string;
  message: string;
  priority: AnnouncementPriority;
  timestamp: Date;
  politeness: 'polite' | 'assertive';
  clearAfter?: number;
  duration?: number;
  type?: AnnouncementVisualType;
  icon?: string;
}

export class A11yAnnouncer {
  private static instance: A11yAnnouncer;
  private queue: Announcement[] = [];
  private isProcessing = false;
  private history: Announcement[] = [];
  private maxHistory = 50;
  private listeners: Map<string, (announcement: Announcement | null) => void> = new Map();

  static getInstance(): A11yAnnouncer {
    if (!A11yAnnouncer.instance) {
      A11yAnnouncer.instance = new A11yAnnouncer();
    }
    return A11yAnnouncer.instance;
  }

  /**
   * Announce a message with priority
   */
  announce(
    message: string,
    options?: {
      priority?: AnnouncementPriority;
      politeness?: 'polite' | 'assertive';
      clearAfter?: number;
      duration?: number;
      type?: AnnouncementVisualType;
      icon?: string;
      interrupt?: boolean;
    }
  ): string {
    const id = `announcement-${Date.now()}-${Math.random()}`;
    const announcement: Announcement = {
      id,
      message,
      priority: options?.priority || 'normal',
      politeness: options?.politeness || 'polite',
      timestamp: new Date(),
      clearAfter: options?.clearAfter,
      duration: options?.duration,
      type: options?.type,
      icon: options?.icon,
    };

    if (options?.interrupt) {
      this.clearQueue();
      this.queue.unshift(announcement);
    } else {
      this.insertByPriority(announcement);
    }

    this.process();
    return id;
  }

  /**
   * Insert announcement by priority
   */
  private insertByPriority(announcement: Announcement) {
    const priorityOrder: AnnouncementPriority[] = ['urgent', 'high', 'normal', 'low'];
    const priority = priorityOrder.indexOf(announcement.priority);

    const insertIndex = this.queue.findIndex((item) => {
      const itemPriority = priorityOrder.indexOf(item.priority);
      return itemPriority > priority;
    });

    if (insertIndex === -1) {
      this.queue.push(announcement);
    } else {
      this.queue.splice(insertIndex, 0, announcement);
    }
  }

  /**
   * Process the announcement queue
   */
  private async process() {
    if (this.isProcessing || this.queue.length === 0) return;

    this.isProcessing = true;
    const announcement = this.queue.shift()!;

    // Make the announcement
    announceAccessibility(announcement.message, {
      queue: announcement.politeness !== 'assertive',
    });

    // Add to history
    this.addToHistory(announcement);

    // Notify listeners
    this.notifyListeners(announcement);

    // Clear after delay if specified
    const announcementDuration = announcement.duration ?? announcement.clearAfter;

    if (announcementDuration) {
      setTimeout(() => {
        this.clearAnnouncement(announcement.id);
      }, announcementDuration);
    }

    // Delay before processing next (to avoid overlapping)
    const delay =
      announcement.duration ??
      announcement.clearAfter ??
      (announcement.politeness === 'assertive' ? 200 : 500);
    await new Promise((resolve) => setTimeout(resolve, delay));

    this.notifyListeners(null);
    this.isProcessing = false;
    this.process();
  }

  /**
   * Clear the announcement queue
   */
  clearQueue() {
    this.queue = [];
    this.notifyListeners(null);
  }

  /**
   * Clear a specific announcement
   */
  clearAnnouncement(id: string) {
    this.queue = this.queue.filter((a) => a.id !== id);
    if (this.queue.length === 0) {
      this.notifyListeners(null);
    }
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  /**
   * Get announcement history
   */
  getHistory(): Announcement[] {
    return [...this.history];
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.history = [];
  }

  /**
   * Add to history
   */
  private addToHistory(announcement: Announcement) {
    this.history.unshift(announcement);
    if (this.history.length > this.maxHistory) {
      this.history.pop();
    }
  }

  /**
   * Subscribe to announcements
   */
  subscribe(id: string, callback: (announcement: Announcement | null) => void): () => void {
    this.listeners.set(id, callback);
    return () => this.listeners.delete(id);
  }

  /**
   * Notify listeners
   */
  private notifyListeners(announcement: Announcement | null) {
    this.listeners.forEach((callback) => callback(announcement));
  }

  /**
   * Announce multiple messages in sequence
   */
  announceSequence(
    messages: string[],
    options?: {
      priority?: AnnouncementPriority;
      politeness?: 'polite' | 'assertive';
      delayBetween?: number;
    }
  ) {
    messages.forEach((message, index) => {
      setTimeout(
        () => {
          this.announce(message, options);
        },
        (options?.delayBetween || 1000) * index
      );
    });
  }

  /**
   * Announce with fallback
   */
  announceWithFallback(
    primary: string,
    fallback: string,
    condition: boolean,
    options?: {
      priority?: AnnouncementPriority;
      politeness?: 'polite' | 'assertive';
    }
  ) {
    const message = condition ? primary : fallback;
    return this.announce(message, options);
  }

  /**
   * Create formatted announcements
   */
  announceFormatted(
    template: string,
    values: Record<string, any>,
    options?: {
      priority?: AnnouncementPriority;
      politeness?: 'polite' | 'assertive';
    }
  ) {
    let message = template;
    Object.entries(values).forEach(([key, value]) => {
      message = message.replace(`{${key}}`, String(value));
    });
    return this.announce(message, options);
  }
}

// Singleton instance
const announcer = A11yAnnouncer.getInstance();

// Convenience functions
export const announce = (message: string, options?: any) => announcer.announce(message, options);

export const announceUrgent = (message: string) =>
  announcer.announce(message, { priority: 'urgent', politeness: 'assertive' });

export const announcePolite = (message: string) =>
  announcer.announce(message, { priority: 'normal', politeness: 'polite' });

export const clearAnnouncements = () => announcer.clearQueue();

export const getAnnouncementHistory = () => announcer.getHistory();

export default announcer;
