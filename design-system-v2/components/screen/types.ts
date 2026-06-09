/**
 * Design System V2 - Screen System Types
 *
 * Comprehensive type definitions for the composable screen system.
 *
 * @version 2.0.0
 */

import { ReactNode, ReactElement, RefObject } from 'react';
import {
  ViewStyle,
  ScrollViewProps,
  FlatList,
  ScrollView,
  ListRenderItem,
  ImageSourcePropType,
} from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import { Edge } from 'react-native-safe-area-context';

// ============================================================================
// DEVICE TYPES
// ============================================================================

export type DeviceType = 'phone' | 'tablet' | 'foldable';
export type Orientation = 'portrait' | 'landscape';

export interface DeviceInfo {
  type: DeviceType;
  orientation: Orientation;
  hasNotch: boolean;
  hasDynamicIsland: boolean;
  isSmallScreen: boolean;
  isLargeScreen: boolean;
}

export interface DimensionsInfo {
  width: number;
  height: number;
  fontScale: number;
}

export interface InsetsInfo {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface KeyboardInfo {
  isVisible: boolean;
  height: number;
  animatedHeight: SharedValue<number>;
}

export interface AccessibilityInfo {
  isReduceMotionEnabled: boolean;
  fontScale: number;
}

// ============================================================================
// CONTEXT
// ============================================================================

export interface ScreenContextValue {
  device: DeviceInfo;
  dimensions: DimensionsInfo;
  insets: InsetsInfo;
  keyboard: KeyboardInfo;
  accessibility: AccessibilityInfo;
  headerHeight: number;
}

// ============================================================================
// SAFE FRAME
// ============================================================================

/**
 * @deprecated Use `Screen` for screen-level composition.
 * SafeFrame is retained only for backward compatibility.
 */
export interface SafeFrameProps {
  children: ReactNode;
  edges?: Edge[];
  bg?: string;
  style?: ViewStyle;
  statusBar?: {
    style?: 'light-content' | 'dark-content' | 'auto';
    hidden?: boolean;
    translucent?: boolean;
    backgroundColor?: string;
  };
}

// ============================================================================
// HEADER TYPES
// ============================================================================

export type HeaderVariant = 'default' | 'transparent' | 'blur' | 'glass';
export type HeaderSize = 'compact' | 'large' | 'collapsible';

export interface HeaderAvatarConfig {
  source?: ImageSourcePropType;
  name?: string;
  onPress?: () => void;
}

export interface HeaderSearchConfig {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  autoFocus?: boolean;
}

export interface DynamicHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  backIcon?: string;
  leftContent?: ReactNode;
  rightContent?: ReactNode;
  variant?: HeaderVariant;
  titleAlign?: 'left' | 'center';
  bg?: string;
  scrollY?: SharedValue<number>;
  hideOnScroll?: boolean;
  hideThreshold?: number;
  height?: number;
}

// ============================================================================
// KEYBOARD AWARE CONTAINER
// ============================================================================

export interface KeyboardAwareContainerProps {
  children: ReactNode;
  enabled?: boolean;
  scrollToInput?: boolean;
  scrollToInputOffset?: number;
  dismissOnTap?: boolean;
  scrollRef?: RefObject<ScrollView | FlatList<any>>;
  style?: ViewStyle;
}

// ============================================================================
// SMART SCROLL VIEW
// ============================================================================

export interface SmartScrollViewProps extends Omit<ScrollViewProps, 'ref'> {
  children?: ReactNode;
  scrollY?: SharedValue<number>;
  refreshing?: boolean;
  onRefresh?: () => void;
  // FlatList mode
  virtualized?: boolean;
  data?: any[];
  renderItem?: ListRenderItem<any>;
  keyExtractor?: (item: any, index: number) => string;
  ListHeaderComponent?: ReactElement | null;
  ListFooterComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
  ItemSeparatorComponent?: ReactElement | null;
  numColumns?: number;
  onEndReached?: () => void;
  onEndReachedThreshold?: number;
  scrollRef?: RefObject<ScrollView | FlatList<any>>;
  // Animations
  enableFadeIn?: boolean;
  staggerItems?: boolean;
}

// ============================================================================
// BACKGROUND TYPES
// ============================================================================

export type GradientDirection = 'vertical' | 'horizontal' | 'diagonal';

export interface GradientConfig {
  colors: string[];
  direction?: GradientDirection;
  locations?: number[];
}

export interface BackgroundConfig {
  color?: string;
  gradient?: GradientConfig;
  image?: ImageSourcePropType;
  imageStyle?: 'cover' | 'contain' | 'stretch';
  blur?: number;
  overlay?: string;
}

// ============================================================================
// BOTTOM CONTENT TYPES
// ============================================================================

export interface FABConfig {
  icon: string;
  onPress: () => void;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  position?: 'left' | 'center' | 'right';
  label?: string;
  extended?: boolean;
  gradient?: string;
  variant?: 'default' | 'filled' | 'outlined' | 'minimal' | 'glass' | 'gradient';
  testID?: string;
}

export type ScreenBottomContentMode = 'reserved' | 'overlay';

// ============================================================================
// STATE TYPES
// ============================================================================

