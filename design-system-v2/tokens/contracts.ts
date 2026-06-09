/**
 * Design System V2 - Token Contracts
 *
 * Shared structural types used by token helpers and recipes. These contracts
 * intentionally avoid importing the runtime theme module to keep token layers
 * decoupled from theme implementation details.
 */

import type { ColorRoleScheme } from './colorRoles';

export interface ThemeAccentColors {
  cyan: string;
  rose: string;
  gold: string;
  blue: string;
  indigo: string;
}

export interface ThemeInteractiveColors {
  primary: string;
  secondary: string;
  disabled: string;
  primaryHover: string;
}

export interface ThemeSemanticColors {
  success: string;
  warning: string;
  error: string;
  info: string;
}

export interface ThemeTextColors {
  primary: string;
  secondary: string;
  disabled: string;
  onPrimary: string;
  onSecondary: string;
  inverse: string;
  link: string;
}

export interface ThemeBorderColors {
  primary: string;
  secondary: string;
  disabled: string;
  focus: string;
  error: string;
}

export interface ThemeGlassColors {
  background: string;
  border: string;
}

export interface ThemeSurfaceColors {
  primary: string;
  secondary: string;
  elevated: string;
  disabled: string;
}

export interface ThemeBackgroundColors {
  overlay: string;
}

export interface ThemeColorSystem {
  roles?: ColorRoleScheme;
  accent: ThemeAccentColors;
  interactive: ThemeInteractiveColors;
  semantic: ThemeSemanticColors;
  text: ThemeTextColors;
  border: ThemeBorderColors;
  glass: ThemeGlassColors;
  surface: ThemeSurfaceColors;
  background: ThemeBackgroundColors;
}

export interface ThemeLike {
  isDark: boolean;
  colors: ThemeColorSystem;
}
