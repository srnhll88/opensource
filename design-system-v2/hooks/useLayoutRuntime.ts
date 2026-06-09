/**
 * Runtime layout helpers.
 *
 * Primitive layout, spacing, sizing, and breakpoint tokens are deterministic.
 * Window dimensions and safe-area data are resolved here at component runtime.
 */

import { useMemo } from 'react';
import { Platform, StatusBar, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getCurrentBreakpoint,
  getDeviceCategory,
  type Breakpoint,
  type DeviceCategory,
} from '../tokens/breakpoints';
import { safeAreaInsetsFallback } from '../tokens/layout';
import {
  getDeviceScale,
  getResponsiveSpacing,
  scale as scaleSpace,
  type SpacingKey,
} from '../tokens/space';
import {
  getDrawerWidth,
  getDrawerWidthLarge,
  getModalMaxHeight,
  getModalMaxWidth,
} from '../tokens/sizes';

const ANDROID_MIN_STATUS_BAR_HEIGHT = 24;
const IOS_SAFE_AREA_TOP_FALLBACK = 47;
const IOS_SAFE_AREA_BOTTOM_FALLBACK = 34;

export interface RuntimeSafeAreaInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface LayoutRuntime {
  width: number;
  height: number;
  breakpoint: Breakpoint;
  deviceType: DeviceCategory;
  isPortrait: boolean;
  isLandscape: boolean;
  deviceScale: number;
  safeAreaInsets: RuntimeSafeAreaInsets;
  modalMaxWidth: number;
  modalMaxHeight: number;
  drawerWidth: number;
  drawerWidthLarge: number;
  scale(size: number): number;
  getResponsiveSpacing(mobile: SpacingKey, tablet?: SpacingKey): number;
}

function getRuntimeSafeAreaFallback(): RuntimeSafeAreaInsets {
  if (Platform.OS === 'ios') {
    return {
      top: IOS_SAFE_AREA_TOP_FALLBACK,
      bottom: IOS_SAFE_AREA_BOTTOM_FALLBACK,
      left: 0,
      right: 0,
    };
  }

  return {
    top: Math.max(StatusBar.currentHeight ?? 0, ANDROID_MIN_STATUS_BAR_HEIGHT),
    bottom: 0,
    left: 0,
    right: 0,
  };
}

function mergeSafeAreaInsets(insets: RuntimeSafeAreaInsets): RuntimeSafeAreaInsets {
  const fallback = getRuntimeSafeAreaFallback();

  return {
    top: insets.top || fallback.top || safeAreaInsetsFallback.top,
    bottom: insets.bottom || fallback.bottom || safeAreaInsetsFallback.bottom,
    left: insets.left || fallback.left || safeAreaInsetsFallback.left,
    right: insets.right || fallback.right || safeAreaInsetsFallback.right,
  };
}

export function useLayoutRuntime(): LayoutRuntime {
  const { width, height } = useWindowDimensions();
  const safeAreaInsets = useSafeAreaInsets();

  return useMemo(() => {
    const runtimeInsets = mergeSafeAreaInsets(safeAreaInsets);

    return {
      width,
      height,
      breakpoint: getCurrentBreakpoint(width),
      deviceType: getDeviceCategory(width),
      isPortrait: height >= width,
      isLandscape: width > height,
      deviceScale: getDeviceScale(width),
      safeAreaInsets: runtimeInsets,
      modalMaxWidth: getModalMaxWidth(width),
      modalMaxHeight: getModalMaxHeight(height),
      drawerWidth: getDrawerWidth(width),
      drawerWidthLarge: getDrawerWidthLarge(width),
      scale: (size: number) => scaleSpace(size, width),
      getResponsiveSpacing: (mobile: SpacingKey, tablet?: SpacingKey) =>
        getResponsiveSpacing(mobile, tablet, width),
    };
  }, [height, safeAreaInsets, width]);
}

export default useLayoutRuntime;
