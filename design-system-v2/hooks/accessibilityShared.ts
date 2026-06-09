import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  PixelRatio,
  Platform,
  findNodeHandle,
  type AccessibilityProps,
  type EmitterSubscription,
} from 'react-native';

export interface AccessibilitySnapshot {
  screenReader: boolean;
  reduceMotion: boolean;
  boldText: boolean;
  grayscale: boolean;
  invertColors: boolean;
  reduceTransparency: boolean;
  fontScale: number;
}

type AccessibilityListener = (snapshot: AccessibilitySnapshot) => void;

const INITIAL_SNAPSHOT: AccessibilitySnapshot = {
  screenReader: false,
  reduceMotion: false,
  boldText: false,
  grayscale: false,
  invertColors: false,
  reduceTransparency: false,
  fontScale: PixelRatio.getFontScale(),
};

let currentSnapshot: AccessibilitySnapshot = INITIAL_SNAPSHOT;
let initialized = false;
let cleanupRuntimeListeners: (() => void) | null = null;
const listeners = new Set<AccessibilityListener>();

function emit(nextSnapshot: Partial<AccessibilitySnapshot>): void {
  currentSnapshot = {
    ...currentSnapshot,
    ...nextSnapshot,
    fontScale: PixelRatio.getFontScale(),
  };

  listeners.forEach((listener) => listener(currentSnapshot));
}

function safeListen<T>(eventName: string, handler: (value: T) => void): EmitterSubscription | null {
  try {
    return AccessibilityInfo.addEventListener(eventName as any, handler as any);
  } catch {
    return null;
  }
}

function initializeAccessibilityRuntime(): void {
  if (initialized) {
    return;
  }

  initialized = true;

  void AccessibilityInfo.isScreenReaderEnabled()
    .then((value) => emit({ screenReader: Boolean(value) }))
    .catch(() => undefined);

  void AccessibilityInfo.isReduceMotionEnabled()
    .then((value) => emit({ reduceMotion: Boolean(value) }))
    .catch(() => undefined);

  if (Platform.OS === 'ios') {
    void AccessibilityInfo.isBoldTextEnabled()
      .then((value) => emit({ boldText: Boolean(value) }))
      .catch(() => undefined);

    void AccessibilityInfo.isGrayscaleEnabled()
      .then((value) => emit({ grayscale: Boolean(value) }))
      .catch(() => undefined);

    void AccessibilityInfo.isInvertColorsEnabled()
      .then((value) => emit({ invertColors: Boolean(value) }))
      .catch(() => undefined);

    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => emit({ reduceTransparency: Boolean(value) }))
      .catch(() => undefined);
  }

  const subscriptions: EmitterSubscription[] = [
    safeListen<boolean>('screenReaderChanged', (value) => emit({ screenReader: Boolean(value) })),
    safeListen<boolean>('reduceMotionChanged', (value) => emit({ reduceMotion: Boolean(value) })),
  ].filter(Boolean) as EmitterSubscription[];

  if (Platform.OS === 'ios') {
    subscriptions.push(
      ...([
        safeListen<boolean>('boldTextChanged', (value) => emit({ boldText: Boolean(value) })),
        safeListen<boolean>('grayscaleChanged', (value) => emit({ grayscale: Boolean(value) })),
        safeListen<boolean>('invertColorsChanged', (value) =>
          emit({ invertColors: Boolean(value) })
        ),
        safeListen<boolean>('reduceTransparencyChanged', (value) =>
          emit({ reduceTransparency: Boolean(value) })
        ),
      ].filter(Boolean) as EmitterSubscription[])
    );
  }

  cleanupRuntimeListeners = () => {
    subscriptions.forEach((subscription) => subscription.remove());
  };
}

export function subscribeAccessibility(listener: AccessibilityListener): () => void {
  initializeAccessibilityRuntime();
  listeners.add(listener);
  listener(currentSnapshot);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && cleanupRuntimeListeners) {
      cleanupRuntimeListeners();
      cleanupRuntimeListeners = null;
      initialized = false;
    }
  };
}

export function useAccessibilitySnapshot(): AccessibilitySnapshot {
  const [snapshot, setSnapshot] = useState<AccessibilitySnapshot>(currentSnapshot);

  useEffect(() => subscribeAccessibility(setSnapshot), []);

  return snapshot;
}

export function announceAccessibility(message: string, options?: { queue?: boolean }): void {
  if (Platform.OS === 'ios') {
    const announcer = (
      AccessibilityInfo as AccessibilityProps & {
        announceForAccessibilityWithOptions?: (text: string, config: { queue?: boolean }) => void;
      }
    ).announceForAccessibilityWithOptions;

    if (typeof announcer === 'function') {
      announcer(message, { queue: options?.queue });
      return;
    }
  }

  AccessibilityInfo.announceForAccessibility(message);
}

export function setAccessibilityFocus(target: unknown): void {
  const tag = typeof target === 'number' ? target : findNodeHandle(target as any);
  if (tag) {
    AccessibilityInfo.setAccessibilityFocus(tag);
  }
}
