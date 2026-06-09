/**
 * Design System V2 - Canonical Color Roles
 *
 * This layer maps the existing compatibility color groups onto a modern
 * foreground/background role contract. It is additive: existing
 * `theme.colors.text.*`, `surface.*`, `interactive.*`, and `semantic.*`
 * paths remain valid while new code can target `theme.colors.roles.*`.
 */

import { baseColors } from './palette';
import { getRoleContrastRatio } from './contrastMatrix';

export interface ColorRoleSchemeInput {
  primary: {
    main: string;
    contrast: string;
    surface: string;
  };
  secondary: {
    main: string;
    contrast: string;
    surface: string;
  };
  semantic: {
    success: string;
    successSurface: string;
    warning: string;
    warningSurface: string;
    error: string;
    errorSurface: string;
    info: string;
    infoSurface: string;
  };
  background: {
    primary: string;
    overlay: string;
    scrim: string;
  };
  surface: {
    primary: string;
    secondary: string;
    tertiary: string;
    disabled: string;
  };
  text: {
    primary: string;
    secondary: string;
    disabled: string;
    inverse: string;
    onPrimary: string;
    onSecondary: string;
    success: string;
    warning: string;
    error: string;
  };
  border: {
    primary: string;
    secondary: string;
    focus: string;
    error: string;
    success: string;
    disabled: string;
  };
  interactive: {
    primary: string;
    secondary: string;
    disabled: string;
    disabledText: string;
  };
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseHexColor(color: string): RGB | null {
  const normalized = color.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function toLinearChannel(value: number): number {
  const channel = value / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(color: RGB): number {
  return (
    0.2126 * toLinearChannel(color.r) +
    0.7152 * toLinearChannel(color.g) +
    0.0722 * toLinearChannel(color.b)
  );
}

function getContrastRatio(foreground: string, background: string): number | null {
  const foregroundRgb = parseHexColor(foreground);
  const backgroundRgb = parseHexColor(background);
  if (!foregroundRgb || !backgroundRgb) return null;

  const foregroundLuminance = relativeLuminance(foregroundRgb);
  const backgroundLuminance = relativeLuminance(backgroundRgb);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function chooseReadableForeground(
  background: string,
  candidates: readonly string[],
  backdrop: string = baseColors.white
): string {
  const uniqueCandidates = [...new Set(candidates.filter(Boolean))];
  let bestColor = uniqueCandidates[0] ?? background;
  let bestRatio = -1;

  for (const candidate of uniqueCandidates) {
    const ratio = getRoleContrastRatio(candidate, background, backdrop);
    if (ratio > bestRatio) {
      bestColor = candidate;
      bestRatio = ratio;
    }
  }

  return bestColor;
}

export interface ColorRoleScheme {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  focusRing: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
  info: string;
  onInfo: string;
  infoContainer: string;
  onInfoContainer: string;
  disabledContainer: string;
  onDisabled: string;
  overlay: string;
  scrim: string;
}

export function resolveColorRoles(colors: ColorRoleSchemeInput): ColorRoleScheme {
  const foregroundOnPrimary = chooseReadableForeground(
    colors.interactive.primary,
    [
      colors.primary.contrast,
      colors.text.onPrimary,
      colors.text.inverse,
      colors.text.primary,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnSecondary = chooseReadableForeground(
    colors.interactive.secondary,
    [
      colors.secondary.contrast,
      colors.text.onSecondary,
      colors.text.inverse,
      colors.text.primary,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnSuccess = chooseReadableForeground(
    colors.semantic.success,
    [
      colors.text.onPrimary,
      colors.text.inverse,
      colors.text.primary,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnWarning = chooseReadableForeground(
    colors.semantic.warning,
    [
      colors.text.inverse,
      colors.text.primary,
      colors.text.onPrimary,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnError = chooseReadableForeground(
    colors.semantic.error,
    [
      colors.text.onPrimary,
      colors.text.inverse,
      colors.text.primary,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnInfo = chooseReadableForeground(
    colors.semantic.info,
    [
      colors.text.onPrimary,
      colors.text.inverse,
      colors.text.primary,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnSurfaceVariant = chooseReadableForeground(
    colors.surface.tertiary,
    [colors.text.secondary, colors.text.primary, colors.text.inverse],
    colors.background.primary
  );
  const foregroundOnPrimaryContainer = chooseReadableForeground(
    colors.primary.surface,
    [
      colors.text.primary,
      colors.text.onPrimary,
      colors.text.inverse,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnSecondaryContainer = chooseReadableForeground(
    colors.secondary.surface,
    [
      colors.text.primary,
      colors.text.onSecondary,
      colors.text.inverse,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnSuccessContainer = chooseReadableForeground(
    colors.semantic.successSurface,
    [
      colors.text.success,
      colors.text.primary,
      colors.text.inverse,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnWarningContainer = chooseReadableForeground(
    colors.semantic.warningSurface,
    [
      colors.text.warning,
      colors.text.primary,
      colors.text.inverse,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnErrorContainer = chooseReadableForeground(
    colors.semantic.errorSurface,
    [
      colors.text.error,
      colors.text.primary,
      colors.text.inverse,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );
  const foregroundOnInfoContainer = chooseReadableForeground(
    colors.semantic.infoSurface,
    [
      colors.text.secondary,
      colors.text.primary,
      colors.text.inverse,
      baseColors.white,
      baseColors.black,
    ],
    colors.background.primary
  );

  return {
    primary: colors.interactive.primary,
    onPrimary: foregroundOnPrimary,
    primaryContainer: colors.primary.surface,
    onPrimaryContainer: foregroundOnPrimaryContainer,
    secondary: colors.interactive.secondary,
    onSecondary: foregroundOnSecondary,
    secondaryContainer: colors.secondary.surface,
    onSecondaryContainer: foregroundOnSecondaryContainer,
    background: colors.background.primary,
    onBackground: colors.text.primary,
    surface: colors.surface.primary,
    onSurface: colors.text.primary,
    surfaceVariant: colors.surface.tertiary,
    onSurfaceVariant: foregroundOnSurfaceVariant,
    outline: colors.border.primary,
    outlineVariant: colors.border.secondary,
    focusRing: colors.border.focus,
    error: colors.semantic.error,
    onError: foregroundOnError,
    errorContainer: colors.semantic.errorSurface,
    onErrorContainer: foregroundOnErrorContainer,
    success: colors.semantic.success,
    onSuccess: foregroundOnSuccess,
    successContainer: colors.semantic.successSurface,
    onSuccessContainer: foregroundOnSuccessContainer,
    warning: colors.semantic.warning,
    onWarning: foregroundOnWarning,
    warningContainer: colors.semantic.warningSurface,
    onWarningContainer: foregroundOnWarningContainer,
    info: colors.semantic.info,
    onInfo: foregroundOnInfo,
    infoContainer: colors.semantic.infoSurface,
    onInfoContainer: foregroundOnInfoContainer,
    disabledContainer: colors.interactive.disabled || colors.surface.disabled,
    onDisabled: colors.interactive.disabledText || colors.text.disabled,
    overlay: colors.background.overlay,
    scrim: colors.background.scrim,
  };
}

export const colorRoles = {
  resolve: resolveColorRoles,
} as const;

export default colorRoles;
