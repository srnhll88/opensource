// audit-ignore PERF-NAV-001: theme reactivity hook is acceptable for this owner surface.
/**
 * useColorScheme - Reactive system color scheme detection
 *
 * Wraps React Native's useColorScheme with additional features:
 * - Stable value (debounced to prevent flicker during transitions)
 * - Override capability for manual theme control
 * - isDark/isLight convenience booleans
 *
 * @version 1.0.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

export type ColorScheme = 'light' | 'dark';

export interface UseColorSchemeResult {
  /** Current color scheme ('light' or 'dark') */
  colorScheme: ColorScheme;
  /** True when dark mode is active */
  isDark: boolean;
  /** True when light mode is active */
  isLight: boolean;
  /** The raw system preference (before override) */
  systemScheme: ColorScheme;
  /** Override the system scheme (null = follow system) */
  setOverride: (scheme: ColorScheme | null) => void;
  /** Clear any manual override and follow the system again */
  clearOverride: () => void;
  /** Whether we're using an override vs system preference */
  isOverridden: boolean;
  /** Current override value when one exists */
  override: ColorScheme | null;
}

/**
 * Enhanced color scheme hook with override support and stability.
 *
 * @param debounceMs - Debounce duration to prevent flicker (default 100ms)
 *
 * @example
 * const { colorScheme, isDark, setOverride } = useColorScheme();
 * // Follow system by default, allow manual override
 * setOverride('dark'); // Force dark mode
 * setOverride(null);   // Return to system preference
 */
export function useColorScheme(debounceMs: number = 100): UseColorSchemeResult {
  const systemSchemeRaw = useRNColorScheme();
  const systemScheme: ColorScheme = systemSchemeRaw === 'dark' ? 'dark' : 'light';

  const [override, setOverride] = useState<ColorScheme | null>(null);
  const [stableScheme, setStableScheme] = useState<ColorScheme>(systemScheme);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce system scheme changes to prevent flicker
  useEffect(() => {
    if (override !== null) return; // Don't react to system if overridden

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setStableScheme(systemScheme);
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [systemScheme, override, debounceMs]);

  // Apply override immediately (no debounce)
  useEffect(() => {
    if (override !== null) {
      setStableScheme(override);
    }
  }, [override]);

  const handleSetOverride = useCallback(
    (scheme: ColorScheme | null) => {
      setOverride(scheme);
      if (scheme === null) {
        setStableScheme(systemScheme);
      }
    },
    [systemScheme]
  );

  return {
    colorScheme: stableScheme,
    isDark: stableScheme === 'dark',
    isLight: stableScheme === 'light',
    systemScheme,
    setOverride: handleSetOverride,
    clearOverride: () => handleSetOverride(null),
    isOverridden: override !== null,
    override,
  };
}

export default useColorScheme;
