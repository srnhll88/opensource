/**
 * Design System V2 - Screen System
 *
 * Composable screen components for building consistent, responsive screens.
 *
 * Usage:
 * ```typescript
 * // Main component for most screens
 * import { Screen } from '../../../design-system-v2/components/screen';
 *
 * // Individual components for custom composition
 * import {
 *   CollapsibleHeader,
 *   ScreenBackground,
 *   ScreenStates,
 *   HeroSection,
 *   AnimatedListItem,
 * } from '../../../design-system-v2/components/screen';
 *
 * // Provider (must be at app root)
 * import { ScreenProvider, useScreen } from '../../../design-system-v2/components/screen';
 * ```
 *
 * @version 2.0.0
 */

// Main Components
export { Screen } from './Screen';
export { ScreenProvider, useScreen, useScreenSafe } from './ScreenProvider';

// Header Components
export { CollapsibleHeader } from './CollapsibleHeader';
export { InlineHeader } from './InlineHeader';
export { DynamicHeader } from './DynamicHeader';

// Background & Layout
export { ScreenBackground } from './ScreenBackground';
// Deprecated: use Screen instead of low-level SafeFrame in new code.
export { SafeFrame } from './SafeFrame';

// Content Components
export { ScreenStates } from './ScreenStates';
export { HeroSection } from './HeroSection';
export { AnimatedListItem } from './AnimatedListItem';

// Utilities
export { KeyboardAwareContainer } from './KeyboardAwareContainer';
export { SmartScrollView } from './SmartScrollView';
export type { SmartScrollViewRef } from './SmartScrollView';

// Types
export type {
  // Context
  ScreenContextValue,

  // Device
  DeviceType,
  DeviceInfo,
  DimensionsInfo,
  InsetsInfo,
  KeyboardInfo,
  AccessibilityInfo,
  Orientation,

  // Header
  HeaderVariant,
  HeaderSize,
  HeaderAvatarConfig,
  HeaderSearchConfig,
  DynamicHeaderProps,

  // Background
  GradientDirection,
  GradientConfig,
  BackgroundConfig,

  // States
  EmptyStateConfig,
  ErrorStateConfig,
  LoadingConfig,

  // Bottom Content
  FABConfig,

  // Component Props
  SafeFrameProps,
  KeyboardAwareContainerProps,
  SmartScrollViewProps,
  ScreenProps,

  // Enums
  ScreenPreset,
  PresetDefaults,
} from './types';

// Constants
export { PRESET_DEFAULTS } from './types';

// Default export
export { Screen as default } from './Screen';
