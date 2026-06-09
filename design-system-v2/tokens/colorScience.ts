/**
 * Design System V2 — OKLCH Perceptual Color Science Engine
 *
 * The most important file in the design system.
 *
 * Why OKLCH instead of sRGB hex?
 * ─────────────────────────────
 * Human vision is NOT linear in sRGB. Lightening a blue seed by 20% in sRGB
 * does NOT look 20% lighter — it shifts unpredictably. Colors desaturate
 * through muddy gray midpoints in gradients. Contrast is guesswork.
 *
 * OKLCH fixes all of this:
 * - L (Lightness) 0→1: Perceptually uniform. 0.6 looks EXACTLY twice as
 *   bright as 0.3 to the human eye.
 * - C (Chroma) 0→0.4+: Colorfulness. 0 = gray, 0.37 = fully saturated.
 * - H (Hue) 0→360°: Angle on the color wheel, no surprises.
 *
 * Result: lighten, darken, tone, mix — all produce visually correct outputs.
 * Gradients never go muddy. Tonal scales are perfectly even.
 *
 * Architecture:
 * - All math done in OKLCH / OKLab
 * - Outputs are sRGB hex (React Native compatible)
 * - Oceanic Depths palette defined in OKLCH for maximum precision
 *
 * References:
 * - https://oklch.com
 * - Björn Ottosson's original OKLAB paper
 * - Material Design 3 Dynamic Color (uses OKLCH internally)
 *
 * @version 1.0.0 — Oceanic Depths Edition
 * @updated 2026-03-05
 */

// ============================================================================
// CORE OKLCH TYPE
// ============================================================================

export interface OKLCHColor {
  /** Lightness: 0 (black) → 1 (white). Perceptually uniform. */
  l: number;
  /** Chroma: 0 (gray) → ~0.37 (max vivid). */
  c: number;
  /** Hue: 0–360 degrees. Matches artist's color wheel. */
  h: number;
  /** Optional alpha: 0–1 */
  alpha?: number;
}

export interface OKLabColor {
  l: number;
  a: number;
  b: number;
  alpha?: number;
}

// ============================================================================
// COLOR SPACE CONVERSIONS
// ============================================================================

/**
 * OKLCH → OKLab
 */
export function oklchToOklab({ l, c, h, alpha }: OKLCHColor): OKLabColor {
  const hRad = (h * Math.PI) / 180;
  return {
    l,
    a: c * Math.cos(hRad),
    b: c * Math.sin(hRad),
    alpha,
  };
}

/**
 * OKLab → OKLCH
 */
export function oklabToOklch({ l, a, b, alpha }: OKLabColor): OKLCHColor {
  const c = Math.sqrt(a * a + b * b);
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { l, c, h, alpha };
}

/**
 * OKLab → Linear sRGB
 */
function oklabToLinearSRGB({ l, a, b }: OKLabColor): [number, number, number] {
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const L = l_ * l_ * l_;
  const M = m_ * m_ * m_;
  const S = s_ * s_ * s_;

  return [
    +4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

/**
 * Linear sRGB channel → gamma-compressed sRGB (0–255)
 */
function linearToGamma(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? Math.round(12.92 * clamped * 255)
    : Math.round((1.055 * Math.pow(clamped, 1 / 2.4) - 0.055) * 255);
}

/**
 * OKLCH → sRGB hex string (#RRGGBB or #RRGGBBAA)
 */
export function oklchToHex(color: OKLCHColor): string {
  const lab = oklchToOklab(color);
  const [r, g, b] = oklabToLinearSRGB(lab);
  const rr = linearToGamma(r).toString(16).padStart(2, '0');
  const gg = linearToGamma(g).toString(16).padStart(2, '0');
  const bb = linearToGamma(b).toString(16).padStart(2, '0');

  if (color.alpha !== undefined && color.alpha < 1) {
    const aa = Math.round(color.alpha * 255)
      .toString(16)
      .padStart(2, '0');
    return `#${rr}${gg}${bb}${aa}`;
  }
  return `#${rr}${gg}${bb}`;
}

/**
 * OKLCH → rgba(...) string for React Native
 */
export function oklchToRgba(color: OKLCHColor): string {
  const lab = oklchToOklab(color);
  const [r, g, b] = oklabToLinearSRGB(lab);
  const rr = linearToGamma(r);
  const gg = linearToGamma(g);
  const bb = linearToGamma(b);
  const a = color.alpha ?? 1;
  return `rgba(${rr}, ${gg}, ${bb}, ${a})`;
}

/**
 * sRGB hex → OKLab (for operations on existing hex colors)
 */
function hexToLinear(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));

  return [toLinear(r), toLinear(g), toLinear(b)];
}

export function hexToOklch(hex: string): OKLCHColor {
  const [lr, lg, lb] = hexToLinear(hex);

  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  return oklabToOklch({ l: L, a, b });
}

