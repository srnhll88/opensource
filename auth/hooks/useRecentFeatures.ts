/**
 * Recent Features Hook
 *
 * Tracks recently used features for the Features screen.
 * Persisted via Zustand + AsyncStorage in homePreferencesStore.
 */

import { useCallback } from 'react';
import { useHomePreferencesStore } from '../stores/homePreferencesStore';
import type { FeatureId } from '../constants/featureRegistry';

const MAX_RECENT = 5;

export function useRecentFeatures() {
  const recentFeatures = useHomePreferencesStore((s) => s.recentFeatures ?? []);
  const setRecentFeatures = useHomePreferencesStore((s) => s.setRecentFeatures);

  const trackFeature = useCallback(
    (id: FeatureId) => {
      const current = useHomePreferencesStore.getState().recentFeatures ?? [];
      const filtered = current.filter((f) => f !== id);
      const updated = [id, ...filtered].slice(0, MAX_RECENT);
      setRecentFeatures(updated);
    },
    [setRecentFeatures]
  );

  return { recentFeatures, trackFeature };
}
