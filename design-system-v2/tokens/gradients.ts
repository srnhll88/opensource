/**
 * Design System V2 - Premium Gradient System
 *
 * Aesthetic: Oceanic Depths — Cyan primary, Coral secondary.
 * Inspired by Linear, Vercel, Arc Browser, Apple visionOS.
 *
 * Design Philosophy:
 * - Bold, vibrant gradients for CTAs and hero sections
 * - Subtle depth gradients for surfaces and backgrounds
 * - Glassmorphism-ready transparency gradients
 * - Premium multi-stop gradients for premium moments
 *
 * @version 11.0.0 - Oceanic Depths Edition
 * @updated 2026-03-05
 */

import {
  accentPalette,
  baseColors,
  brandPalette,
  colorScales,
  gradientStopPalette,
  rgbChannels,
  semanticPalette,
} from './palette';

export type GradientTuple = readonly [string, string, ...string[]];

type RGBChannels = readonly [number, number, number];

function alpha(channels: RGBChannels, opacity: number): string {
  const [r, g, b] = channels;
  return `rgba(${r},${g},${b},${opacity})`;
}

// ============================================================================
// PRIMARY GRADIENTS - Oceanic Depths Cyan Based
// ============================================================================

export const primaryGradients = {
  /** Cyan main - Primary action gradient */
  cyan: [brandPalette.cyan, colorScales.cyan[400]] as const,

  /** Cyan deep - Rich cyan for premium buttons */
  cyanDeep: [brandPalette.cyanDark, brandPalette.cyan] as const,

  /** Cyan light - Soft luminous cyan */
  cyanLight: [colorScales.cyan[400], brandPalette.cyanLight] as const,

  /** Cyan to teal - Deep ocean blend */
  cyanTeal: [brandPalette.cyan, accentPalette.teal] as const,

  /** Cyan to blue - Cool depth gradient */
  cyanBlue: [brandPalette.cyan, accentPalette.blue] as const,

  /** Oceanic - Deep teal to cyan (signature) */
  oceanic: [colorScales.cyan[700], brandPalette.cyan, colorScales.cyan[400]] as const,

  /** Primary - Default primary gradient */
  primary: [brandPalette.cyanDark, brandPalette.cyan] as const,
} as const;

// ============================================================================
// SECONDARY GRADIENTS - Coral Based
// ============================================================================

export const secondaryGradients = {
  /** Coral main - Secondary action gradient */
  coral: [brandPalette.coral, gradientStopPalette.coral[400]] as const,

  /** Coral deep - Rich coral */
  coralDeep: [gradientStopPalette.coral[600], brandPalette.coral] as const,

  /** Sunset - Coral to orange (classic sunset) */
  sunset: [brandPalette.coral, gradientStopPalette.coral.orange] as const,

  /** Rose - Coral to rose pink */
  rose: [brandPalette.coral, accentPalette.rose] as const,

  /** Sunrise - Warm morning gradient */
  sunrise: [gradientStopPalette.coral[600], colorScales.amber[400]] as const,

  /** Peach - Soft coral gradient */
  peach: [gradientStopPalette.coral[400], gradientStopPalette.coral[300]] as const,
} as const;

// ============================================================================
// ACCENT GRADIENTS - Vibrant Colors
// ============================================================================

export const accentGradients = {
  /** Ocean - Deep blue to cyan */
  ocean: [accentPalette.blue, brandPalette.cyan] as const,

  /** Sky - Light blue gradient */
  sky: [gradientStopPalette.sky[400], gradientStopPalette.sky[300]] as const,

  /** Electric - Vibrant blue */
  electric: [colorScales.blue[600], semanticPalette.info] as const,

  /** Gold - Premium amber */
  gold: [colorScales.amber[600], colorScales.amber[400]] as const,

  /** Amber - Warm amber */
  amber: [semanticPalette.warning, colorScales.amber[300]] as const,

  /** Teal - Cool fresh */
  teal: [gradientStopPalette.teal[600], gradientStopPalette.teal[400]] as const,

  /** Cyan - Bright tech */
  cyan: [brandPalette.cyanDark, colorScales.cyan[400]] as const,

  /** Emerald - Success/nature */
  emerald: [colorScales.emerald[600], semanticPalette.success] as const,

  /** Violet - Purple accent */
  violet: [gradientStopPalette.violet[600], gradientStopPalette.violet[400]] as const,

  /** Fuchsia - Vibrant pink-purple */
  fuchsia: [gradientStopPalette.fuchsia[600], gradientStopPalette.fuchsia[400]] as const,

  /** Slate - Neutral cool */
  slate: [colorScales.slate[600], accentPalette.slate] as const,
} as const;

