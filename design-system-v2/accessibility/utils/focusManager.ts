/**
 * @fileoverview Advanced Focus Management Utility
 * @module focusManager
 */

import { findNodeHandle, AccessibilityInfo } from 'react-native';
import { RefObject } from 'react';
import { useCallback } from 'react';

export interface FocusableElement {
  id: string;
  ref: RefObject<any>;
  order?: number;
  group?: string;
  label?: string;
}

export class AdvancedFocusManager {
  private static instance: AdvancedFocusManager;
  private focusableElements: Map<string, FocusableElement> = new Map();
  private focusHistory: string[] = [];
  private maxHistory = 20;
  private focusGroups: Map<string, string[]> = new Map();
  private currentFocus: string | null = null;
  private trapStack: string[] = [];

  static getInstance(): AdvancedFocusManager {
    if (!AdvancedFocusManager.instance) {
      AdvancedFocusManager.instance = new AdvancedFocusManager();
    }
    return AdvancedFocusManager.instance;
  }

  /**
   * Register a focusable element
   */
  register(element: FocusableElement): () => void {
    this.focusableElements.set(element.id, element);

    if (element.group) {
      const group = this.focusGroups.get(element.group) || [];
      group.push(element.id);
      this.focusGroups.set(element.group, group);
    }

    return () => this.unregister(element.id);
  }

  /**
   * Unregister a focusable element
   */
  unregister(id: string) {
    const element = this.focusableElements.get(id);
    if (element?.group) {
      const group = this.focusGroups.get(element.group);
      if (group) {
        const index = group.indexOf(id);
        if (index > -1) {
          group.splice(index, 1);
        }
      }
    }
    this.focusableElements.delete(id);
  }

  /**
   * Focus an element by ID
   */
  focus(id: string, options?: { announce?: string; saveHistory?: boolean }) {
    const element = this.focusableElements.get(id);
    if (!element || !element.ref.current) return false;

    const handle = findNodeHandle(element.ref.current);
    if (handle) {
      AccessibilityInfo.setAccessibilityFocus(handle);

      if (options?.saveHistory !== false) {
        this.addToHistory(id);
      }

      this.currentFocus = id;

      if (options?.announce) {
        AccessibilityInfo.announceForAccessibility(options.announce);
      }

      return true;
    }

    return false;
  }

  /**
   * Move focus in a direction
   */
  moveFocus(
    direction: 'next' | 'previous' | 'first' | 'last',
    options?: { group?: string; wrap?: boolean }
  ) {
    const elements = this.getOrderedElements(options?.group);
    if (elements.length === 0) return;

    let targetIndex = 0;

    if (this.currentFocus) {
      const currentIndex = elements.findIndex((e) => e.id === this.currentFocus);
      if (currentIndex > -1) {
        switch (direction) {
          case 'next':
            targetIndex = currentIndex + 1;
            if (targetIndex >= elements.length) {
              targetIndex = options?.wrap ? 0 : elements.length - 1;
            }
            break;
          case 'previous':
            targetIndex = currentIndex - 1;
            if (targetIndex < 0) {
              targetIndex = options?.wrap ? elements.length - 1 : 0;
            }
            break;
          case 'first':
            targetIndex = 0;
            break;
          case 'last':
            targetIndex = elements.length - 1;
            break;
        }
      }
    } else {
      switch (direction) {
        case 'last':
          targetIndex = elements.length - 1;
          break;
        case 'previous':
          targetIndex = elements.length - 1;
          break;
      }
    }

    const target = elements[targetIndex];
    if (target) {
      this.focus(target.id);
    }
  }

