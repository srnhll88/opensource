/**
 * Feature Registry
 *
 * Central metadata for all registered feature modules.
 * Used by HomeScreen for dynamic feature card rendering
 * and by the customization system for layout preferences.
 *
 * HOW TO ADD A NEW FEATURE:
 * 1. Add your feature ID to the FeatureId union type
 * 2. Add a FeatureRegistryItem entry to FEATURE_REGISTRY
 * 3. Create your feature module under features/<your-feature>/
 * 4. Register the route in auth/navigation/TabNavigator.tsx
 *
 * @example
 * // Step 1: Add type
 * export type FeatureId = 'tasks' | 'your-feature';
 *
 * // Step 2: Add registry entry
 * FEATURE_REGISTRY.push({
 *   id: 'your-feature',
 *   icon: 'star',
 *   colorKey: 'blue',
 *   route: 'YourFeature',
 *   translationKey: 'home.yourFeature',
 *   summaryQuery: 'SELECT COUNT(*) as total FROM your_table WHERE user_id = ?',
 *   statLabels: ['widgets.yourFeature.total'],
 * });
 */

/**
 * Union type of all registered feature IDs.
 * Add new feature IDs here as you build them.
 */
export type FeatureId = string;

/**
 * Metadata for a single feature module in the home screen registry.
 */
export interface FeatureRegistryItem {
  /** Unique feature identifier */
  id: FeatureId;
  /** Feather icon name (from react-native-feather) */
  icon: string;
  /** Color token key from design system */
  colorKey:
    | 'blue'
    | 'indigo'
    | 'success'
    | 'rose'
    | 'cyan'
    | 'gold'
    | 'error'
    | 'interactive'
    | 'warning';
  /** Navigation route name */
  route: string;
  /** i18n translation key for the feature name */
  translationKey: string;
  /** SQL query for home screen summary widget (uses PowerSync local DB) */
  summaryQuery: string;
  /** Optional query parameter list */
  summaryParams?: string[];
  /** i18n keys for stat labels shown on the home card */
  statLabels: string[];
}

/**
 * Active feature registry.
 * Add your feature modules here to display them on the home screen.
 *
 * This array is intentionally empty in the starter template.
 * See the docs/COOKBOOK.md for a full walkthrough on adding features.
 */
export const FEATURE_REGISTRY: FeatureRegistryItem[] = [];

/**
 * Resolves a color key to an actual color value from the theme.
 *
 * @param colorKey - The semantic color key from the registry item
 * @param colors - The current theme's color tokens
 * @returns The resolved hex/rgb color string
 */
export function getFeatureColor(colorKey: FeatureRegistryItem['colorKey'], colors: any): string {
  switch (colorKey) {
    case 'blue':
      return colors.accent.blue;
    case 'indigo':
      return colors.accent.indigo;
    case 'success':
      return colors.semantic.success;
    case 'rose':
      return colors.accent.rose;
    case 'cyan':
      return colors.accent.cyan;
    case 'gold':
      return colors.accent.gold;
    case 'error':
      return colors.semantic.error;
    case 'interactive':
      return colors.interactive.primary;
    case 'warning':
      return colors.semantic.warning;
    default:
      return colors.interactive.primary;
  }
}