export interface EmptyStateConfig {
  icon?: string;
  title: string;
  message?: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export interface ErrorStateConfig {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export interface LoadingConfig {
  enabled: boolean;
  message?: string;
  skeleton?: boolean;
  skeletonCount?: number;
}

// ============================================================================
// SCREEN (MAIN COMPOSER)
// ============================================================================

export type ScreenPreset = 'default' | 'form' | 'list' | 'detail' | 'modal' | 'fullscreen';
export type NavigationChromeMode = 'auto' | 'tabRoot' | 'push' | 'modal' | 'fullscreen' | 'none';

export interface ScreenProps {
  // Preset (determines default behavior)
  preset?: ScreenPreset;
  /**
   * Declares the route-level navigation escape contract for this screen.
   *
   * - auto: infer from preset and bottom chrome ownership.
   * - tabRoot: root tab surface; bottom tab is the escape/navigation owner.
   * - push: pushed stack surface; visible back affordance is required.
   * - modal: modal surface; visible close/back affordance is required.
   * - fullscreen: immersive surface; caller must provide a custom escape affordance.
   * - none: explicit opt-out for exceptional surfaces.
   */
  navigationChrome?: NavigationChromeMode;

  // Header - Basic
  headerTitle?: string;
  headerSubtitle?: string;
  headerActions?: ReactNode;
  headerLeft?: ReactNode;
  titleAlign?: 'left' | 'center';
  showBack?: boolean;
  onBack?: () => void;
  noHeader?: boolean;

  // Header - Enhanced
  headerSize?: HeaderSize;
  headerVariant?: HeaderVariant;
  headerBg?: string;
  headerBlur?: boolean;
  headerAvatar?: HeaderAvatarConfig;
  headerSearch?: HeaderSearchConfig;
  headerChips?: ReactNode;

  // Header - Collapsible
  collapsible?: boolean;
  collapseThreshold?: number;
  stickyHeader?: ReactNode;

  // Content behavior (can override preset defaults)
  scroll?: boolean;
  keyboard?: boolean;
  dismissKeyboardOnTap?: boolean;

  // List mode (FlatList)
  virtualized?: boolean;
  data?: any[];
  renderItem?: ListRenderItem<any>;
  keyExtractor?: (item: any, index: number) => string;
  ListHeaderComponent?: ReactElement | null;
  ListFooterComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
  ItemSeparatorComponent?: ReactElement | null;
  numColumns?: number;
  onEndReached?: () => void;
  onEndReachedThreshold?: number;

  // List Animations
  staggerItems?: boolean;
  enableFadeIn?: boolean;

  // Refresh
  refreshing?: boolean;
  onRefresh?: () => void;

  // States
  loading?: boolean | LoadingConfig;
  loadingMessage?: string;
  empty?: boolean | EmptyStateConfig;
  error?: ErrorStateConfig;
  offline?: boolean;

  // Bottom Content
  bottomContent?: ReactNode;
  /**
   * Optional explicit height for bottomContent.
   * When omitted, Screen will measure the rendered slot and use a fallback until measured.
   */
  bottomContentHeight?: number;
  bottomContentMode?: ScreenBottomContentMode;
  fab?: FABConfig;
  /**
   * @deprecated Use measured bottom chrome owners and `bottomContent` slots
   * instead of feature-local bottom bar guesses.
   */
  hasBottomBar?: boolean;

  // Background
  bg?: string;
  background?: BackgroundConfig;

  // Hero/Parallax (for detail screens)
  heroImage?: ImageSourcePropType;
  heroHeight?: number;
  heroOverlay?: boolean;
  heroContent?: ReactNode;

  // Layout
  edges?: Edge[];
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;

  // Status Bar
  statusBarStyle?: 'light-content' | 'dark-content' | 'auto';
  statusBarHidden?: boolean;

  // Animations
  animateOnMount?: boolean;

  // Testing
  testID?: string;

  // Content
  children?: ReactNode;
}

// ============================================================================
// PRESET DEFAULTS
// ============================================================================

export interface PresetDefaults {
  scroll: boolean;
  keyboard: boolean;
  dismissKeyboardOnTap: boolean;
  virtualized: boolean;
  edges: Edge[];
  headerSize: HeaderSize;
  animateOnMount: boolean;
}

export const PRESET_DEFAULTS: Record<ScreenPreset, PresetDefaults> = {
  default: {
    scroll: true,
    keyboard: false,
    dismissKeyboardOnTap: false,
    virtualized: false,
    edges: ['top', 'left', 'right'],
    headerSize: 'compact',
    animateOnMount: true,
  },
  form: {
    scroll: true,
    keyboard: true,
    dismissKeyboardOnTap: true,
    virtualized: false,
    edges: ['top', 'left', 'right'],
    headerSize: 'compact',
    animateOnMount: true,
  },
  list: {
    scroll: false,
    keyboard: false,
    dismissKeyboardOnTap: false,
    virtualized: true,
    edges: ['top', 'left', 'right'],
    headerSize: 'compact',
    animateOnMount: true,
  },
  detail: {
    scroll: true,
    keyboard: false,
    dismissKeyboardOnTap: false,
    virtualized: false,
    edges: ['top', 'left', 'right'],
    headerSize: 'large',
    animateOnMount: true,
  },
  modal: {
    scroll: true,
    keyboard: false,
    dismissKeyboardOnTap: false,
    virtualized: false,
    edges: ['top', 'bottom', 'left', 'right'],
    headerSize: 'compact',
    animateOnMount: true,
  },
  fullscreen: {
    scroll: false,
    keyboard: false,
    dismissKeyboardOnTap: false,
    virtualized: false,
    edges: [],
    headerSize: 'compact',
    animateOnMount: false,
  },
};
