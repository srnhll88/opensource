/**
 * useHaptic - Haptic Feedback Hook
 */

import { useMemo } from 'react';
import {
  haptics,
  type HapticImpactType,
  type HapticNotificationType,
  type HapticType,
} from '../utils/haptics';
import type { HapticEventKey, HapticSequenceName } from '../tokens/haptics';

export const useHaptic = () => {
  return useMemo(
    () => ({
      trigger: (type: HapticType = 'medium') => {
        haptics.trigger(type);
      },
      impact: (type: HapticImpactType = 'medium') => {
        haptics.impact(type);
      },
      notification: (type: HapticNotificationType = 'success') => {
        haptics.notification(type);
      },
      event: (name: HapticEventKey) => {
        haptics.event(name);
      },
      sequence: (name: HapticSequenceName) => {
        haptics.sequence(name);
      },
      light: haptics.light,
      medium: haptics.medium,
      heavy: haptics.heavy,
      success: haptics.success,
      warning: haptics.warning,
      error: haptics.error,
      selection: haptics.selection,
    }),
    []
  );
};

export default useHaptic;
