/**
 * Design System V2 - Performance Utilities
 */

import { logger } from '../../shared/logger';

const log = logger.child('performance');

import { useCallback, useEffect, useRef, type DependencyList } from 'react';
import { InteractionManager } from 'react-native';

type AnyFunction = (...args: any[]) => any;

export function useRenderCount(componentName?: string): number {
  const count = useRef(0);
  count.current += 1;

  if (__DEV__ && componentName) {
    log.info(`[RenderCount] ${componentName}: ${count.current}`);
  }

  return count.current;
}

export function useAfterInteractions(callback: () => void, deps: DependencyList = []): void {
  const latestCallback = useRef(callback);
  latestCallback.current = callback;

  useEffect(() => {
    const handle = InteractionManager.runAfterInteractions(() => {
      latestCallback.current();
    });

    return () => handle.cancel();
  }, deps);
}

export function useDebouncedCallback<T extends AnyFunction>(callback: T, delay: number): T {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    },
    []
  );

  return useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => callbackRef.current(...args), delay);
    },
    [delay]
  ) as T;
}

export function useThrottledCallback<T extends AnyFunction>(callback: T, delay: number): T {
  const lastCallRef = useRef(0);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      if (now - lastCallRef.current < delay) {
        return;
      }

      lastCallRef.current = now;
      callbackRef.current(...args);
    },
    [delay]
  ) as T;
}

export function useMountTime(componentName?: string): number {
  const startTime = useRef(Date.now());
  const mountTime = useRef(0);

  useEffect(() => {
    mountTime.current = Date.now() - startTime.current;

    if (__DEV__ && componentName) {
      log.info(`[MountTime] ${componentName}: ${mountTime.current}ms`);
    }
  }, [componentName]);

  return mountTime.current;
}

export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
}

export function useStableCallback<T extends AnyFunction>(callback: T): T {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useCallback((...args: Parameters<T>) => callbackRef.current(...args), []) as T;
}
