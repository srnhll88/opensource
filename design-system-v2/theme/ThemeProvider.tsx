// audit-ignore PERF-NAV-001: theme reactivity hook is acceptable for this owner surface.
/**
 * Design System V2 - Unified Theme Provider
 *
 * THE SINGLE SOURCE OF TRUTH for theme management.
 * All components must use useTheme from this file.
 *
 * Features:
 * - Light, Dark, and OLED theme support
 * - Automatic system theme detection
 * - Theme persistence (AsyncStorage)
 * - Full access to all design tokens
 * - Type-safe theme access
 *
 * @version 3.0.0
 * @updated 2025-11-30
 */

import { logger } from '../../shared/logger';

const log = logger.child('ThemeProvider');

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from 'react';
import { Appearance, ColorSchemeName, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Theme, ThemeName, themes, defaultTheme, getOppositeTheme, themeNames } from './themes';

// ============================================================================
// CONSTANTS
// ============================================================================

const THEME_STORAGE_KEY = '@design_system_v2_theme';
const THEME_PREFERENCE_KEY = '@design_system_v2_preference';
const THEME_MIGRATION_KEY = '@design_system_v2_migration_v1'; // For one-time migrations

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type ThemePreference = 'light' | 'dark' | 'oled' | 'warmLight' | 'warmDark' | 'system';
const themePreferences = [...themeNames, 'system'] as const;

/**
 * Theme Context Value - returned by useTheme()
 */
export interface ThemeContextValue {
  // Full theme object (contains everything)
  theme: Theme;
  themeName: ThemeName;
  themePreference: ThemePreference;

  // Direct access shortcuts (same as theme.xxx)
  colors: Theme['colors'];
  spacing: Theme['spacing'];
  borderRadius: Theme['borderRadius'];
  typography: Theme['typography'];
  shadows: Theme['shadows'];
  touchTargets: Theme['touchTargets'];
  zIndex: Theme['zIndex'];
  opacity: Theme['opacity'];
  borders: Theme['borders'];
  effects: Theme['effects'];

  // Theme state
  isDark: boolean;
  isLight: boolean;
  isOLED: boolean;
  isSystemTheme: boolean;

  // Theme actions
  setTheme: (themeName: ThemeName) => Promise<void>;
  setThemePreference: (preference: ThemePreference) => Promise<void>;
  toggleTheme: () => Promise<void>;
  cycleTheme: () => Promise<void>;
}

export interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeName;
  initialPreference?: ThemePreference;
  disablePersistence?: boolean;
  onThemeChange?: (themeName: ThemeName) => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// ============================================================================
// THEME PROVIDER
// ============================================================================

// Timeout for theme loading to prevent black screen hangs
const THEME_LOAD_TIMEOUT = 3000; // 3 seconds max

function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && (themeNames as readonly string[]).includes(value);
}

function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (themePreferences as readonly string[]).includes(value);
}

