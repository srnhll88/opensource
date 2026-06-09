/**
 * Design System V2 - Elevation Recipes
 *
 * Semantic elevation helpers for unified depth across components.
 * Paired with the Oceanic Depths shadow system (v11.0.0).
 *
 * Six semantic levels map to the shadow scale:
 *   none   → shadows.none
 *   subtle → shadows.xs
 *   low    → shadows.sm
 *   raised → shadows.md
 *   floating → shadows.lg
 *   overlay  → shadows.xl
 *
 * @version 2.0.0
 */

import type { ViewStyle } from 'react-native';
import { coloredShadows, getShadowForMode, glassShadows, shadows } from './shadows';
import type { GlowColor } from './shadows';

export type ElevationLevel = 'none' | 'subtle' | 'low' | 'raised' | 'floating' | 'overlay';
export type ElevationIntent = 'surface' | 'interactive' | 'glass' | 'emphasis';
export type ElevationAccent = GlowColor;
export type ElevationGlowSize = keyof (typeof coloredShadows)[ElevationAccent];

export const elevationShadowMap: Record<ElevationLevel, keyof typeof shadows> = {
  none: 'none',
  subtle: 'xs',
  low: 'sm',
  raised: 'md',
  floating: 'lg',
  overlay: 'xl',
};

export const elevationGlassMap: Record<ElevationLevel, keyof typeof glassShadows> = {
  none: 'card',
  subtle: 'card',
  low: 'card',
  raised: 'elevated',
  floating: 'floating',
  overlay: 'sheet',
};

export const elevationGlowSizeMap: Record<ElevationLevel, ElevationGlowSize> = {
  none: 'sm',
  subtle: 'sm',
  low: 'sm',
  raised: 'md',
  floating: 'lg',
  overlay: 'xl',
};

/**
 * Get the canonical shadow style for a given elevation level, intent and accent.
 *
 * @param level     - Semantic elevation (none → overlay)
 * @param isDark    - Whether the current theme is dark mode
 * @param intent    - Visual purpose (surface / interactive / glass / emphasis)
 * @param accent    - Which colored glow to use for 'emphasis' intent
 */
export function getElevationRecipe(
  level: ElevationLevel,
  isDark: boolean,
  intent: ElevationIntent = 'surface',
  accent: ElevationAccent = 'primary'
): ViewStyle {
  if (level === 'none') return shadows.none;

  if (intent === 'glass') {
    return glassShadows[elevationGlassMap[level]] ?? glassShadows.card;
  }

  if (intent === 'emphasis') {
    const accentRecipe = coloredShadows[accent] ?? coloredShadows.primary;
    return accentRecipe[elevationGlowSizeMap[level]] ?? accentRecipe.md;
  }

  const baseLevel = elevationShadowMap[level];
  const baseShadow = getShadowForMode(baseLevel, isDark);

  if (intent === 'interactive') {
    // Boost opacity slightly to give interactive elements more presence
    return {
      ...baseShadow,
      shadowOpacity:
        typeof baseShadow.shadowOpacity === 'number' ? baseShadow.shadowOpacity * 1.2 : 0.06,
    };
  }

  return baseShadow;
}

/**
 * Convenience: get a colored glow for a specific accent without needing an elevation level.
 * Useful for active/selected states on buttons and cards.
 */
export function getGlowRecipe(
  accent: ElevationAccent = 'primary',
  size: 'sm' | 'md' | 'lg' | 'xl' = 'md'
): ViewStyle {
  return (coloredShadows[accent] ?? coloredShadows.primary)[size];
}

export default {
  elevationShadowMap,
  elevationGlassMap,
  elevationGlowSizeMap,
  getElevationRecipe,
  getGlowRecipe,
};
