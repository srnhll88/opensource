/**
 * Design System V2 - Haptic Feedback Runtime
 *
 * Execution layer for semantic haptic tokens.
 */

import { logger } from '../../shared/logger';

const log = logger.child('haptics');

import * as ExpoHaptics from 'expo-haptics';
import { Platform } from 'react-native';
import {
  hapticEvents,
  hapticSequences,
  hapticWeightToExpo,
  type HapticEventKey,
  type HapticSequenceName,
  type ExpoHapticImpactStyle,
} from '../tokens/haptics';

export type HapticType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'
  | 'selection';

export type HapticImpactType = 'light' | 'medium' | 'heavy';
export type HapticNotificationType = 'success' | 'warning' | 'error';

const hapticErrorWarnings = new Set<string>();

function reportHapticFailure(action: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  const key = `${action}:${message}`;

  if (hapticErrorWarnings.has(key) && !__DEV__) {
    return;
  }

  hapticErrorWarnings.add(key);
  log.warn(`[haptics] ${action} failed`, error);
}

function executeHaptic(action: string, fn: () => Promise<unknown>): void {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    void fn().catch((error) => reportHapticFailure(action, error));
  } catch (error) {
    reportHapticFailure(action, error);
  }
}

function runImpact(style: ExpoHapticImpactStyle, action: string): void {
  const impactStyle =
    ExpoHaptics.ImpactFeedbackStyle[
      (style.charAt(0).toUpperCase() + style.slice(1)) as 'Light' | 'Medium' | 'Heavy'
    ];

  executeHaptic(action, () => ExpoHaptics.impactAsync(impactStyle));
}

function scheduleDelayed(callback: () => void, delayMs: number): void {
  if (delayMs <= 0) {
    callback();
    return;
  }

  setTimeout(callback, delayMs);
}

export const haptics = {
  trigger(type: HapticType): void {
    switch (type) {
      case 'light':
      case 'medium':
      case 'heavy':
        haptics.impact(type);
        return;
      case 'success':
      case 'warning':
      case 'error':
        haptics.notification(type);
        return;
      case 'selection':
        haptics.selection();
        return;
    }
  },

  impact(type: HapticImpactType = 'medium'): void {
    runImpact(type, `impact(${type})`);
  },

  notification(type: HapticNotificationType = 'success'): void {
    const notificationType =
      ExpoHaptics.NotificationFeedbackType[
        (type.charAt(0).toUpperCase() + type.slice(1)) as 'Success' | 'Warning' | 'Error'
      ];

    executeHaptic(`notification(${type})`, () => ExpoHaptics.notificationAsync(notificationType));
  },

  selection(): void {
    executeHaptic('selection', () => ExpoHaptics.selectionAsync());
  },

  event(name: HapticEventKey): void {
    const event = hapticEvents[name];
    if (!event) {
      return;
    }

    scheduleDelayed(
      () => runImpact(hapticWeightToExpo[event.weight], `event(${name})`),
      event.delayMs
    );
  },

  sequence(name: HapticSequenceName): void {
    const sequence = hapticSequences[name];
    if (!sequence) {
      return;
    }

    sequence.impulses.forEach((impulse, index) => {
      scheduleDelayed(
        () => runImpact(hapticWeightToExpo[impulse.weight], `sequence(${name})#${index}`),
        impulse.delayMs
      );
    });
  },

  light(): void {
    haptics.impact('light');
  },
  medium(): void {
    haptics.impact('medium');
  },
  heavy(): void {
    haptics.impact('heavy');
  },
  success(): void {
    haptics.notification('success');
  },
  warning(): void {
    haptics.notification('warning');
  },
  error(): void {
    haptics.notification('error');
  },
};

export function triggerHaptic(type: HapticType): void {
  haptics.trigger(type);
}

export function triggerHapticEvent(name: HapticEventKey): void {
  haptics.event(name);
}

export function triggerHapticSequence(name: HapticSequenceName): void {
  haptics.sequence(name);
}

export default haptics;