// ============================================================================
// PREMIUM GRADIENTS - Multi-stop, High Impact
// ============================================================================

export const premiumGradients = {
  /** Aurora - Ocean signature: cyan to teal to deep */
  aurora: [brandPalette.cyan, accentPalette.teal, gradientStopPalette.teal[600]] as const,

  /** AbyssalDepth - Midnight ocean to surface */
  abyssalDepth: [
    gradientStopPalette.ocean[950],
    gradientStopPalette.ocean[800],
    brandPalette.cyan,
  ] as const,

  /** NorthernLights - Cyan to blue to teal */
  northernLights: [colorScales.cyan[400], semanticPalette.info, accentPalette.teal] as const,

  /** SunsetBlend - Coral to orange to gold */
  sunsetBlend: [
    brandPalette.coral,
    gradientStopPalette.coral.orange,
    colorScales.amber[400],
  ] as const,

  /** CoralSunset - Secondary brand moment */
  coralSunset: [
    brandPalette.coral,
    gradientStopPalette.coral.sunset,
    gradientStopPalette.coral.orange,
  ] as const,

  /** Cosmic - Deep navy to violet */
  cosmic: [
    gradientStopPalette.ocean[950],
    gradientStopPalette.indigo[800],
    accentPalette.violet,
  ] as const,

  /** Fire - Warm intense gradient */
  fire: [colorScales.red[600], accentPalette.orange, colorScales.amber[400]] as const,

  /** Forest - Nature greens */
  forest: [colorScales.emerald[700], colorScales.emerald[600], semanticPalette.success] as const,

  /** Midnight - Deep ocean dark */
  midnight: [
    gradientStopPalette.ocean[900],
    gradientStopPalette.ocean[950],
    gradientStopPalette.ocean[850],
  ] as const,

  /** Dawn - Soft icy morning */
  dawn: [
    gradientStopPalette.cyan.pale,
    gradientStopPalette.cyan.soft,
    gradientStopPalette.cyan.mist,
  ] as const,

  /** Twilight - Deep ocean to purple */
  twilight: [
    gradientStopPalette.ocean[950],
    gradientStopPalette.indigo[950],
    gradientStopPalette.violet[950],
  ] as const,

  /** Holographic - Premium rainbow shimmer */
  holographic: [
    brandPalette.coral,
    colorScales.amber[400],
    semanticPalette.success,
    brandPalette.cyan,
    accentPalette.indigo,
  ] as const,
} as const;

// ============================================================================
// DARK GRADIENTS - Premium Dark Surfaces
// ============================================================================

export const darkGradients = {
  /** Zinc dark - Cool dark */
  zincDark: [gradientStopPalette.dark.zinc900, gradientStopPalette.dark.zinc950] as const,

  /** Slate dark - Premium dark */
  slateDark: [colorScales.slate[800], colorScales.slate[900]] as const,

  /** Near black - OLED friendly */
  midnight: [gradientStopPalette.dark.zinc950, baseColors.black] as const,

  /** Elevated dark - For cards on dark */
  elevated: [gradientStopPalette.dark.zinc800, gradientStopPalette.dark.zinc900] as const,

  /** Premium card - Dark card gradient */
  premiumCard: [gradientStopPalette.dark.neutral900, gradientStopPalette.dark.neutral950] as const,

  /** Stone dark - Warm dark */
  stoneDark: [gradientStopPalette.dark.stone900, gradientStopPalette.dark.stone950] as const,
} as const;

// ============================================================================
// SEMANTIC GRADIENTS - Status Colors
// ============================================================================

export const semanticGradients = {
  /** Success - Green gradient */
  success: [colorScales.emerald[600], semanticPalette.success] as const,

  /** Warning - Amber gradient */
  warning: [colorScales.amber[600], semanticPalette.warning] as const,

  /** Error - Red gradient */
  error: [colorScales.red[600], semanticPalette.error] as const,

  /** Info - Blue gradient */
  info: [colorScales.blue[600], semanticPalette.info] as const,
} as const;

// ============================================================================
// GLASS GRADIENTS - Glassmorphism
// ============================================================================

