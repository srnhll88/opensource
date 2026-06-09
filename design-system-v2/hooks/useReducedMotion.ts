/**
 * useReducedMotion - Respects system "Reduce Motion" accessibility setting
 */

import { useAccessibilitySnapshot } from './accessibilityShared';

export function useReducedMotion(): boolean {
  return useAccessibilitySnapshot().reduceMotion;
}

export default useReducedMotion;
