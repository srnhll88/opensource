/**
 * Local Storage Hook for React Native
 */

import { logger } from '../../shared/logger';

const log = logger.child('useLocalStorage');

import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type StorageUpdater<T> = T | ((value: T) => T);

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: StorageUpdater<T>) => Promise<void>] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const initialValueRef = useRef(initialValue);
  const latestValueRef = useRef(storedValue);
  const isMountedRef = useRef(true);
  initialValueRef.current = initialValue;
  latestValueRef.current = storedValue;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const item = await AsyncStorage.getItem(key);
        if (item === null) {
          latestValueRef.current = initialValueRef.current;
          if (isMountedRef.current) {
            setStoredValue(initialValueRef.current);
          }
          return;
        }

        const parsed = JSON.parse(item) as T;
        latestValueRef.current = parsed;

        if (isMountedRef.current) {
          setStoredValue(parsed);
        }
      } catch (error) {
        log.error('Failed to load from storage', error);
        latestValueRef.current = initialValueRef.current;
        if (isMountedRef.current) {
          setStoredValue(initialValueRef.current);
        }
      }
    };

    void load();
  }, [key]);

  const setValue = useCallback(
    async (value: StorageUpdater<T>) => {
      try {
        const valueToStore =
          typeof value === 'function'
            ? (value as (current: T) => T)(latestValueRef.current)
            : value;

        latestValueRef.current = valueToStore;
        if (isMountedRef.current) {
          setStoredValue(valueToStore);
        }
        await AsyncStorage.setItem(key, JSON.stringify(valueToStore));
      } catch (error) {
        log.error('Failed to save to storage', error);
      }
    },
    [key]
  );

  return [storedValue, setValue];
}

export default useLocalStorage;
