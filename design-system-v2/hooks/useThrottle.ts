/**
 * @fileoverview Throttle Hook
 * @module hooks/useThrottle
 */

import { useCallback, useEffect, useRef } from 'react';
import { useLatestRef } from './useLatestRef';

export interface UseThrottleOptions {
  leading?: boolean;
  trailing?: boolean;
}

export function useThrottle<T extends (...args: any[]) => void>(
  callback: T,
  delay: number,
  options: UseThrottleOptions = {}
) {
  const { leading = true, trailing = true } = options;
  const latestCallback = useLatestRef(callback);
  const lastInvokeTimeRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trailingArgsRef = useRef<Parameters<T> | null>(null);

  const clearTrailingTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => clearTrailingTimeout, [clearTrailingTimeout]);

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      const timeSinceLastInvoke = now - lastInvokeTimeRef.current;
      const shouldInvokeLeading =
        leading && (lastInvokeTimeRef.current === 0 || timeSinceLastInvoke >= delay);

      trailingArgsRef.current = args;

      if (shouldInvokeLeading) {
        clearTrailingTimeout();
        lastInvokeTimeRef.current = now;
        latestCallback.current(...args);
        return;
      }

      if (!trailing) {
        return;
      }

      if (timeoutRef.current) {
        return;
      }

      const remaining = Math.max(delay - timeSinceLastInvoke, 0);
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        lastInvokeTimeRef.current = Date.now();

        if (trailingArgsRef.current) {
          latestCallback.current(...trailingArgsRef.current);
        }
      }, remaining);
    },
    [clearTrailingTimeout, delay, latestCallback, leading, trailing]
  );
}

export default useThrottle;
