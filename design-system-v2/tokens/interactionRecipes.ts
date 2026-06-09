/**
 * Design System V2 - Interaction Recipes
 *
 * Shared press/focus/feedback motion primitives composed from the canonical
 * animation, border, opacity, and state-layer tokens.
 */

import { durations, pressScales, springConfigs } from './animations';
import { semanticBorderWidth } from './borders';
import { semanticOpacity } from './opacity';
import { stateScale } from './stateLayers';

export type InteractionKind = 'button' | 'card' | 'fab' | 'pressable' | 'field';

export interface InteractionRecipe {
  pressScale: number;
  pressInDuration: number;
  pressOutDuration: number;
  disabledOpacity: number;
  loadingOpacity: number;
  focusRingWidth: number;
  spring: {
    damping: number;
    stiffness: number;
    mass?: number;
  };
}

const baseInteractionRecipe = {
  pressInDuration: durations.fastest,
  pressOutDuration: durations.fast,
  disabledOpacity: semanticOpacity.disabled,
  loadingOpacity: semanticOpacity.inactive,
  focusRingWidth: semanticBorderWidth.focus,
} as const;

export const interactionRecipes: Record<InteractionKind, InteractionRecipe> = {
  button: {
    ...baseInteractionRecipe,
    pressScale: pressScales.normal,
    spring: springConfigs.button,
  },
  card: {
    ...baseInteractionRecipe,
    pressScale: stateScale.pressed,
    spring: springConfigs.card,
  },
  fab: {
    ...baseInteractionRecipe,
    pressScale: pressScales.subtle,
    spring: springConfigs.fab,
  },
  pressable: {
    ...baseInteractionRecipe,
    pressScale: stateScale.pressed,
    spring: springConfigs.default,
  },
  field: {
    ...baseInteractionRecipe,
    pressScale: 1,
    spring: springConfigs.default,
  },
};

export function getInteractionRecipe(kind: InteractionKind = 'pressable'): InteractionRecipe {
  return interactionRecipes[kind] || interactionRecipes.pressable;
}

export default interactionRecipes;