  /**
   * Get ordered elements
   */
  private getOrderedElements(group?: string): FocusableElement[] {
    let elements: FocusableElement[] = [];

    if (group) {
      const groupIds = this.focusGroups.get(group) || [];
      elements = groupIds
        .map((id) => this.focusableElements.get(id))
        .filter(Boolean) as FocusableElement[];
    } else {
      elements = Array.from(this.focusableElements.values());
    }

    return elements.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  /**
   * Add to focus history
   */
  private addToHistory(id: string) {
    this.focusHistory.unshift(id);
    if (this.focusHistory.length > this.maxHistory) {
      this.focusHistory.pop();
    }
  }

  /**
   * Restore previous focus
   */
  restoreFocus(steps = 1): boolean {
    if (this.focusHistory.length <= steps) return false;

    const targetId = this.focusHistory[steps];
    if (!targetId) {
      return false;
    }
    return this.focus(targetId, { saveHistory: false });
  }

  /**
   * Trap focus within a group
   */
  trapFocus(group: string) {
    this.trapStack.push(group);
  }

  /**
   * Release focus trap
   */
  releaseTrap(): string | undefined {
    return this.trapStack.pop();
  }

  /**
   * Check if focus is trapped
   */
  isTrapped(): boolean {
    return this.trapStack.length > 0;
  }

  /**
   * Get current trap group
   */
  getCurrentTrap(): string | undefined {
    return this.trapStack[this.trapStack.length - 1];
  }

  /**
   * Find next focusable element
   */
  findNext(fromId: string, filter?: (element: FocusableElement) => boolean): string | null {
    const elements = this.getOrderedElements();
    const currentIndex = elements.findIndex((e) => e.id === fromId);

    if (currentIndex === -1) return null;

    for (let i = currentIndex + 1; i < elements.length; i++) {
      const element = elements[i];
      if (element && (!filter || filter(element))) {
        return element.id;
      }
    }

    return null;
  }

  /**
   * Find previous focusable element
   */
  findPrevious(fromId: string, filter?: (element: FocusableElement) => boolean): string | null {
    const elements = this.getOrderedElements();
    const currentIndex = elements.findIndex((e) => e.id === fromId);

    if (currentIndex === -1) return null;

    for (let i = currentIndex - 1; i >= 0; i--) {
      const element = elements[i];
      if (element && (!filter || filter(element))) {
        return element.id;
      }
    }

    return null;
  }

  /**
   * Focus first element in group
   */
  focusFirstInGroup(group: string): boolean {
    const groupIds = this.focusGroups.get(group);
    if (!groupIds || groupIds.length === 0) return false;

    const elements = groupIds
      .map((id) => this.focusableElements.get(id))
      .filter(Boolean) as FocusableElement[];

    const sorted = elements.sort((a, b) => (a.order || 0) - (b.order || 0));
    const first = sorted[0];
    if (first) {
      return this.focus(first.id);
    }

    return false;
  }

  /**
   * Clear focus history
   */
  clearHistory() {
    this.focusHistory = [];
  }

  /**
   * Get focus history
   */
  getHistory(): string[] {
    return [...this.focusHistory];
  }

  /**
   * Get current focus
   */
  getCurrentFocus(): string | null {
    return this.currentFocus;
  }

  /**
   * Get all registered elements
   */
  getAllElements(): FocusableElement[] {
    return Array.from(this.focusableElements.values());
  }

  /**
   * Get elements in group
   */
  getGroupElements(group: string): FocusableElement[] {
    const groupIds = this.focusGroups.get(group) || [];
    return groupIds
      .map((id) => this.focusableElements.get(id))
      .filter(Boolean) as FocusableElement[];
  }

  /**
   * Clear all registrations
   */
  clear() {
    this.focusableElements.clear();
    this.focusGroups.clear();
    this.focusHistory = [];
    this.currentFocus = null;
    this.trapStack = [];
  }
}

// Singleton instance
const focusManager = AdvancedFocusManager.getInstance();

// Convenience functions
export const registerFocusable = (element: FocusableElement) => focusManager.register(element);

export const focusElement = (id: string, options?: any) => focusManager.focus(id, options);

export const moveFocus = (direction: 'next' | 'previous' | 'first' | 'last', options?: any) =>
  focusManager.moveFocus(direction, options);

export const restorePreviousFocus = (steps?: number) => focusManager.restoreFocus(steps);

export const trapFocusInGroup = (group: string) => focusManager.trapFocus(group);

export const releaseFocusTrap = () => focusManager.releaseTrap();

export const useFocusManager = () => {
  const registerScope = useCallback((element: FocusableElement) => {
    return focusManager.register(element);
  }, []);

  const focusScope = useCallback(
    (id: string, options?: { announce?: string; saveHistory?: boolean }) => {
      return focusManager.focus(id, options);
    },
    []
  );

  const moveFocusInScope = useCallback(
    (
      direction: 'next' | 'previous' | 'first' | 'last',
      options?: { group?: string; wrap?: boolean }
    ) => focusManager.moveFocus(direction, options),
    []
  );

  return {
    registerScope,
    focusScope,
    moveFocus: moveFocusInScope,
    restoreFocus: focusManager.restoreFocus.bind(focusManager),
    trapFocus: focusManager.trapFocus.bind(focusManager),
    releaseFocusTrap: focusManager.releaseTrap.bind(focusManager),
    currentFocus: focusManager.getCurrentFocus(),
  };
};

export default focusManager;
