import { useQuery } from '@powersync/react';
import { FlagKey, FlagValue } from './types';
import { DEFAULT_FLAGS } from './defaults';
import { useFlagOverridesStore } from './store';
import { FeatureFlagRow } from '../database/schema';

export function useFlag<K extends FlagKey>(key: K): FlagValue<K> {
  // 1. Local dev override (Zustand store backed by MMKV)
  const overrides = useFlagOverridesStore((state) => state.overrides);
  if (overrides[key] !== undefined) {
    return overrides[key] as FlagValue<K>;
  }

  // 2. Synced remote value from local SQLite (via PowerSync useQuery)
  const { data } = useQuery<FeatureFlagRow>('SELECT * FROM feature_flags WHERE id = ? LIMIT 1', [
    key,
  ]);

  const dbRow = data?.[0];
  if (dbRow && dbRow.value !== undefined) {
    try {
      // In Supabase migration, we stringify it (e.g. 'false' or '"Welcome..."')
      return JSON.parse(dbRow.value) as FlagValue<K>;
    } catch {
      // Fallback in case parsing fails
      return dbRow.value as unknown as FlagValue<K>;
    }
  }

  // 3. Default fallback in code
  return DEFAULT_FLAGS[key].defaultValue as FlagValue<K>;
}
