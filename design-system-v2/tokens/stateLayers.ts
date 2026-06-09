/**
 * Design System V2 - State Layer Recipes
 *
 * Centralized visual state behavior shared by all interactive components.
 * Updated to use semantic opacity aliases from opacity.ts v3.
 *
 * @version 2.1.0
 * @updated 2026-03-07
 */

import { pressScales } from './animations';
import { semanticOpacity } from './opacity';

export type VisualState =
  | 'default'
  | 'hovered'
  | 'pressed'
  | 'focus'
  | 'disabled'
  | 'loading'
  | 'error'
  | 'success';

export interface StateLayerRecipe {
  /** Opacity of tint/overlay layered on top of component surface */
  overlayOpacity: number;
  /** Opacity of the component's own content */
  contentOpacity: number;
  /** How much to boost border width/opacity in this state (0 = no boost) */
  borderBoost: number;
  /** Scale transform applied to the component in this state */
  scale: number;
}

export const stateContentOpacity: Record<VisualState, number> = {
  default: 1,
  hovered: 1,
  pressed: semanticOpacity.pressed,
  focus: 1,
  disabled: semanticOpacity.disabled,
  loading: semanticOpacity.inactive,
  error: 1,
  success: 1,
} as const;

export const stateOverlayOpacity: Record<VisualState, number> = {
  default: 0,
  hovered: semanticOpacity.hover,
  pressed: semanticOpacity.pressOverlay,
  focus: semanticOpacity.focusRing,
  disabled: 0,
  loading: semanticOpacity.scrim,
  error: semanticOpacity.hover,
  success: semanticOpacity.hover,
} as const;

export const stateBorderBoost: Record<VisualState, number> = {
  default: 0,
  hovered: 0.04,
  pressed: 0.08,
  focus: 0.12,
  disabled: 0,
  loading: 0,
  error: 0.18,
  success: 0.1,
} as const;

export const stateScale: Record<VisualState, number> = {
  default: 1,
  hovered: 1,
  pressed: pressScales.subtle,
  focus: 1,
  disabled: 1,
  loading: 1,
  error: 1,
  success: 1,
} as const;

export const stateLayerRecipes: Record<VisualState, StateLayerRecipe> = {
  default: {
    overlayOpacity: stateOverlayOpacity.default,
    contentOpacity: stateContentOpacity.default,
    borderBoost: stateBorderBoost.default,
    scale: stateScale.default,
  },
  hovered: {
    overlayOpacity: stateOverlayOpacity.hovered,
    contentOpacity: stateContentOpacity.hovered,
    borderBoost: stateBorderBoost.hovered,
    scale: stateScale.hovered,
  },
  pressed: {
    overlayOpacity: stateOverlayOpacity.pressed,
    contentOpacity: stateContentOpacity.pressed,
    borderBoost: stateBorderBoost.pressed,
    scale: stateScale.pressed,
  },
  focus: {
    overlayOpacity: stateOverlayOpacity.focus,
    contentOpacity: stateContentOpacity.focus,
    borderBoost: stateBorderBoost.focus,
    scale: stateScale.focus,
  },
  disabled: {
    overlayOpacity: stateOverlayOpacity.disabled,
    contentOpacity: stateContentOpacity.disabled,
    borderBoost: stateBorderBoost.disabled,
    scale: stateScale.disabled,
  },
  loading: {
    overlayOpacity: stateOverlayOpacity.loading,
    contentOpacity: stateContentOpacity.loading,
    borderBoost: stateBorderBoost.loading,
    scale: stateScale.loading,
  },
  error: {
    overlayOpacity: stateOverlayOpacity.error,
    contentOpacity: stateContentOpacity.error,
    borderBoost: stateBorderBoost.error,
    scale: stateScale.error,
  },
  success: {
    overlayOpacity: stateOverlayOpacity.success,
    contentOpacity: stateContentOpacity.success,
    borderBoost: stateBorderBoost.success,
    scale: stateScale.success,
  },
};

export function getStateLayerRecipe(state: VisualState = 'default'): StateLayerRecipe {
  return stateLayerRecipes[state] ?? stateLayerRecipes.default;
}

export function getStateContentOpacity(state: VisualState = 'default'): number {
  return stateContentOpacity[state] ?? stateContentOpacity.default;
}

export default stateLayerRecipes;
