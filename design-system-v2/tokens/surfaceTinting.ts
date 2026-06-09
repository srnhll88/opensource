/**
 * Design System V2 — Surface Tinting & Dark Mode Elevation Model
 *
 * The problem with naive dark mode:
 * ──────────────────────────────────
 * Most apps just darken a surface for dark mode and call it a day.
 * Premium apps (Material You, Apple, Linear) understand that elevated
 * surfaces in dark mode cannot just have a shadow — there's no light
 * source visible on OLED screens. Instead, height is communicated through
 * PROGRESSIVE TINTING: the higher a surface, the more primary-color tint
 * is mixed into its background.
 *
 * How it works:
 * ─────────────
 * elevation-0 = base background (#070B1A)
 * elevation-1 = base + 3% cyan tint → visibly distinct
 * elevation-2 = base + 6% cyan tint
 * elevation-3 = base + 9% cyan tint
 * ... up to elevation-5 which = dark but noticeably elevated
 *
 * This creates a coherent depth hierarchy visible even on OLED screens
 * where actual shadow-light effects are not perceived.
 *
 * Light mode uses a parallel system:
 * elevation-0 = icy pearl white
 * elevation-1 = white + subtle depth shadow (no tint needed — shadows work)
 *
 * @version 1.0.0
 * @updated 2026-03-05
 */

import { tintedSurface, hexToOklch, oklchToHex, mixOklch } from './colorScience';
import { brandPalette, rgbChannels, surfacePalette } from './palette';

// ============================================================================
// ELEVATION TINT STRENGTHS
// ============================================================================

/**
 * How much primary color tint to add per elevation level in dark mode.
 * Range: 0 (no tint) → base background
 * These match Material Design 3's overlay opacities.
 */
export const DARK_ELEVATION_TINT_STRENGTHS = [
  0, // 0: Base — no tint
  0.036, // 1: Cards at rest
  0.06, // 2: Elevated cards, inputs
  0.09, // 3: Navigation bar, sticky headers
  0.12, // 4: Floating panels
  0.15, // 5: Modal/sheet surfaces
] as const;

export type ElevationTintLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type SurfaceMode = 'light' | 'dark';

// ============================================================================
// OCEANIC DEPTHS SURFACE COLORS
// ============================================================================

/** The darkest base background — what sits below everything */
const DARK_BASE = surfacePalette.darkBase;
/** Primary tint source — Oceanic Depths cyan */
const CYAN_TINT = brandPalette.cyan;
/** Light mode base */
const LIGHT_BASE = surfacePalette.lightBase;

// ============================================================================
// DARK MODE SURFACE TINTING ENGINE
// ============================================================================

/**
 * Compute the tinted dark surface color for a given elevation level.
 * The result is a hex color — pass directly to backgroundColor.
 *
 * @param level  ElevationTintLevel 0–5
 * @param tintColor  Override the tint source (default: Oceanic Depths cyan)
 * @param baseColor  Override the base dark surface (default: midnight)
 */
export function getDarkSurface(
  level: ElevationTintLevel,
  tintColor: string = CYAN_TINT,
  baseColor: string = DARK_BASE
): string {
  const strength = DARK_ELEVATION_TINT_STRENGTHS[level];
  if (strength === 0) return baseColor;
  return tintedSurface(baseColor, tintColor, strength);
}

/**
 * Compute a light mode surface color for a given elevation level.
 * Light mode uses very subtle lightness reduction (surfaces go slightly off-white).
 */
export function getLightSurface(level: ElevationTintLevel, baseColor: string = LIGHT_BASE): string {
  if (level === 0) return baseColor;
  const base = hexToOklch(baseColor);
  // Each level reduces lightness by a tiny amount (creates subtle depth)
  return oklchToHex(
    mixOklch(
      base,
      { l: Math.max(0.88, base.l - level * 0.022), c: base.c * 0.7, h: base.h },
      0.5 + level * 0.1
    )
  );
}

// ============================================================================
// PRE-COMPUTED SURFACE PALETTE
// ============================================================================

/**
 * All 6 dark-mode tinted surface colors, pre-computed for performance.
 * Import and use directly instead of calling getDarkSurface() at render time.
 */
export const darkSurfaces = {
  /** Deepest background — screen root */
  base: getDarkSurface(0),
  /** Cards, list rows — "floating 1dp" */
  raised: getDarkSurface(1),
  /** Elevated cards, focused inputs */
  elevated: getDarkSurface(2),
  /** Navigation bars, sticky elements */
  overlay: getDarkSurface(3),
  /** Floating panels, menus */
  float: getDarkSurface(4),
  /** Modals and sheets — highest surface */
  modal: getDarkSurface(5),
} as const;

