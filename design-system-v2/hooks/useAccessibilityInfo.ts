/**
 * Design System V2 - useAccessibilityInfo Hook
 */

import { useCallback } from 'react';
import { useAccessibilitySnapshot } from './accessibilityShared';

export function useAccessibilityInfo() {
  const snapshot = useAccessibilitySnapshot();

  const animationDuration = useCallback(
    (normalDuration: number) => (snapshot.reduceMotion ? 0 : normalDuration),
    [snapshot.reduceMotion]
  );

  return {
    screenReader: snapshot.screenReader,
    reduceMotion: snapshot.reduceMotion,
    boldText: snapshot.boldText,
    grayscale: snapshot.grayscale,
    invertColors: snapshot.invertColors,
    reduceTransparency: snapshot.reduceTransparency,
    fontScale: snapshot.fontScale,
    animationDuration,
  };
}

export default useAccessibilityInfo;
