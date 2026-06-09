/**
 * Design System V2 - Screen Provider
 *
 * Context provider for the composable screen system.
 * Provides reactive device info, dimensions, keyboard state, and accessibility settings.
 *
 * Features:
 * - Device detection (phone, tablet, foldable)
 * - Reactive dimensions via useWindowDimensions
 * - Safe area insets integration
 * - Keyboard state with animated height
 * - Accessibility settings (font scale, reduce motion)
 * - Computed responsive header height
 *
 * @version 1.0.0
 */

import React, { createContext, useContext, useMemo, useEffect, useState, ReactNode } from 'react';
import {
  useWindowDimensions,
  Platform,
  Keyboard,
  KeyboardEvent,
  NativeModules,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import type { ScreenContextValue, DeviceInfo, DeviceType, Orientation } from './types';

// ============================================================================
// CONSTANTS
// ============================================================================

// Header height boundaries
const MIN_HEADER_HEIGHT = 48;
const MAX_HEADER_HEIGHT = 80;
const BASE_HEADER_HEIGHT_PHONE = 56;
const BASE_HEADER_HEIGHT_TABLET = 64;

// Device size thresholds
const SMALL_SCREEN_WIDTH = 375;
const LARGE_SCREEN_WIDTH = 768;
const TABLET_WIDTH = 768;
const FOLDABLE_ASPECT_THRESHOLD = 0.85;

// iPhone models with Dynamic Island
const DYNAMIC_ISLAND_MODELS = [
  'iPhone14,7',
  'iPhone14,8',
  'iPhone15,2',
  'iPhone15,3',
  'iPhone16,1',
  'iPhone16,2',
];

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Detect device type based on screen dimensions
 * Uses the SHORTER dimension (width in portrait) for tablet detection
 */
function detectDeviceType(width: number, height: number): DeviceType {
  const shortDimension = Math.min(width, height);
  const longDimension = Math.max(width, height);
  const aspectRatio = shortDimension / longDimension;

  // Foldables typically have unusual aspect ratios when unfolded
  if (aspectRatio > FOLDABLE_ASPECT_THRESHOLD && shortDimension > 500) {
    return 'foldable';
  }

  // Tablets have SHORT dimension >= 600 (width in portrait mode)
  // This ensures a phone with 840px height is NOT detected as tablet
  if (shortDimension >= 600) {
    return 'tablet';
  }

  return 'phone';
}

/**
 * Detect orientation based on dimensions
 */
function detectOrientation(width: number, height: number): Orientation {
  return width > height ? 'landscape' : 'portrait';
}

/**
 * Check if device has notch (iOS only - Android uses safe area)
 */
function detectNotch(insetTop: number): boolean {
  if (Platform.OS === 'ios') {
    // Devices with notch have top inset > 20
    return insetTop > 20;
  }
  // Android: rely on safe area insets
  return insetTop > 24;
}

/**
 * Check for Dynamic Island (iOS 14 Pro and later)
 */
function detectDynamicIsland(insetTop: number): boolean {
  if (Platform.OS !== 'ios') return false;

  // Dynamic Island devices have top inset of 59 (portrait)
  // Check model identifier if available
  try {
    const { DeviceInfo } = NativeModules;
    if (DeviceInfo?.model && DYNAMIC_ISLAND_MODELS.includes(DeviceInfo.model)) {
      return true;
    }
  } catch {
    // Fallback to inset detection
  }

  // Dynamic Island inset is typically 59 in portrait
  return insetTop >= 59;
}

/**
 * Calculate responsive header height based on device and font scale
 */
function calculateHeaderHeight(deviceType: DeviceType, fontScale: number): number {
  const base = deviceType === 'tablet' ? BASE_HEADER_HEIGHT_TABLET : BASE_HEADER_HEIGHT_PHONE;
  const scaled = Math.round(base * Math.min(fontScale, 1.3));
  return Math.max(MIN_HEADER_HEIGHT, Math.min(scaled, MAX_HEADER_HEIGHT));
}

// ============================================================================
// CONTEXT
// ============================================================================

const ScreenContext = createContext<ScreenContextValue | undefined>(undefined);

// ============================================================================
// PROVIDER
// ============================================================================

interface ScreenProviderProps {
  children: ReactNode;
}

export const ScreenProvider: React.FC<ScreenProviderProps> = ({ children }) => {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const accessibilitySnapshot = useAccessibilitySnapshot();

  // Keyboard state
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const animatedKeyboardHeight = useSharedValue(0);

  // ============================================================================
  // KEYBOARD TRACKING
  // ============================================================================

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: KeyboardEvent) => {
      const kbHeight = e.endCoordinates.height;
      setKeyboardVisible(true);
      setKeyboardHeight(kbHeight);

      // Animate keyboard height with easing
      const duration = Platform.OS === 'ios' ? e.duration || 250 : 150;
      animatedKeyboardHeight.value = withTiming(kbHeight, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    };

    const onHide = (e: KeyboardEvent) => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);

      const duration = Platform.OS === 'ios' ? e.duration || 250 : 150;
      animatedKeyboardHeight.value = withTiming(0, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [animatedKeyboardHeight]);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================

  const device: DeviceInfo = useMemo(() => {
    // Use rounded dimensions for device detection
    const roundedWidth = Math.round(width);
    const roundedHeight = Math.round(height);

    const type = detectDeviceType(roundedWidth, roundedHeight);
    const orientation = detectOrientation(roundedWidth, roundedHeight);
    const hasNotch = detectNotch(insets.top);
    const hasDynamicIsland = detectDynamicIsland(insets.top);
    const isSmallScreen = roundedWidth < SMALL_SCREEN_WIDTH;
    const isLargeScreen = roundedWidth >= LARGE_SCREEN_WIDTH;

    return {
      type,
      orientation,
      hasNotch,
      hasDynamicIsland,
      isSmallScreen,
      isLargeScreen,
    };
  }, [width, height, insets.top]);

  const headerHeight = useMemo(() => {
    return calculateHeaderHeight(device.type, fontScale);
  }, [device.type, fontScale]);

  // ============================================================================
  // CONTEXT VALUE
  // ============================================================================

  const contextValue: ScreenContextValue = useMemo(
    () => ({
      device,
      dimensions: {
        width: Math.round(width),
        height: Math.round(height),
        fontScale: Math.round(fontScale * 100) / 100, // Round to 2 decimal places
      },
      insets: {
        top: insets.top,
        bottom: insets.bottom,
        left: insets.left,
        right: insets.right,
      },
      keyboard: {
        isVisible: keyboardVisible,
        height: keyboardHeight,
        animatedHeight: animatedKeyboardHeight,
      },
      accessibility: {
        isReduceMotionEnabled: accessibilitySnapshot.reduceMotion,
        fontScale: accessibilitySnapshot.fontScale,
      },
      headerHeight,
    }),
    [
      accessibilitySnapshot.fontScale,
      accessibilitySnapshot.reduceMotion,
      device,
      width,
      height,
      fontScale,
      insets,
      keyboardVisible,
      keyboardHeight,
      animatedKeyboardHeight,
      headerHeight,
    ]
  );

  return <ScreenContext.Provider value={contextValue}>{children}</ScreenContext.Provider>;
};

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook to access screen context
 * Must be used within a ScreenProvider
 */
export const useScreen = (): ScreenContextValue => {
  const context = useContext(ScreenContext);

  if (context === undefined) {
    throw new Error(
      'useScreen must be used within a ScreenProvider. ' +
        'Wrap your app with <ScreenProvider> from design-system-v2/components/screen'
    );
  }

  return context;
};

/**
 * Hook to safely access screen context (returns undefined if not in provider)
 * Useful for components that may be used outside the provider
 */
export const useScreenSafe = (): ScreenContextValue | undefined => {
  return useContext(ScreenContext);
};

// ============================================================================
// EXPORTS
// ============================================================================

export default ScreenProvider;