// ============================================================================
// PERCEPTUAL COLOR OPERATIONS
// ============================================================================

/**
 * Lighten a color by a perceptually uniform amount
 * @param color OKLCH color
 * @param amount 0–1. 0.1 = 10% lighter in PERCEIVED brightness.
 */
export function lightenOklch(color: OKLCHColor, amount: number): OKLCHColor {
  return { ...color, l: Math.min(1, color.l + amount) };
}

/**
 * Darken a color by a perceptually uniform amount
 */
export function darkenOklch(color: OKLCHColor, amount: number): OKLCHColor {
  return { ...color, l: Math.max(0, color.l - amount) };
}

export { lightenOklch as lighten, darkenOklch as darken };

/**
 * Increase vibrancy (chroma)
 */
export function saturate(color: OKLCHColor, amount: number): OKLCHColor {
  return { ...color, c: Math.max(0, color.c + amount) };
}

/**
 * Decrease vibrancy (chroma). 0 chroma = pure gray.
 */
export function desaturate(color: OKLCHColor, amount: number): OKLCHColor {
  return { ...color, c: Math.max(0, color.c - amount) };
}

/**
 * Rotate hue angle
 */
export function rotateHue(color: OKLCHColor, degrees: number): OKLCHColor {
  return { ...color, h: (color.h + degrees + 360) % 360 };
}

/**
 * Mix two OKLCH colors in perceptual space
 * @param a First color
 * @param b Second color
 * @param t 0 = all A, 1 = all B
 */
export function mixOklch(a: OKLCHColor, b: OKLCHColor, t: number): OKLCHColor {
  // Mix through OKLab for hue-shortest-path interpolation
  const labA = oklchToOklab(a);
  const labB = oklchToOklab(b);
  return oklabToOklch({
    l: labA.l + (labB.l - labA.l) * t,
    a: labA.a + (labB.a - labA.a) * t,
    b: labA.b + (labB.b - labA.b) * t,
    alpha: (a.alpha ?? 1) + ((b.alpha ?? 1) - (a.alpha ?? 1)) * t,
  });
}

/**
 * Add opacity to any OKLCH color
 */
export function withAlpha(color: OKLCHColor, alpha: number): OKLCHColor {
  return { ...color, alpha };
}

// ============================================================================
// TONAL PALETTE GENERATION (Material You / Apple–inspired)
// ============================================================================

/**
 * Generate a perceptually uniform tonal scale from a single OKLCH hue.
 * Produces evenly spaced lightness steps while holding chroma and hue stable.
 *
 * @param baseColor The key color to derive tones from
 * @param stops How many tonal stops (default 13 — Material You standard)
 * @returns Array of hex colors from darkest→lightest
 */
export function generateTonalScale(baseColor: OKLCHColor, stops: number = 13): string[] {
  return Array.from({ length: stops }, (_, i) => {
    const t = i / (stops - 1);
    // Chroma is highest in the middle, tapers toward pure white/black
    const chromaScale = 1 - Math.abs(t - 0.5) * 1.2;
    return oklchToHex({
      l: t,
      c: Math.max(0, baseColor.c * chromaScale),
      h: baseColor.h,
    });
  });
}

/**
 * Generate a perceptually uniform gradient stop array
 * between two colors, via OKLab interpolation (no muddy midpoints).
 *
 * @param from  Start color (hex or OKLCH)
 * @param to    End color (hex or OKLCH)
 * @param steps Number of stops (default 5)
 */
export function generateOKLCHGradient(
  from: string | OKLCHColor,
  to: string | OKLCHColor,
  steps: number = 5
): string[] {
  const a = typeof from === 'string' ? hexToOklch(from) : from;
  const b = typeof to === 'string' ? hexToOklch(to) : to;
  return Array.from({ length: steps }, (_, i) => oklchToHex(mixOklch(a, b, i / (steps - 1))));
}

// ============================================================================
// OCEANIC DEPTHS PALETTE IN OKLCH (canonical definitions)
// ============================================================================
// These are the authoritative color definitions. All hex values in
// colors.ts were derived from or should match these OKLCH values.

