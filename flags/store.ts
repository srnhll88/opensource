import { create } from 'zustand';
import { MMKV } from 'react-native-mmkv';
import { FlagKey, FlagValue } from './types';

const mmkv = new MMKV({ id: 'feature-flags-overrides' });

interface FlagOverridesStore {
  overrides: Record<string, any>;
  setOverride: <K extends FlagKey>(key: K, value: FlagValue<K> | undefined) => void;
  clearAllOverrides: () => void;
}

export const useFlagOverridesStore = create<FlagOverridesStore>((set) => {
  const getInitialOverrides = (): Record<string, any> => {
    const raw = mmkv.getString('overrides');
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        return {};
      }
    }
    return {};
  };

  return {
    overrides: getInitialOverrides(),
    setOverride: (key, value) => {
      set((state) => {
        const nextOverrides = { ...state.overrides };
        if (value === undefined) {
          delete nextOverrides[key];
        } else {
          nextOverrides[key] = value;
        }
        mmkv.set('overrides', JSON.stringify(nextOverrides));
        return { overrides: nextOverrides };
      });
    },
    clearAllOverrides: () => {
      mmkv.delete('overrides');
      set({ overrides: {} });
    },
  };
});
