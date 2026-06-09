/**
 * Home Preferences Store
 *
 * Persisted Zustand store for home screen customization.
 * Includes customizable bottom tab preferences and section ordering.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FeatureId, FeatureRegistryItem } from '../constants/featureRegistry';
import { FEATURE_REGISTRY } from '../constants/featureRegistry';

export type GameId = string;

export interface WidgetPreference {
  id: FeatureId;
  visible: boolean;
  order: number;
}

export interface SectionVisibility {
  greeting: boolean;
  snapshot: boolean;
  quickActions: boolean;
  recentActivity: boolean;
  featureWidgets: boolean;
  favorites: boolean;
}

export type SpaceColorKey = FeatureRegistryItem['colorKey'] | 'interactive';

export interface SpacePreference {
  id: string;
  title: string;
  icon: string;
  colorKey: SpaceColorKey;
  featureIds: FeatureId[];
  order: number;
  builtIn?: boolean;
}

export type TabOptionId = FeatureId | 'spaces' | 'insights' | 'more';
export type HomeSectionId = keyof SectionVisibility;

export interface TabPreference {
  id: TabOptionId;
  icon: string;
  labelKey: string;
}

export const TAB_OPTIONS: TabPreference[] = [
  { id: 'spaces', icon: 'layout', labelKey: 'tabs.spaces' },
  { id: 'insights', icon: 'bar-chart-2', labelKey: 'tabs.insights' },
  ...FEATURE_REGISTRY.map((f) => ({
    id: f.id as TabOptionId,
    icon: f.icon,
    labelKey: `home.${f.id}.title`,
  })),
];

export const DEFAULT_TABS: TabPreference[] = [
  { id: 'spaces', icon: 'layout', labelKey: 'tabs.spaces' },
  { id: 'insights', icon: 'bar-chart-2', labelKey: 'tabs.insights' },
];

export const DEFAULT_SECTION_ORDER: HomeSectionId[] = [
  'greeting',
  'snapshot',
  'quickActions',
  'recentActivity',
  'featureWidgets',
  'favorites',
];

export const SPACE_ICON_OPTIONS = [
  'check-square',
  'activity',
  'dollar-sign',
  'home',
  'book-open',
  'package',
  'star',
  'heart',
  'zap',
  'compass',
  'grid',
] as const;

export const SPACE_COLOR_OPTIONS: SpaceColorKey[] = [
  'blue',
  'indigo',
  'success',
  'rose',
  'cyan',
  'gold',
  'error',
  'interactive',
  'warning',
];

// Starter spaces for new developers
export const DEFAULT_SPACES: SpacePreference[] = [
  {
    id: 'general',
    title: 'General',
    icon: 'grid',
    colorKey: 'interactive',
    featureIds: [],
    order: 0,
    builtIn: true,
  },
];

interface HomePreferencesState {
  widgetPreferences: WidgetPreference[];
  sectionVisibility: SectionVisibility;
  sectionOrder: HomeSectionId[];
  favoriteFeatures: FeatureId[];
  favoriteGames: GameId[];
  customTabs: TabPreference[];
  recentFeatures: FeatureId[];
  spaces: SpacePreference[];
}

interface HomePreferencesActions {
  toggleWidget: (id: FeatureId) => void;
  reorderWidgets: (newOrder: WidgetPreference[]) => void;
  toggleSection: (section: keyof SectionVisibility) => void;
  setSectionOrder: (order: HomeSectionId[]) => void;
  moveSection: (section: HomeSectionId, direction: 'up' | 'down') => void;
  toggleFavoriteFeature: (id: FeatureId) => void;
  toggleFavoriteGame: (id: GameId) => void;
  setCustomTabs: (tabs: TabPreference[]) => void;
  setTabAtIndex: (index: number, tab: TabPreference) => void;
  resetTabs: () => void;
  resetDefaults: () => void;
  setRecentFeatures: (features: FeatureId[]) => void;
  setSpaces: (spaces: SpacePreference[]) => void;
  addSpace: () => string;
  updateSpace: (
    id: string,
    patch: Partial<Pick<SpacePreference, 'title' | 'icon' | 'colorKey' | 'featureIds'>>
  ) => void;
  moveSpace: (id: string, direction: 'up' | 'down') => void;
  toggleSpaceFeature: (spaceId: string, featureId: FeatureId) => void;
  deleteSpace: (id: string) => void;
  resetSpaces: () => void;
}

const defaultSectionVisibility: SectionVisibility = {
  greeting: true,
  snapshot: true,
  quickActions: true,
  recentActivity: true,
  featureWidgets: true,
  favorites: true,
};

const initialState: HomePreferencesState = {
  widgetPreferences: [],
  sectionVisibility: defaultSectionVisibility,
  sectionOrder: DEFAULT_SECTION_ORDER,
  favoriteFeatures: [],
  favoriteGames: [],
  customTabs: DEFAULT_TABS,
  recentFeatures: [],
  spaces: DEFAULT_SPACES,
};

export const useHomePreferencesStore = create<HomePreferencesState & HomePreferencesActions>()(
  persist(
    (set) => ({
      ...initialState,

      toggleWidget: (id) =>
        set((state) => ({
          widgetPreferences: state.widgetPreferences.map((w) =>
            w.id === id ? { ...w, visible: !w.visible } : w
          ),
        })),

      reorderWidgets: (newOrder) => set({ widgetPreferences: newOrder }),

      toggleSection: (section) =>
        set((state) => ({
          sectionVisibility: {
            ...state.sectionVisibility,
            [section]: !state.sectionVisibility[section],
          },
        })),

      setSectionOrder: (order) => set({ sectionOrder: order }),

      moveSection: (section, direction) =>
        set((state) => {
          const idx = state.sectionOrder.indexOf(section);
          if (idx < 0) return {};
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= state.sectionOrder.length) return {};
          const order = [...state.sectionOrder];
          const temp = order[idx]!;
          order[idx] = order[targetIdx]!;
          order[targetIdx] = temp;
          return { sectionOrder: order };
        }),

      toggleFavoriteFeature: (id) =>
        set((state) => ({
          favoriteFeatures: state.favoriteFeatures.includes(id)
            ? state.favoriteFeatures.filter((f) => f !== id)
            : [...state.favoriteFeatures, id],
        })),

      toggleFavoriteGame: (id) =>
        set((state) => ({
          favoriteGames: state.favoriteGames.includes(id)
            ? state.favoriteGames.filter((g) => g !== id)
            : [...state.favoriteGames, id],
        })),

      setCustomTabs: (tabs) => set({ customTabs: tabs }),

      setTabAtIndex: (index, tab) =>
        set((state) => {
          if (index < 0 || index >= state.customTabs.length) return {};
          const customTabs = [...state.customTabs];
          customTabs[index] = tab;
          return { customTabs };
        }),

      resetTabs: () => set({ customTabs: DEFAULT_TABS }),

      setRecentFeatures: (features) => set({ recentFeatures: features }),

      setSpaces: (spaces) => set({ spaces }),

      addSpace: () => {
        const id = `space-${Date.now()}`;
        set((state) => ({
          spaces: [
            ...state.spaces,
            {
              id,
              title: 'New Space',
              icon: 'star',
              colorKey: 'interactive',
              featureIds: [],
              order: state.spaces.length,
            },
          ],
        }));
        return id;
      },

      updateSpace: (id, patch) =>
        set((state) => ({
          spaces: state.spaces.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        })),

      moveSpace: (id, direction) =>
        set((state) => {
          const idx = state.spaces.findIndex((s) => s.id === id);
          if (idx < 0) return {};
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= state.spaces.length) return {};
          const spaces = [...state.spaces];
          const temp = spaces[idx]!;
          spaces[idx] = spaces[targetIdx]!;
          spaces[targetIdx] = temp;
          return { spaces };
        }),

      toggleSpaceFeature: (spaceId, featureId) =>
        set((state) => ({
          spaces: state.spaces.map((s) => {
            if (s.id !== spaceId) return s;
            const featureIds = s.featureIds.includes(featureId)
              ? s.featureIds.filter((fid) => fid !== featureId)
              : [...s.featureIds, featureId];
            return { ...s, featureIds };
          }),
        })),

      deleteSpace: (id) =>
        set((state) => ({
          spaces: state.spaces.filter((s) => s.id !== id || s.builtIn),
        })),

      resetSpaces: () => set({ spaces: DEFAULT_SPACES }),

      resetDefaults: () =>
        set({
          widgetPreferences: [],
          sectionVisibility: defaultSectionVisibility,
          sectionOrder: DEFAULT_SECTION_ORDER,
          customTabs: DEFAULT_TABS,
          spaces: DEFAULT_SPACES,
          favoriteFeatures: [],
          favoriteGames: [],
          recentFeatures: [],
        }),
    }),
    {
      name: 'home-preferences',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
