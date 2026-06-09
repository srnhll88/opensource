/**
 * Design System V2 - useDesignTokens Hook
 *
 * Single hook to access all design tokens in one call.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * const { theme, isDark, spacing, borderRadius, colors } = useDesignTokens();
 * ```
 */

import { useMemo } from 'react';
import { useTheme } from '../theme';
import { iconSize, iconRoleSize, iconGap, iconContainer } from '../tokens';
import { getDensityTokens } from '../tokens';
import type { DensityMode } from '../tokens';
import { colorFor } from '../tokens';

export type DensityLevel = DensityMode;

export function useDesignTokens(density: DensityLevel = 'comfortable') {
  const { theme, themeName, themePreference, isDark, isLight, isOLED, isSystemTheme } = useTheme();

  return useMemo(() => {
    const densityTokens = getDensityTokens(density);
    const colorAliases = colorFor(theme);

    return {
      // Theme
      theme,
      themeName,
      themePreference,
      isDark,
      isLight,
      isOLED,
      isSystemTheme,

      // Spacing & Layout
      spacing: theme.spacing,
      space: theme.spacing,
      semanticSpacing: theme.semanticSpacing,
      borderRadius: theme.borderRadius,
      radii: theme.borderRadius,
      touchTargets: theme.touchTargets,
      avatarSizes: theme.avatarSizes,
      illustrationSizes: theme.illustrationSizes,
      breakpoints: theme.breakpoints,
      deviceCategories: theme.deviceCategories,

      // Colors
      colors: theme.colors,
      colorFor: colorAliases,

      // Typography
      typography: theme.typography,

      // Shadows
      shadows: theme.shadows,
      semanticShadows: theme.semanticShadows,
      coloredShadows: theme.coloredShadows,

      // Iconography
      iconSize,
      iconRoleSize,
      iconGap,
      iconContainer,

      // Motion & effects
      animations: theme.animations,
      opacity: theme.opacity,
      semanticOpacity: theme.semanticOpacity,
      zIndex: theme.zIndex,
      semanticZIndex: theme.semanticZIndex,
      borders: theme.borders,
      effects: theme.effects,

      // Density
      densityMode: density,
      density: densityTokens,
    };
  }, [density, isDark, isLight, isOLED, isSystemTheme, theme, themeName, themePreference]);
}

export default useDesignTokens;
