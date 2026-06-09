/**
 * Design System V2 - Layout Tokens
 *
 * Shared layout metrics and safe-area fallbacks. These tokens sit above
 * primitive space and size scales but below screen/form/component recipes.
 */

import { spacing } from './space';
import { controlSizes, navigationSizes } from './sizes';

export const layoutMetrics = {
  bottom: {
    floatingBarFallbackHeight: navigationSizes.bottomNavHeight + spacing[4],
    contentFallbackHeight: spacing[20] + spacing[3],
    fabContentPadding: spacing[20],
    fabBaseOffset: spacing[6],
    fabAboveBottomSlotOffset: spacing[6] + controlSizes.fab.size + spacing[1],
  },
} as const;

const STATIC_SAFE_AREA_TOP_FALLBACK = 24;
const STATIC_SAFE_AREA_BOTTOM_FALLBACK = 0;

export const safeAreaInsetsFallback = {
  top: STATIC_SAFE_AREA_TOP_FALLBACK,
  bottom: STATIC_SAFE_AREA_BOTTOM_FALLBACK,
  left: 0,
  right: 0,
} as const;

export const safeAreaFallback = safeAreaInsetsFallback;

export default {
  layoutMetrics,
  safeAreaInsetsFallback,
  safeAreaFallback,
};
