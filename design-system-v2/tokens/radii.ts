/**
 * Design System V2 - Radii Tokens
 *
 * Canonical radius scale. `borderRadius` remains as a compatibility alias.
 */

export const radii = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 24,
  '4xl': 32,
  full: 9999,
  button: 8,
  buttonSm: 6,
  buttonLg: 12,
  input: 8,
  card: 12,
  cardLg: 16,
  modal: 20,
  sheet: 24,
  avatar: 9999,
  chip: 6,
  badge: 4,
  tooltip: 8,
  fab: 16,
} as const;

export const borderRadius = radii;

export type RadiusToken = keyof typeof radii;
export type BorderRadiusKey = RadiusToken;

export default radii;
