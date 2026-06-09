/**
 * Design System V2 - Accessibility Export
 *
 * Premium accessibility utilities with animations and WCAG compliance.
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

// ============================================================================
// SKIP LINK
// ============================================================================
export {
  SkipLink,
  SkipLinksContainer,
  GradientSkipLink,
  GlassSkipLink,
  MinimalSkipLink,
  type SkipLinkProps,
  type SkipLinksContainerProps,
  type SkipLinkVariant,
  type SkipLinkPosition,
  type SkipLinkSize,
} from './SkipLink';

// ============================================================================
// LIVE REGION
// ============================================================================
export {
  LiveRegion,
  VisualAnnouncement,
  AnnouncementQueue,
  AnnouncementProvider,
  useAnnouncement,
  useAnnouncementContext,
  type LiveRegionProps,
  type VisualAnnouncementProps,
  type PolitenessLevel,
  type RelevantChanges,
  type AnnouncementType,
  type AnimationDirection,
} from './LiveRegion';

// ============================================================================
// FOCUS SCOPE
// ============================================================================
export {
  FocusScope,
  AnimatedFocusRing,
  GradientFocusScope,
  GlowFocusScope,
  PulseFocusScope,
  type FocusScopeProps,
  type AnimatedFocusRingProps,
  type FocusRingVariant,
  type FocusRingColor,
} from './FocusScope';

// ============================================================================
// KEYBOARD SHORTCUTS
// ============================================================================
export {
  KeyboardShortcuts,
  ShortcutManager,
  CommandPalette,
  useKeyboardShortcut,
  type KeyboardShortcutsProps,
  type Shortcut,
} from './KeyboardShortcuts';

// ============================================================================
// UTILITIES
// ============================================================================
export {
  A11yAnnouncer,
  announce,
  announceUrgent,
  announcePolite,
  clearAnnouncements,
  getAnnouncementHistory,
  type Announcement,
  type AnnouncementPriority,
} from './utils/a11yAnnouncer';

export {
  AdvancedFocusManager,
  AdvancedFocusManager as FocusManager,
  registerFocusable,
  focusElement,
  moveFocus,
  restorePreviousFocus,
  trapFocusInGroup,
  releaseFocusTrap,
  useFocusManager,
  type FocusableElement,
} from './utils/focusManager';

export {
  ColorContrastChecker,
  checkContrast,
  getContrastRatio,
  meetsWCAG,
  findBetterColors,
  type ContrastResult,
  type ColorPair,
  type WCAGLevel,
  type TextSize,
} from './utils/colorContrastChecker';

// ============================================================================
// CONVENIENCE TYPES
// ============================================================================
export type AccessibilityRole =
  | 'none'
  | 'button'
  | 'link'
  | 'search'
  | 'image'
  | 'keyboardkey'
  | 'text'
  | 'adjustable'
  | 'header'
  | 'summary'
  | 'imagebutton'
  | 'alert'
  | 'checkbox'
  | 'combobox'
  | 'menu'
  | 'menubar'
  | 'menuitem'
  | 'progressbar'
  | 'radio'
  | 'radiogroup'
  | 'scrollbar'
  | 'spinbutton'
  | 'switch'
  | 'tab'
  | 'tablist'
  | 'timer'
  | 'toolbar';

export type AccessibilityState = {
  disabled?: boolean;
  selected?: boolean;
  checked?: boolean | 'mixed';
  busy?: boolean;
  expanded?: boolean;
};

export type AccessibilityValue = {
  min?: number;
  max?: number;
  now?: number;
  text?: string;
};
