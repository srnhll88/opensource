/**
 * Design System V2 - Lifecycle Hooks
 *
 * Canonical lifecycle and app-event hooks.
 */

import { useEffect, useRef, useState, type DependencyList, type EffectCallback } from 'react';
import { AppState, type AppStateStatus, BackHandler, Platform } from 'react-native';
import { useLatestRef } from './useLatestRef';

/**
 * useAppState - App state (active, background, inactive)
 */
export function useAppState() {
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setAppState(nextAppState);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return appState;
}

/**
 * useBackHandler - Android back button handling
 */
export function useBackHandler(handler: () => boolean) {
  const latestHandler = useLatestRef(handler);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () =>
      latestHandler.current()
    );

    return () => {
      subscription.remove();
    };
  }, [latestHandler]);
}

/**
 * useMount - Component mount hook
 */
export function useMount(effect: EffectCallback) {
  const latestEffect = useLatestRef(effect);

  useEffect(() => latestEffect.current(), [latestEffect]);
}

/**
 * useUnmount - Component unmount hook
 */
export function useUnmount(effect: () => void) {
  const latestEffect = useLatestRef(effect);

  useEffect(() => {
    return () => {
      latestEffect.current();
    };
  }, [latestEffect]);
}

/**
 * useUpdateEffect - Effect that skips initial render
 */
export function useUpdateEffect(effect: EffectCallback, deps: DependencyList = []) {
  const isFirstRender = useRef(true);
  const latestEffect = useLatestRef(effect);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    return latestEffect.current();
  }, [latestEffect, ...deps]);
}

export default {
  useAppState,
  useBackHandler,
  useMount,
  useUnmount,
  useUpdateEffect,
};
