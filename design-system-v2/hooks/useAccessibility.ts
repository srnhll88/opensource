/**
 * useAccessibility - Compatibility accessibility hook
 */

import { useCallback } from 'react';
import { announceAccessibility, useAccessibilitySnapshot } from './accessibilityShared';

export function useAccessibility() {
  const snapshot = useAccessibilitySnapshot();

  const announce = useCallback((message: string) => {
    announceAccessibility(message, { queue: true });
  }, []);

  const announceForAccessibility = useCallback((message: string) => {
    announceAccessibility(message, { queue: false });
  }, []);

  return {
    isScreenReaderEnabled: snapshot.screenReader,
    isReduceMotionEnabled: snapshot.reduceMotion,
    fontScale: snapshot.fontScale,
    announce,
    announceForAccessibility,
  };
}

export default useAccessibility;
