/**
 * useScreenOrientation - Detect portrait/landscape orientation reactively
 */

import { useMemo } from 'react';
import { useResponsive } from './useResponsive';

export type Orientation = 'portrait' | 'landscape';

export interface ScreenOrientationResult {
  orientation: Orientation;
  isPortrait: boolean;
  isLandscape: boolean;
  width: number;
  height: number;
  aspectRatio: number;
}

export function useScreenOrientation(): ScreenOrientationResult {
  const responsive = useResponsive();

  return useMemo(() => {
    const orientation: Orientation = responsive.isPortrait ? 'portrait' : 'landscape';
    const safeHeight = responsive.height || 1;

    return {
      orientation,
      isPortrait: responsive.isPortrait,
      isLandscape: responsive.isLandscape,
      width: responsive.width,
      height: responsive.height,
      aspectRatio: responsive.width / safeHeight,
    };
  }, [responsive]);
}

export default useScreenOrientation;
