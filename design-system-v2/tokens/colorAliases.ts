/**
 * Design System V2 - Color Aliases
 *
 * Purpose-driven color aliases derived from the active theme. This file is
 * the canonical home for semantic color resolution logic.
 */

import type { ThemeLike } from './contracts';
import { accentColors, primaryScale, secondaryScale, semanticScales } from './colors';
import { withOpacity } from '../utils/colorUtils';

export interface SemanticColorAliases {
  buttonPrimary: string;
  buttonSecondary: string;
  link: string;
  linkHover: string;
  focusRing: string;
  statusSuccess: string;
  statusWarning: string;
  statusError: string;
  statusInfo: string;
  statusActive: string;
  statusInactive: string;
  textHeading: string;
  textBody: string;
  textMuted: string;
  textDisabled: string;
  textOnPrimary: string;
  textOnOverlay: string;
  cardBackground: string;
  cardBackgroundAlt: string;
  overlayBackground: string;
  inputBackground: string;
  disabledBackground: string;
  borderDefault: string;
  borderSubtle: string;
  borderFocus: string;
  borderError: string;
  chartLine1: string;
  chartLine2: string;
  chartLine3: string;
  chartLine4: string;
  chartLine5: string;
  chartGrid: string;
  accentWarm: string;
  accentCool: string;
  accentNeutral: string;
  highlight: string;
  selection: string;
  badge: string;
}

export type SemanticColors = SemanticColorAliases;

export function resolveSemanticColorAliases(theme: ThemeLike): SemanticColorAliases {
  const roles = theme.colors.roles;
  const lightChartPalette = [
    primaryScale[700],
    secondaryScale[700],
    semanticScales.warning[700],
    semanticScales.info[700],
    accentColors.indigo,
  ] as const;

  const chartPalette = theme.isDark
    ? [
        theme.colors.accent.cyan,
        theme.colors.accent.rose,
        theme.colors.accent.gold,
        theme.colors.accent.blue,
        theme.colors.accent.indigo,
      ]
    : lightChartPalette;

  const semanticAccent = theme.isDark
    ? {
        warm: theme.colors.accent.gold,
        cool: theme.colors.accent.cyan,
        neutral: theme.colors.accent.blue,
      }
    : {
        warm: semanticScales.warning[700],
        cool: primaryScale[700],
        neutral: semanticScales.info[700],
      };

  return {
    buttonPrimary: roles?.primary ?? theme.colors.interactive.primary,
    buttonSecondary: roles?.secondary ?? theme.colors.interactive.secondary,
    link: theme.colors.text.link,
    linkHover: theme.colors.interactive.primaryHover,
    focusRing: roles?.focusRing ?? theme.colors.border.focus,
    statusSuccess: roles?.success ?? theme.colors.semantic.success,
    statusWarning: roles?.warning ?? theme.colors.semantic.warning,
    statusError: roles?.error ?? theme.colors.semantic.error,
    statusInfo: roles?.info ?? theme.colors.semantic.info,
    statusActive: roles?.success ?? theme.colors.semantic.success,
    statusInactive: roles?.onDisabled ?? theme.colors.text.disabled,
    textHeading: roles?.onSurface ?? theme.colors.text.primary,
    textBody: roles?.onSurface ?? theme.colors.text.primary,
    textMuted: roles?.onSurfaceVariant ?? theme.colors.text.secondary,
    textDisabled: roles?.onDisabled ?? theme.colors.text.disabled,
    textOnPrimary: roles?.onPrimary ?? theme.colors.text.onPrimary,
    textOnOverlay: theme.colors.text.onSecondary,
    cardBackground: roles?.surface ?? theme.colors.surface.primary,
    cardBackgroundAlt: roles?.surfaceVariant ?? theme.colors.surface.secondary,
    overlayBackground: roles?.overlay ?? theme.colors.background.overlay,
    inputBackground: roles?.surface ?? theme.colors.surface.primary,
    disabledBackground: roles?.disabledContainer ?? theme.colors.surface.disabled,
    borderDefault: roles?.outline ?? theme.colors.border.primary,
    borderSubtle: roles?.outlineVariant ?? theme.colors.border.secondary,
    borderFocus: roles?.focusRing ?? theme.colors.border.focus,
    borderError: roles?.error ?? theme.colors.border.error,
    chartLine1: chartPalette[0],
    chartLine2: chartPalette[1],
    chartLine3: chartPalette[2],
    chartLine4: chartPalette[3],
    chartLine5: chartPalette[4],
    chartGrid: withOpacity(theme.colors.border.secondary, 0.3),
    accentWarm: semanticAccent.warm,
    accentCool: semanticAccent.cool,
    accentNeutral: semanticAccent.neutral,
    highlight: withOpacity(theme.colors.interactive.primary, 0.12),
    selection: withOpacity(theme.colors.interactive.primary, 0.08),
    badge: theme.colors.semantic.error,
  };
}

export const colorFor = resolveSemanticColorAliases;

export default resolveSemanticColorAliases;
