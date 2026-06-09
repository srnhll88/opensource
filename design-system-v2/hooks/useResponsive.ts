/**
 * Design System V2 - Responsive Hook
 */

import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { breakpoints, getCurrentBreakpoint, getDeviceCategory } from '../tokens/breakpoints';

export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();
  const breakpoint = getCurrentBreakpoint(width);
  const deviceType = getDeviceCategory(width);
  const isPortrait = height >= width;
  const isLandscape = width > height;

  return useMemo(
    () => ({
      width,
      height,
      fontScale,
      breakpoint,
      deviceType,
      isPortrait,
      isLandscape,
      isXs: breakpoint === 'xs',
      isSm: breakpoint === 'sm',
      isMd: breakpoint === 'md',
      isLg: breakpoint === 'lg',
      isXl: breakpoint === 'xl',
      isXxl: breakpoint === 'xxl',
      isPhone: deviceType === 'mobile',
      isTablet: deviceType === 'tablet',
      isDesktop: deviceType === 'desktop',
      isSmallScreen: width < breakpoints.md,
      isLargeScreen: width >= breakpoints.xl,
    }),
    [width, height, fontScale, breakpoint, deviceType, isPortrait, isLandscape]
  );
}

export default useResponsive;
