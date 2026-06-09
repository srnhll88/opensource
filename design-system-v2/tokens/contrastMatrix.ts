/**
 * Design System V2 - Color Role Contrast Matrix
 *
 * Verifies foreground/background role pairs with explicit WCAG-oriented
 * thresholds. Transparent role colors are composited over the scheme
 * background before measuring contrast.
 */

import type { ColorRoleScheme } from './colorRoles';
import { baseColors } from './palette';

export type ColorRoleName = keyof ColorRoleScheme;
export type ContrastUsage = 'normalText' | 'largeText' | 'disabledText';

export interface ColorRoleContrastPair {
  id: string;
  foreground: ColorRoleName;
  background: ColorRoleName;
  minRatio: number;
  usage: ContrastUsage;
  backdrop?: ColorRoleName;
}

export interface ColorContrastResult extends ColorRoleContrastPair {
  ratio: number;
  foregroundColor: string;
  backgroundColor: string;
  passes: boolean;
}

interface RGBColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_PATTERN = /^rgba?\(([^)]+)\)$/i;

const NORMAL_TEXT_MIN_RATIO = 4.5;
const LARGE_TEXT_MIN_RATIO = 3;
const DISABLED_TEXT_MIN_RATIO = 1.8;

export const colorRoleContrastPairs: readonly ColorRoleContrastPair[] = [
  {
    id: 'background.onBackground',
    foreground: 'onBackground',
    background: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'surface.onSurface',
    foreground: 'onSurface',
    background: 'surface',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'surfaceVariant.onSurfaceVariant',
    foreground: 'onSurfaceVariant',
    background: 'surfaceVariant',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'primary.onPrimary',
    foreground: 'onPrimary',
    background: 'primary',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'primaryContainer.onPrimaryContainer',
    foreground: 'onPrimaryContainer',
    background: 'primaryContainer',
    backdrop: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'secondary.onSecondary',
    foreground: 'onSecondary',
    background: 'secondary',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'secondaryContainer.onSecondaryContainer',
    foreground: 'onSecondaryContainer',
    background: 'secondaryContainer',
    backdrop: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'success.onSuccess',
    foreground: 'onSuccess',
    background: 'success',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'successContainer.onSuccessContainer',
    foreground: 'onSuccessContainer',
    background: 'successContainer',
    backdrop: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'warning.onWarning',
    foreground: 'onWarning',
    background: 'warning',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'warningContainer.onWarningContainer',
    foreground: 'onWarningContainer',
    background: 'warningContainer',
    backdrop: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'error.onError',
    foreground: 'onError',
    background: 'error',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'errorContainer.onErrorContainer',
    foreground: 'onErrorContainer',
    background: 'errorContainer',
    backdrop: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'info.onInfo',
    foreground: 'onInfo',
    background: 'info',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'infoContainer.onInfoContainer',
    foreground: 'onInfoContainer',
    background: 'infoContainer',
    backdrop: 'background',
    minRatio: NORMAL_TEXT_MIN_RATIO,
    usage: 'normalText',
  },
  {
    id: 'disabledContainer.onDisabled',
    foreground: 'onDisabled',
    background: 'disabledContainer',
    backdrop: 'background',
    minRatio: DISABLED_TEXT_MIN_RATIO,
    usage: 'disabledText',
  },
] as const;

function parseHexChannel(channel: string): number {
  return Number.parseInt(channel, 16);
}

function parseHexColor(color: string): RGBColor | null {
  const match = color.trim().match(HEX_PATTERN);
  const raw = match?.[1];
  if (!raw) return null;

  const normalized =
    raw.length === 3
      ? raw
          .split('')
          .map((part) => `${part}${part}`)
          .join('')
      : raw;

  const alpha = normalized.length === 8 ? parseHexChannel(normalized.slice(6, 8)) / 255 : 1;

  return {
    r: parseHexChannel(normalized.slice(0, 2)),
    g: parseHexChannel(normalized.slice(2, 4)),
    b: parseHexChannel(normalized.slice(4, 6)),
    a: alpha,
  };
}