export const glassGradients = {
  /** Light glass overlay */
  glassLight: [alpha(rgbChannels.white, 0.2), alpha(rgbChannels.white, 0.05)] as const,

  /** Dark glass (Oceanic Depths - deep slate tint) */
  glassDark: [alpha(rgbChannels.cyanDark, 0.15), alpha(rgbChannels.cyanDark, 0.04)] as const,

  /** Frosted glass - More opacity */
  frosted: [alpha(rgbChannels.white, 0.3), alpha(rgbChannels.white, 0.1)] as const,

  /** Cyan glass - Primary brand tint */
  cyanGlass: [alpha(rgbChannels.cyan, 0.2), alpha(rgbChannels.cyan, 0.05)] as const,

  /** Coral glass - Secondary brand tint */
  coralGlass: [alpha(rgbChannels.coral, 0.15), alpha(rgbChannels.coral, 0.03)] as const,

  /** Emerald glass - Nature tint */
  emeraldGlass: [alpha(rgbChannels.emerald, 0.15), alpha(rgbChannels.emerald, 0.03)] as const,

  /** Border glass - For glass borders */
  borderGlass: [alpha(rgbChannels.white, 0.35), alpha(rgbChannels.white, 0.1)] as const,

  /** Glass default */
  glass: [alpha(rgbChannels.white, 0.2), alpha(rgbChannels.white, 0.05)] as const,
} as const;

// ============================================================================
// EFFECT GRADIENTS - Overlays & Effects
// ============================================================================

export const effectGradients = {
  /** Shimmer effect */
  shimmer: [
    alpha(rgbChannels.white, 0),
    alpha(rgbChannels.white, 0.3),
    alpha(rgbChannels.white, 0),
  ] as const,

  /** Fade to transparent (down) */
  fadeDown: [alpha(rgbChannels.black, 0), alpha(rgbChannels.black, 0.75)] as const,

  /** Fade to transparent (up) */
  fadeUp: [alpha(rgbChannels.black, 0.75), alpha(rgbChannels.black, 0)] as const,

  /** Scrim overlay - For images */
  scrim: [alpha(rgbChannels.black, 0), alpha(rgbChannels.black, 0.6)] as const,

  /** Vignette - Edge darkening */
  vignette: [alpha(rgbChannels.black, 0), alpha(rgbChannels.black, 0.4)] as const,

  /** Glow cyan (primary brand glow) */
  glowCyan: [alpha(rgbChannels.cyan, 0.6), alpha(rgbChannels.cyan, 0)] as const,

  /** Glow coral (secondary brand glow) */
  glowCoral: [alpha(rgbChannels.coral, 0.6), alpha(rgbChannels.coral, 0)] as const,

  /** Glow teal */
  glowTeal: [alpha(rgbChannels.teal, 0.5), alpha(rgbChannels.teal, 0)] as const,

  /** Glow emerald */
  glowEmerald: [alpha(rgbChannels.emerald, 0.5), alpha(rgbChannels.emerald, 0)] as const,
} as const;

// ============================================================================
// COMBINED GRADIENTS EXPORT
// ============================================================================

export const gradients = {
  // Primary (Oceanic Depths - Cyan)
  cyan: primaryGradients.cyan,
  cyanDeep: primaryGradients.cyanDeep,
  cyanLight: primaryGradients.cyanLight,
  cyanTeal: primaryGradients.cyanTeal,
  cyanBlue: primaryGradients.cyanBlue,
  oceanic: primaryGradients.oceanic,
  primary: primaryGradients.primary,
  // Secondary (coral)
  coral: secondaryGradients.coral,
  coralDeep: secondaryGradients.coralDeep,
  sunset: secondaryGradients.sunset,
  rose: secondaryGradients.rose,
  sunrise: secondaryGradients.sunrise,
  peach: secondaryGradients.peach,

  // Accents
  ocean: accentGradients.ocean,
  sky: accentGradients.sky,
  electric: accentGradients.electric,
  gold: accentGradients.gold,
  amber: accentGradients.amber,
  teal: accentGradients.teal,
  emerald: accentGradients.emerald,
  violet: accentGradients.violet,
  fuchsia: accentGradients.fuchsia,
  slate: accentGradients.slate,

  // Premium multi-stop
  aurora: premiumGradients.aurora,
  abyssalDepth: premiumGradients.abyssalDepth,
  northernLights: premiumGradients.northernLights,
  sunsetBlend: premiumGradients.sunsetBlend,
  coralSunset: premiumGradients.coralSunset,
  cosmic: premiumGradients.cosmic,
  fire: premiumGradients.fire,
  forest: premiumGradients.forest,
  midnight: premiumGradients.midnight,
  dawn: premiumGradients.dawn,
  twilight: premiumGradients.twilight,
  holographic: premiumGradients.holographic,

  // Dark surfaces
  zincDark: darkGradients.zincDark,
  slateDark: darkGradients.slateDark,
  midnightDark: darkGradients.midnight,
  elevated: darkGradients.elevated,
  premiumCard: darkGradients.premiumCard,
  stoneDark: darkGradients.stoneDark,

  // Semantic
  success: semanticGradients.success,
  warning: semanticGradients.warning,
  error: semanticGradients.error,
  info: semanticGradients.info,

  // Glass
  glass: glassGradients.glass,
  glassLight: glassGradients.glassLight,
  glassDark: glassGradients.glassDark,
  frosted: glassGradients.frosted,
  cyanGlass: glassGradients.cyanGlass,
  coralGlass: glassGradients.coralGlass,
  emeraldGlass: glassGradients.emeraldGlass,
  borderGlass: glassGradients.borderGlass,

  // Effects
  shimmer: effectGradients.shimmer,
  fadeDown: effectGradients.fadeDown,
  fadeUp: effectGradients.fadeUp,
  scrim: effectGradients.scrim,
  vignette: effectGradients.vignette,
  glowCyan: effectGradients.glowCyan,
  glowCoral: effectGradients.glowCoral,
  glowTeal: effectGradients.glowTeal,
  glowEmerald: effectGradients.glowEmerald,

  emeraldDeep: accentGradients.emerald,
  emeraldLight: [colorScales.emerald[400], colorScales.emerald[300]] as const,
  emeraldCyan: [semanticPalette.success, brandPalette.cyan] as const,
} as const;

