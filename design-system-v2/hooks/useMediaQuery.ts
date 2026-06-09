/**
 * useMediaQuery - Viewport classification hook
 */

import { useMemo } from 'react';
import { useResponsive } from './useResponsive';

export const useMediaQuery = () => {
  const responsive = useResponsive();

  return useMemo(
    () => ({
      width: responsive.width,
      height: responsive.height,
      isPortrait: responsive.isPortrait,
      isLandscape: responsive.isLandscape,
      isSm: responsive.isXs || responsive.isSm,
      isMd: responsive.isMd,
      isLg: responsive.isLg || responsive.isXl || responsive.isXxl,
      breakpoint: responsive.breakpoint,
      deviceType: responsive.deviceType,
    }),
    [responsive]
  );
};

export default useMediaQuery;