function parseRgbColor(color: string): RGBColor | null {
  const match = color.trim().match(RGB_PATTERN);
  if (!match?.[1]) return null;

  const parts = match[1].split(',').map((part) => part.trim());
  if (parts.length < 3) return null;

  const [r = 0, g = 0, b = 0] = parts.slice(0, 3).map((part) => Number.parseFloat(part));
  const alpha = parts[3] === undefined ? 1 : Number.parseFloat(parts[3]);
  if (![r, g, b, alpha].every(Number.isFinite)) return null;

  return {
    r,
    g,
    b,
    a: Math.min(Math.max(alpha, 0), 1),
  };
}

function parseColor(color: string): RGBColor | null {
  return parseHexColor(color) ?? parseRgbColor(color);
}

function compositeColor(foreground: RGBColor, background: RGBColor): RGBColor {
  const alpha = foreground.a + background.a * (1 - foreground.a);
  if (alpha === 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  return {
    r: (foreground.r * foreground.a + background.r * background.a * (1 - foreground.a)) / alpha,
    g: (foreground.g * foreground.a + background.g * background.a * (1 - foreground.a)) / alpha,
    b: (foreground.b * foreground.a + background.b * background.a * (1 - foreground.a)) / alpha,
    a: alpha,
  };
}

function resolveColor(color: string, backdrop: string): RGBColor {
  const parsed = parseColor(color);
  if (!parsed) {
    return parseColor(baseColors.black) as RGBColor;
  }

  if (parsed.a >= 1) {
    return parsed;
  }

  const parsedBackdrop = parseColor(backdrop) ?? (parseColor(baseColors.white) as RGBColor);
  return compositeColor(parsed, parsedBackdrop);
}

function toLinearChannel(value: number): number {
  const channel = Math.min(Math.max(value, 0), 255) / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function getRelativeLuminance(color: RGBColor): number {
  return (
    0.2126 * toLinearChannel(color.r) +
    0.7152 * toLinearChannel(color.g) +
    0.0722 * toLinearChannel(color.b)
  );
}

export function getRoleContrastRatio(
  foreground: string,
  background: string,
  backdrop: string = baseColors.white
): number {
  const resolvedBackdrop = parseColor(backdrop) ? backdrop : baseColors.white;
  const foregroundRgb = resolveColor(foreground, resolvedBackdrop);
  const backgroundRgb = resolveColor(background, resolvedBackdrop);
  const foregroundLuminance = getRelativeLuminance(foregroundRgb);
  const backgroundLuminance = getRelativeLuminance(backgroundRgb);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function evaluateColorRoleContrastMatrix(
  roles: ColorRoleScheme,
  pairs: readonly ColorRoleContrastPair[] = colorRoleContrastPairs
): ColorContrastResult[] {
  return pairs.map((pair) => {
    const foregroundColor = roles[pair.foreground];
    const backgroundColor = roles[pair.background];
    const backdropColor = pair.backdrop ? roles[pair.backdrop] : roles.background;
    const ratio = getRoleContrastRatio(foregroundColor, backgroundColor, backdropColor);

    return {
      ...pair,
      ratio,
      foregroundColor,
      backgroundColor,
      passes: ratio >= pair.minRatio,
    };
  });
}

export function getColorRoleContrastFailures(
  roles: ColorRoleScheme,
  pairs: readonly ColorRoleContrastPair[] = colorRoleContrastPairs
): ColorContrastResult[] {
  return evaluateColorRoleContrastMatrix(roles, pairs).filter((result) => !result.passes);
}

export default {
  colorRoleContrastPairs,
  getRoleContrastRatio,
  evaluateColorRoleContrastMatrix,
  getColorRoleContrastFailures,
};
