/**
 * Design System V2 - Responsive Recipes
 *
 * Compatibility adapter that maps breakpoints onto the canonical density and
 * component token layers.
 *
 * @version 3.0.0
 * @updated 2026-03-07
 */

import type { Breakpoint } from './breakpoints';
import { componentTokens } from './componentTokens';
import { densityProfiles, type DensityMode } from './density';
import { spacing } from './space';
import { containerSizes } from './sizes';

export type DensityProfile = DensityMode;
export type ResponsiveKind = 'button' | 'card' | 'field' | 'fab' | 'list' | 'modal';

export interface ResponsiveRecipe {
  horizontalPadding: number;
  verticalPadding: number;
  minHeight: number;
  minWidth?: number;
}

export interface ResponsiveRecipeOptions {
  breakpoint?: Breakpoint;
  density?: DensityProfile;
}

export const breakpointDensityProfileMap: Record<Breakpoint, DensityProfile> = {
  xs: 'compact',
  sm: 'compact',
  md: 'comfortable',
  lg: 'spacious',
  xl: 'spacious',
  xxl: 'spacious',
};

function createResponsiveRecipe(
  kind: ResponsiveKind,
  densityMode: DensityProfile
): ResponsiveRecipe {
  const density = densityProfiles[densityMode];

  switch (kind) {
    case 'button':
      return {
        horizontalPadding: density.spacing.inlinePadding + spacing[1],
        verticalPadding: density.spacing.blockPadding,
        minHeight: density.sizing.buttonHeight,
        minWidth: densityMode === 'compact' ? 88 : densityMode === 'comfortable' ? 96 : 112,
      };
    case 'card':
      return {
        horizontalPadding: density.spacing.cardPadding,
        verticalPadding: density.spacing.cardPadding,
        minHeight: Math.max(
          containerSizes.card.minHeight,
          density.sizing.touchTarget + density.spacing.sectionGap + density.spacing.blockPadding
        ),
      };
    case 'field':
      return {
        horizontalPadding: Math.max(
          componentTokens.input.paddingHorizontal,
          density.spacing.inlinePadding
        ),
        verticalPadding: Math.max(
          componentTokens.input.paddingVertical,
          density.spacing.blockPadding
        ),
        minHeight: density.sizing.inputHeight,
      };
    case 'fab':
      return {
        horizontalPadding: density.spacing.inlinePadding,
        verticalPadding: density.spacing.inlinePadding,
        minHeight: density.sizing.fabSize,
        minWidth: density.sizing.fabSize,
      };
    case 'list':
      return {
        horizontalPadding: density.spacing.listItemPadding,
        verticalPadding: density.spacing.blockPadding,
        minHeight: density.sizing.listItemHeight,
      };
    case 'modal':
      return {
        horizontalPadding: density.spacing.cardPadding + spacing[1],
        verticalPadding: density.spacing.cardPadding + spacing[1],
        minHeight: Math.max(
          containerSizes.modal.minWidth,
          Math.round(density.sizing.touchTarget * 6.5)
        ),
      };
  }
}

export const responsiveRecipes: Record<ResponsiveKind, Record<DensityProfile, ResponsiveRecipe>> = {
  button: {
    compact: createResponsiveRecipe('button', 'compact'),
    comfortable: createResponsiveRecipe('button', 'comfortable'),
    spacious: createResponsiveRecipe('button', 'spacious'),
  },
  card: {
    compact: createResponsiveRecipe('card', 'compact'),
    comfortable: createResponsiveRecipe('card', 'comfortable'),
    spacious: createResponsiveRecipe('card', 'spacious'),
  },
  field: {
    compact: createResponsiveRecipe('field', 'compact'),
    comfortable: createResponsiveRecipe('field', 'comfortable'),
    spacious: createResponsiveRecipe('field', 'spacious'),
  },
  fab: {
    compact: createResponsiveRecipe('fab', 'compact'),
    comfortable: createResponsiveRecipe('fab', 'comfortable'),
    spacious: createResponsiveRecipe('fab', 'spacious'),
  },
  list: {
    compact: createResponsiveRecipe('list', 'compact'),
    comfortable: createResponsiveRecipe('list', 'comfortable'),
    spacious: createResponsiveRecipe('list', 'spacious'),
  },
  modal: {
    compact: createResponsiveRecipe('modal', 'compact'),
    comfortable: createResponsiveRecipe('modal', 'comfortable'),
    spacious: createResponsiveRecipe('modal', 'spacious'),
  },
};

export function getResponsiveRecipe(
  kind: ResponsiveKind,
  breakpointOrOptions: Breakpoint | ResponsiveRecipeOptions = 'md'
): ResponsiveRecipe {
  const profile =
    typeof breakpointOrOptions === 'string'
      ? (breakpointDensityProfileMap[breakpointOrOptions] ?? 'comfortable')
      : (breakpointOrOptions.density ??
        breakpointDensityProfileMap[breakpointOrOptions.breakpoint ?? 'md'] ??
        'comfortable');

  return responsiveRecipes[kind][profile];
}

export function getResponsiveRecipeForDensity(
  kind: ResponsiveKind,
  density: DensityProfile
): ResponsiveRecipe {
  return responsiveRecipes[kind][density];
}

export default {
  breakpointDensityProfileMap,
  getResponsiveRecipe,
  getResponsiveRecipeForDensity,
  responsiveRecipes,
};