export const lightSurfaces = {
  base: getLightSurface(0),
  raised: getLightSurface(1),
  elevated: getLightSurface(2),
  overlay: getLightSurface(3),
  float: getLightSurface(4),
  modal: getLightSurface(5),
} as const;

export const surfaceScales = {
  dark: darkSurfaces,
  light: lightSurfaces,
} as const;

// ============================================================================
// SEMANTIC SURFACE SELECTOR
// ============================================================================

export type SurfaceRole =
  | 'screen' // Screen root
  | 'card' // Card/list item
  | 'input' // Input field
  | 'nav' // Navigation bar
  | 'popover' // Popover/context menu
  | 'modal'; // Modal/bottom sheet

const ROLE_TO_LEVEL: Record<SurfaceRole, ElevationTintLevel> = {
  screen: 0,
  card: 1,
  input: 2,
  nav: 3,
  popover: 4,
  modal: 5,
};

type RGBChannels = readonly [number, number, number];

const withAlpha = (rgb: RGBChannels, alpha: number): string => {
  const [r, g, b] = rgb;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const surfaceStateTints = {
  dark: {
    pressed: withAlpha(rgbChannels.cyan, 0.07),
    hovered: withAlpha(rgbChannels.cyan, 0.04),
    selected: withAlpha(rgbChannels.cyan, 0.12),
  },
  light: {
    pressed: withAlpha(rgbChannels.black, 0.05),
    hovered: withAlpha(rgbChannels.black, 0.03),
    selected: withAlpha(rgbChannels.cyan, 0.08),
  },
} as const;

export type SurfaceStateName = keyof typeof surfaceStateTints.dark;

export const glassSurfaceIntensities = {
  subtle: { bgAlpha: 0.45, borderAlpha: 0.08 },
  medium: { bgAlpha: 0.65, borderAlpha: 0.15 },
  strong: { bgAlpha: 0.8, borderAlpha: 0.25 },
} as const;

export type GlassSurfaceIntensity = keyof typeof glassSurfaceIntensities;

/**
 * Get the correct surface background color for a semantic role.
 *
 * @example
 * backgroundColor: getSurface('card', isDark)
 */
export function getSurface(role: SurfaceRole, isDark: boolean): string {
  const level = ROLE_TO_LEVEL[role];
  return isDark ? getDarkSurface(level) : getLightSurface(level);
}

export function getSurfaceScale(isDark: boolean) {
  return surfaceScales[isDark ? 'dark' : 'light'];
}

// ============================================================================
// STATE TINTING (pressed / hovered / selected overlays)
// ============================================================================

/**
 * Generate a tinted pressed-state overlay color.
 * In light mode: subtle dark tint. In dark mode: subtle light/cyan tint.
 */
export function getPressedSurfaceTint(isDark: boolean): string {
  return surfaceStateTints[isDark ? 'dark' : 'light'].pressed;
}

export function getHoveredSurfaceTint(isDark: boolean): string {
  return surfaceStateTints[isDark ? 'dark' : 'light'].hovered;
}

export function getSelectedSurfaceTint(isDark: boolean): string {
  return surfaceStateTints[isDark ? 'dark' : 'light'].selected;
}

// ============================================================================
// GLASS SURFACE GENERATION
// ============================================================================

/**
 * Generate a glassmorphism surface configuration for a given role.
 * Returns backgroundColor + borderColor ready for StyleSheet use.
 */
export function getGlassSurface(isDark: boolean, intensity: GlassSurfaceIntensity = 'medium') {
  const { bgAlpha, borderAlpha } = glassSurfaceIntensities[intensity];

  if (isDark) {
    return {
      backgroundColor: withAlpha(rgbChannels.ocean950, bgAlpha),
      borderColor: withAlpha(rgbChannels.cyan, borderAlpha),
      borderWidth: 1,
    };
  }
  return {
    backgroundColor: withAlpha(rgbChannels.white, bgAlpha),
    borderColor: withAlpha(rgbChannels.white, borderAlpha + 0.2),
    borderWidth: 1,
  };
}

export default {
  getDarkSurface,
  getLightSurface,
  getSurface,
  getSurfaceScale,
  darkSurfaces,
  lightSurfaces,
  surfaceScales,
  surfaceStateTints,
  getPressedSurfaceTint,
  getHoveredSurfaceTint,
  getSelectedSurfaceTint,
  getGlassSurface,
  glassSurfaceIntensities,
  DARK_ELEVATION_TINT_STRENGTHS,
};
