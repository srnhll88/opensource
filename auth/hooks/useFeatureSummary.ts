/**
 * Feature Summary Hook
 *
 * Provides lightweight stats for feature widget cards on the home screen.
 */

import { useQuery } from '@powersync/react';
import { useSupabaseAuth } from '../SupabaseAuthContext';
import { FEATURE_REGISTRY, type FeatureId } from '../constants/featureRegistry';

interface FeatureSummary {
  stats: { label: string; value: number }[];
  isLoading: boolean;
}

export function useFeatureSummary(featureId: FeatureId): FeatureSummary {
  const { user } = useSupabaseAuth();
  const feature = FEATURE_REGISTRY.find((f) => f.id === featureId);

  const { data, isLoading } = useQuery<Record<string, any>>(
    feature?.summaryQuery ?? 'SELECT 1',
    user?.id ? [user.id] : []
  );

  if (!feature || !data || data.length === 0) {
    return {
      stats: feature?.statLabels.map((label) => ({ label, value: 0 })) ?? [],
      isLoading,
    };
  }

  const row = data[0] ?? {};
  const values = Object.values(row).filter((v) => typeof v === 'number') as number[];
  const stats = feature.statLabels.map((label, i) => ({
    label,
    value: values[i] ?? 0,
  }));

  return { stats, isLoading };
}