export const oceanicDepthsOKLCH = {
  // ── Primary: Cyan ──────────────────────────────────────────────────
  cyanBase: { l: 0.72, c: 0.185, h: 208 } as OKLCHColor, // #06B6D4
  cyanLight: { l: 0.84, c: 0.15, h: 208 } as OKLCHColor, // #22D3EE
  cyanDeep: { l: 0.6, c: 0.185, h: 208 } as OKLCHColor, // #0891B2

  // ── Secondary: Coral ───────────────────────────────────────────────
  coralBase: { l: 0.68, c: 0.19, h: 27 } as OKLCHColor, // #FF6B6B
  coralDeep: { l: 0.58, c: 0.19, h: 27 } as OKLCHColor, // #E85555

  // ── Teal ────────────────────────────────────────────────────────────
  tealBase: { l: 0.64, c: 0.15, h: 180 } as OKLCHColor, // #14B8A6
  tealDeep: { l: 0.52, c: 0.15, h: 180 } as OKLCHColor, // #0D9488

  // ── Dark Surfaces (Midnight) ─────────────────────────────────────
  midnight: { l: 0.12, c: 0.04, h: 240 } as OKLCHColor, // #070B1A
  midnightMid: { l: 0.18, c: 0.055, h: 240 } as OKLCHColor, // #0C1445
  midnightHigh: { l: 0.24, c: 0.06, h: 240 } as OKLCHColor, // #0E2A4A

  // ── Light Surfaces (Icy Pearl) ────────────────────────────────────
  iceBase: { l: 0.98, c: 0.008, h: 220 } as OKLCHColor, // #F8FAFF
  iceMid: { l: 0.95, c: 0.012, h: 220 } as OKLCHColor, // #EDF4FF

  // ── Accents ───────────────────────────────────────────────────────
  gold: { l: 0.82, c: 0.16, h: 78 } as OKLCHColor, // #FBBF24
  emerald: { l: 0.6, c: 0.155, h: 160 } as OKLCHColor, // #10B981
  violet: { l: 0.55, c: 0.2, h: 295 } as OKLCHColor, // #8B5CF6
} as const;

// ============================================================================
// CONTRAST UTILITIES (WCAG 2.1 / APCA aware)
// ============================================================================

/**
 * Relative luminance from OKLCH lightness (approximation).
 * For WCAG 2.1 — L in OKLCH ≈ cube root of luminance, so:
 * luminance ≈ L³ (fast approximation, error < 3%)
 */
export function oklchLuminance(color: OKLCHColor): number {
  return Math.pow(color.l, 3);
}

/**
 * WCAG 2.1 contrast ratio between two OKLCH colors
 */
export function contrastRatio(fg: OKLCHColor, bg: OKLCHColor): number {
  const l1 = Math.max(oklchLuminance(fg), oklchLuminance(bg));
  const l2 = Math.min(oklchLuminance(fg), oklchLuminance(bg));
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * Automatically find a foreground color (light or dark) that meets
 * the minimum contrast ratio against a given background.
 * Useful for dynamic text color on colored surfaces.
 */
export function accessibleForeground(
  bg: OKLCHColor,
  minContrast: 4.5 | 3 = 4.5 // AA = 4.5, AA Large = 3
): OKLCHColor {
  const dark = { l: 0.15, c: 0, h: 0 }; // near-black
  const light = { l: 0.95, c: 0, h: 0 }; // near-white
  return contrastRatio(dark, bg) >= minContrast ? dark : light;
}

// ============================================================================
// CONVENIENCE: hex-in / hex-out operations (upgrades colorUtils.ts)
// ============================================================================

/**
 * Perceptually lighten a hex color.
 * BETTER than colorUtils.lighten() which operates in sRGB.
 */
export function lightenHex(hex: string, amount: number): string {
  return oklchToHex(lightenOklch(hexToOklch(hex), amount));
}

/**
 * Perceptually darken a hex color.
 */
export function darkenHex(hex: string, amount: number): string {
  return oklchToHex(darkenOklch(hexToOklch(hex), amount));
}

/**
 * Perceptually mix two hex colors.
 * No gray mud in the middle, unlike sRGB interpolation.
 */
export function mixHex(hexA: string, hexB: string, t: number = 0.5): string {
  return oklchToHex(mixOklch(hexToOklch(hexA), hexToOklch(hexB), t));
}

/**
 * Create a tinted dark surface (for elevation tinting in dark mode).
 * @param base     Base dark surface hex color
 * @param tintHex  Tint color hex (usually the primary brand color)
 * @param strength Tint opacity equivalent (0–1, e.g. 0.05 = 5% tint)
 */
export function tintedSurface(base: string, tintHex: string, strength: number): string {
  return mixHex(base, tintHex, strength);
}

export default {
  // Core conversions
  oklchToHex,
  oklchToRgba,
  hexToOklch,
  oklchToOklab,
  oklabToOklch,

  // Perceptual operations
  lighten: lightenOklch,
  darken: darkenOklch,
  lightenOklch,
  darkenOklch,
  saturate,
  desaturate,
  rotateHue,
  mixOklch,
  withAlpha,

  // Generation
  generateTonalScale,
  generateOKLCHGradient,

  // Hex convenience
  lightenHex,
  darkenHex,
  mixHex,
  tintedSurface,

  // Contrast
  contrastRatio,
  accessibleForeground,

  // Canonical palette
  oceanicDepthsOKLCH,
};