function resolveThemePreference(
  preference: ThemePreference,
  colorScheme: ColorSchemeName
): ThemeName {
  return preference === 'system' ? getSystemTheme(colorScheme) : preference;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  initialTheme,
  initialPreference = 'system',
  disablePersistence = false,
  onThemeChange,
}) => {
  const systemColorScheme = useColorScheme();

  // 2025 FIX: Initialize theme based on system color scheme, not hardcoded 'light'
  // This ensures the app immediately shows the correct theme on first render
  const [themeName, setThemeNameState] = useState<ThemeName>(
    initialTheme || getSystemTheme(systemColorScheme)
  );
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(initialPreference);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  useEffect(() => {
    const loadThemePreference = async () => {
      if (disablePersistence) {
        return;
      }

      try {
        // 2025 FIX: One-time migration to reset to system theme
        // This fixes users who had 'light' saved and couldn't use system dark mode
        const migrationDone = await AsyncStorage.getItem(THEME_MIGRATION_KEY);
        if (!migrationDone) {
          log.info('[ThemeProvider] Running one-time migration to system theme');
          await Promise.all([
            AsyncStorage.removeItem(THEME_STORAGE_KEY),
            AsyncStorage.removeItem(THEME_PREFERENCE_KEY),
            AsyncStorage.setItem(THEME_MIGRATION_KEY, 'done'),
          ]);
          // After migration, use system theme
          setThemePreferenceState('system');
          setThemeNameState(getSystemTheme(systemColorScheme));
          return;
        }

        // 2025 FIX: Add timeout to prevent AsyncStorage hangs on emulator
        const loadPromise = Promise.all([
          AsyncStorage.getItem(THEME_PREFERENCE_KEY),
          AsyncStorage.getItem(THEME_STORAGE_KEY),
        ]);

        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const timeoutPromise = new Promise<[null, null]>((resolve) => {
          timeoutId = setTimeout(() => {
            log.warn('[ThemeProvider] Theme load timed out, using defaults');
            resolve([null, null]);
          }, THEME_LOAD_TIMEOUT);
        });

        const [savedPreference, savedTheme] = await Promise.race([loadPromise, timeoutPromise]);
        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        if (savedPreference) {
          if (isThemePreference(savedPreference)) {
            setThemePreferenceState(savedPreference);
            setThemeNameState(resolveThemePreference(savedPreference, systemColorScheme));
          }
        } else if (isThemeName(savedTheme)) {
          setThemeNameState(savedTheme);
          setThemePreferenceState(savedTheme);
        }
        // If nothing is saved, keep default 'system' preference (already set in state init)
      } catch (error) {
        log.error('[ThemeProvider] Failed to load theme:', error);
        // Continue with defaults - don't crash
      }
    };

    loadThemePreference();
  }, [disablePersistence, systemColorScheme]);

  // Listen for system theme changes via useColorScheme
  useEffect(() => {
    if (themePreference === 'system') {
      setThemeNameState(getSystemTheme(systemColorScheme));
    }
  }, [systemColorScheme, themePreference]);

  // 2025 FIX: Also add direct Appearance listener for more reliable system theme detection
  // useColorScheme sometimes doesn't update when app is backgrounded during theme change
  useEffect(() => {
    if (themePreference !== 'system') return;

    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      log.info('[ThemeProvider] System theme changed to:', colorScheme);
      setThemeNameState(getSystemTheme(colorScheme));
    });

    return () => {
      subscription?.remove?.();
    };
  }, [themePreference]);

  // ============================================================================
  // THEME ACTIONS
  // ============================================================================

  const setTheme = useCallback(
    async (newThemeName: ThemeName) => {
      try {
        setThemeNameState(newThemeName);
        setThemePreferenceState(newThemeName);

        if (!disablePersistence) {
          await Promise.all([
            AsyncStorage.setItem(THEME_STORAGE_KEY, newThemeName),
            AsyncStorage.setItem(THEME_PREFERENCE_KEY, newThemeName),
          ]);
        }

        onThemeChange?.(newThemeName);
      } catch (error) {
        log.error('[ThemeProvider] Failed to save theme:', error);
      }
    },
    [disablePersistence, onThemeChange]
  );

  const setThemePreference = useCallback(
    async (preference: ThemePreference) => {
      try {
        setThemePreferenceState(preference);

        const newThemeName = resolveThemePreference(preference, systemColorScheme);

        setThemeNameState(newThemeName);

        if (!disablePersistence) {
          await AsyncStorage.setItem(THEME_PREFERENCE_KEY, preference);
        }

        onThemeChange?.(newThemeName);
      } catch (error) {
        log.error('[ThemeProvider] Failed to save preference:', error);
      }
    },
    [systemColorScheme, disablePersistence, onThemeChange]
  );

  const toggleTheme = useCallback(async () => {
    const newTheme = getOppositeTheme(themeName);
    await setTheme(newTheme);
  }, [themeName, setTheme]);

  const cycleTheme = useCallback(async () => {
    const currentIndex = themeNames.indexOf(themeName);
    const nextIndex = (currentIndex + 1) % themeNames.length;
    await setTheme(themeNames[nextIndex] ?? themeNames[0]);
  }, [themeName, setTheme]);

  // ============================================================================
  // MEMOIZED VALUES
  // ============================================================================

  const theme = useMemo(() => {
    return themes[themeName] || defaultTheme;
  }, [themeName]);

  const isDark = theme.isDark;
  const isLight = !theme.isDark;
  const isOLED = themeName === 'oled';
  const isSystemTheme = themePreference === 'system';

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      // Full theme object
      theme,
      themeName,
      themePreference,

      // Direct access shortcuts
      colors: theme.colors,
      spacing: theme.spacing,
      borderRadius: theme.borderRadius,
      typography: theme.typography,
      shadows: theme.shadows,
      touchTargets: theme.touchTargets,
      zIndex: theme.zIndex,
      opacity: theme.opacity,
      borders: theme.borders,
      effects: theme.effects,

      // State
      isDark,
      isLight,
      isOLED,
      isSystemTheme,

      // Actions
      setTheme,
      setThemePreference,
      toggleTheme,
      cycleTheme,
    }),
    [
      theme,
      themeName,
      themePreference,
      isDark,
      isLight,
      isOLED,
      isSystemTheme,
      setTheme,
      setThemePreference,
      toggleTheme,
      cycleTheme,
    ]
  );

  // 2025 FIX: Always render children immediately with default theme
  // Theme will update seamlessly once loaded from storage
  // This prevents the black screen issue caused by returning null
  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};

// ============================================================================
// HOOKS
// ============================================================================

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error(
      'useTheme must be used within a ThemeProvider. ' +
        'Wrap your app with <ThemeProvider> from design-system-v2/theme'
    );
  }

  return context;
};

export const useThemedStyles = <T extends Record<string, any>>(
  createStyles: (theme: Theme) => T
): T => {
  const { theme } = useTheme();
  return useMemo(() => createStyles(theme), [theme, createStyles]);
};

export function withTheme<P extends { theme: Theme }>(
  Component: React.ComponentType<P>
): React.FC<Omit<P, 'theme'>> {
  const WrappedComponent: React.FC<Omit<P, 'theme'>> = (props) => {
    const { theme } = useTheme();
    return <Component {...(props as P)} theme={theme} />;
  };
  WrappedComponent.displayName = `withTheme(${Component.displayName || Component.name || 'Component'})`;
  return WrappedComponent;
}

// ============================================================================
// UTILITIES
// ============================================================================

function getSystemTheme(colorScheme: ColorSchemeName): ThemeName {
  return colorScheme === 'dark' ? 'dark' : 'light';
}

export const getStoredThemePreference = async (): Promise<ThemePreference | null> => {
  try {
    return (await AsyncStorage.getItem(THEME_PREFERENCE_KEY)) as ThemePreference | null;
  } catch {
    return null;
  }
};

export const getStoredThemeName = async (): Promise<ThemeName | null> => {
  try {
    return (await AsyncStorage.getItem(THEME_STORAGE_KEY)) as ThemeName | null;
  } catch {
    return null;
  }
};

export const clearThemeStorage = async (): Promise<void> => {
  try {
    await Promise.all([
      AsyncStorage.removeItem(THEME_STORAGE_KEY),
      AsyncStorage.removeItem(THEME_PREFERENCE_KEY),
    ]);
  } catch (error) {
    log.error('[ThemeProvider] Failed to clear storage:', error);
  }
};

// ============================================================================
// EXPORTS
// ============================================================================

export default ThemeProvider;
export type { Theme, ThemeName };