// ============================================================================
// GRADIENT DIRECTIONS
// ============================================================================

export const gradientDirections = {
  /** Left to right */
  horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },

  /** Top to bottom */
  vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },

  /** Top-left to bottom-right */
  diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },

  /** Bottom-left to top-right */
  diagonalUp: { start: { x: 0, y: 1 }, end: { x: 1, y: 0 } },

  /** Bottom to top */
  verticalUp: { start: { x: 0.5, y: 1 }, end: { x: 0.5, y: 0 } },

  /** Right to left */
  horizontalReverse: { start: { x: 1, y: 0.5 }, end: { x: 0, y: 0.5 } },

  /** Radial from center */
  radial: { center: { x: 0.5, y: 0.5 } },

  /** Radial from top-left */
  radialTopLeft: { center: { x: 0.2, y: 0.2 } },

  /** Radial from bottom-right */
  radialBottomRight: { center: { x: 0.8, y: 0.8 } },
} as const;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get gradient colors by name
 */
export const getGradient = (name: GradientName): readonly string[] => {
  return gradients[name] || gradients.primary;
};

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeHexColor(color: string): string | null {
  if (!HEX_COLOR_REGEX.test(color)) return null;

  const raw = color.slice(1);
  if (raw.length === 3) {
    const [r = '', g = '', b = ''] = raw.split('');
    return `${r}${r}${g}${g}${b}${b}`;
  }
  if (raw.length === 8) {
    // Ignore alpha in #RRGGBBAA and keep RGB channels only.
    return raw.slice(0, 6);
  }
  return raw;
}

/**
 * Create custom gradient with opacity
 */
export const createGradientWithOpacity = (colors: readonly string[], opacity: number): string[] => {
  const normalizedOpacity = clamp(opacity, 0, 1);

  return colors.map((color) => {
    if (color.startsWith('rgba')) return color;
    const normalizedHex = normalizeHexColor(color);

    if (!normalizedHex) {
      return color;
    }

    const r = parseInt(normalizedHex.slice(0, 2), 16);
    const g = parseInt(normalizedHex.slice(2, 4), 16);
    const b = parseInt(normalizedHex.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${normalizedOpacity})`;
  });
};

// ============================================================================
// TYPES
// ============================================================================

export type GradientName = keyof typeof gradients;
export type GradientStops = GradientTuple;
export type PrimaryGradientName = keyof typeof primaryGradients;
export type SecondaryGradientName = keyof typeof secondaryGradients;
export type AccentGradientName = keyof typeof accentGradients;
export type DarkGradientName = keyof typeof darkGradients;
export type SemanticGradientName = keyof typeof semanticGradients;
export type GlassGradientName = keyof typeof glassGradients;
export type EffectGradientName = keyof typeof effectGradients;
export type PremiumGradientName = keyof typeof premiumGradients;
export type GradientDirection = keyof typeof gradientDirections;

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  gradients,
  primaryGradients,
  secondaryGradients,
  accentGradients,
  darkGradients,
  semanticGradients,
  glassGradients,
  effectGradients,
  premiumGradients,
  gradientDirections,
  getGradient,
  createGradientWithOpacity,
};
